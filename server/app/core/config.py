import os
from dotenv import load_dotenv

# Load env variables
load_dotenv()

class Settings:
    PROJECT_NAME: str = "ForgeX AI"
    MONGO_URI: str = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    DB_NAME: str = os.getenv("DB_NAME", "forgex_ai")
    JWT_SECRET: str = os.getenv("JWT_SECRET", "supersecretkeyforforgexaico-founderapplication")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

settings = Settings()
