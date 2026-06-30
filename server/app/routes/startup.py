"""
FastAPI startup routes — augmented in Phase 4 with:
  - SSE endpoint for live agent log streaming
  - health_score included in StartupResponse
  - proper background task dispatch to ADK workflow
"""
import asyncio
import json
from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.responses import StreamingResponse
from bson import ObjectId

from app.core.database import get_database
from app.routes.auth import get_current_user
from app.models.user import UserResponse
from app.models.startup import StartupCreate, StartupResponse, AgentLogSchema
from agents.workflow import run_startup_blueprint_workflow

router = APIRouter(prefix="/startups", tags=["startups"])


# ─── Create & dispatch ──────────────────────────────────────────────────────
@router.post("", response_model=StartupResponse, status_code=status.HTTP_202_ACCEPTED, response_model_by_alias=False)
async def create_startup(
    startup_in: StartupCreate,
    background_tasks: BackgroundTasks,
    current_user: UserResponse = Depends(get_current_user),
):
    db = get_database()
    startup_dict = {
        "user_id": ObjectId(current_user.id),
        "raw_idea": startup_in.raw_idea,
        "industry": startup_in.industry,
        "status": "pending",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = await db.startups.insert_one(startup_dict)
    startup_dict["_id"] = str(result.inserted_id)
    startup_dict["user_id"] = str(startup_dict["user_id"])

    # Kick off ADK multi-agent workflow in background
    background_tasks.add_task(run_startup_blueprint_workflow, startup_dict["_id"])

    return StartupResponse(**startup_dict)


# ─── List ────────────────────────────────────────────────────────────────────
@router.get("", response_model=List[StartupResponse], response_model_by_alias=False)
async def list_startups(current_user: UserResponse = Depends(get_current_user)):
    db = get_database()
    cursor = db.startups.find({"user_id": ObjectId(current_user.id)}).sort("created_at", -1)
    startups = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        doc["user_id"] = str(doc["user_id"])
        startups.append(StartupResponse(**doc))
    return startups


# ─── Get single ──────────────────────────────────────────────────────────────
@router.get("/{id}", response_model=StartupResponse, response_model_by_alias=False)
async def get_startup(id: str, current_user: UserResponse = Depends(get_current_user)):
    db = get_database()
    try:
        doc = await db.startups.find_one({"_id": ObjectId(id), "user_id": ObjectId(current_user.id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid startup ID format")
    if not doc:
        raise HTTPException(status_code=404, detail="Startup blueprint not found")
    doc["_id"] = str(doc["_id"])
    doc["user_id"] = str(doc["user_id"])
    return StartupResponse(**doc)


# ─── Polling logs (REST) ──────────────────────────────────────────────────────
@router.get("/{id}/logs", response_model=List[AgentLogSchema])
async def get_startup_logs(id: str, current_user: UserResponse = Depends(get_current_user)):
    db = get_database()
    try:
        startup = await db.startups.find_one({"_id": ObjectId(id), "user_id": ObjectId(current_user.id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid startup ID format")
    if not startup:
        raise HTTPException(status_code=404, detail="Startup blueprint not found")

    cursor = db.logs.find({"startup_id": id}).sort("timestamp", 1)
    logs = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        logs.append(AgentLogSchema(**doc))
    return logs


# ─── SSE live log stream ─────────────────────────────────────────────────────
@router.get("/{id}/stream")
async def stream_startup_logs(id: str, current_user: UserResponse = Depends(get_current_user)):
    """
    Server-Sent Events endpoint that streams agent logs and status updates
    to the frontend in real time as the ADK workflow executes.
    """
    db = get_database()
    try:
        startup = await db.startups.find_one({"_id": ObjectId(id), "user_id": ObjectId(current_user.id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid startup ID format")
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")

    async def event_generator():
        last_log_count = 0
        consecutive_empty = 0

        while True:
            try:
                # Fetch current startup status
                doc = await db.startups.find_one({"_id": ObjectId(id)})
                if not doc:
                    break

                current_status = doc.get("status", "pending")

                # Fetch all logs so far
                cursor = db.logs.find({"startup_id": id}).sort("timestamp", 1)
                all_logs = []
                async for log in cursor:
                    all_logs.append(log)

                # Stream only new logs
                if len(all_logs) > last_log_count:
                    for log in all_logs[last_log_count:]:
                        event_data = {
                            "type": "log",
                            "agent": log.get("agent_name", "System"),
                            "agent_name": log.get("agent_name", "System"),
                            "message": log.get("message", ""),
                            "level": log.get("log_level", "INFO"),
                            "log_level": log.get("log_level", "INFO"),
                            "timestamp": log.get("timestamp", datetime.utcnow()).isoformat(),
                        }
                        yield f"data: {json.dumps(event_data)}\n\n"
                    last_log_count = len(all_logs)
                    consecutive_empty = 0
                else:
                    consecutive_empty += 1

                # Always emit current status
                status_event = {"type": "status", "status": current_status}
                yield f"data: {json.dumps(status_event)}\n\n"

                # Terminal conditions
                if current_status in ("completed", "failed"):
                    yield f"data: {json.dumps({'type': 'done', 'status': current_status})}\n\n"
                    break

                # Safety: stop after 5 minutes with no activity (300 iterations × 1s)
                if consecutive_empty > 300:
                    yield f"data: {json.dumps({'type': 'timeout'})}\n\n"
                    break

                await asyncio.sleep(1.0)

            except asyncio.CancelledError:
                break
            except Exception as e:
                yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"
                break

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


# ─── Update blueprint fields ─────────────────────────────────────────────────
@router.put("/{id}/update", response_model=StartupResponse, response_model_by_alias=False)
async def update_startup_blueprint(
    id: str,
    updated_data: dict,
    current_user: UserResponse = Depends(get_current_user),
):
    db = get_database()
    try:
        startup = await db.startups.find_one({"_id": ObjectId(id), "user_id": ObjectId(current_user.id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid startup ID format")
    if not startup:
        raise HTTPException(status_code=404, detail="Startup blueprint not found")

    # Protect immutable fields
    IMMUTABLE = {"_id", "user_id", "raw_idea", "created_at"}
    clean_update = {k: v for k, v in updated_data.items() if k not in IMMUTABLE}
    clean_update["updated_at"] = datetime.utcnow()

    await db.startups.update_one({"_id": ObjectId(id)}, {"$set": clean_update})
    doc = await db.startups.find_one({"_id": ObjectId(id)})
    doc["_id"] = str(doc["_id"])
    doc["user_id"] = str(doc["user_id"])
    return StartupResponse(**doc)
