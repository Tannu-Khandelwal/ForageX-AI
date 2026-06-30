import jwt
from datetime import datetime, timedelta
from typing import Optional, Union, Any
from pwdlib import PasswordHash
from pwdlib.hashers.bcrypt import BcryptHasher
from .config import settings

pwd_context = PasswordHash((BcryptHasher(),))

def truncate_password(password: str) -> str:
    # Encodes to utf-8, truncates to 72 bytes, and decodes back to string ignoring partial characters
    return password.encode('utf-8')[:72].decode('utf-8', errors='ignore')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(truncate_password(plain_password), hashed_password)
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    return pwd_context.hash(truncate_password(password))

def create_access_token(subject: Union[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {"exp": expire, "sub": str(subject)}
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    # Ensure it's a string (PyJWT returns string in modern versions)
    if isinstance(encoded_jwt, bytes):
        return encoded_jwt.decode("utf-8")
    return encoded_jwt

def decode_access_token(token: str) -> Optional[str]:
    try:
        decoded = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        return decoded.get("sub")
    except Exception:
        return None
