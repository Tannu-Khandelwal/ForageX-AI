"""
ForgeX AI — FastAPI Application Entry Point
Adds server/ to sys.path so agents/ and mcp/ are importable.
"""
import sys
from pathlib import Path

# Ensure server/ dir is on the path (needed when uvicorn is run from server/)
SERVER_DIR = Path(__file__).resolve().parent.parent   # server/
if str(SERVER_DIR) not in sys.path:
    sys.path.insert(0, str(SERVER_DIR))

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import get_database, close_database
from app.routes import auth, startup


@asynccontextmanager
async def lifespan(app: FastAPI):
    get_database()          # initialise Mongo client
    yield
    await close_database()


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Your AI Startup Co-Founder — Powered by Google ADK + MCP",
    version="2.0.0",
    lifespan=lifespan,
)

# CORS — allow React dev server and production origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(startup.router, prefix="/api")


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "version": "2.0.0-adk",
    }
