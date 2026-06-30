from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from bson import ObjectId
from app.core.database import get_database
from app.core.security import verify_password, get_password_hash, create_access_token, decode_access_token
from app.models.user import UserCreate, UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login", auto_error=False)

async def get_current_user(token: Optional[str] = Depends(oauth2_scheme), token_query: Optional[str] = None) -> UserResponse:
    auth_token = token or token_query
    if not auth_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    sub = decode_access_token(auth_token)
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    db = get_database()
    try:
        user_dict = await db.users.find_one({"_id": ObjectId(sub)})
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user identification",
        )
    if not user_dict:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    # Map _id to string for PyObjectId validator
    user_dict["_id"] = str(user_dict["_id"])
    return UserResponse(**user_dict)

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserCreate):
    db = get_database()
    existing = await db.users.find_one({"email": user_in.email})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )
    hashed_password = get_password_hash(user_in.password)
    now = datetime.utcnow()
    user_dict = {
        "email": user_in.email,
        "hashed_password": hashed_password,
        "created_at": now
    }
    result = await db.users.insert_one(user_dict)
    user_dict["_id"] = str(result.inserted_id)
    return UserResponse(**user_dict)

@router.post("/login")
async def login(user_in: UserCreate):
    db = get_database()
    user_dict = await db.users.find_one({"email": user_in.email})
    if not user_dict or not verify_password(user_in.password, user_dict["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    access_token = create_access_token(subject=str(user_dict["_id"]))
    return {"access_token": access_token, "token_type": "bearer", "email": user_in.email}

@router.get("/me", response_model=UserResponse)
async def read_users_me(current_user: UserResponse = Depends(get_current_user)):
    return current_user
