from motor.motor_asyncio import AsyncIOMotorClient
from .config import settings

class Database:
    client: AsyncIOMotorClient = None
    db = None

db_helper = Database()

def get_database():
    if db_helper.client is None:
        db_helper.client = AsyncIOMotorClient(settings.MONGO_URI)
        db_helper.db = db_helper.client[settings.DB_NAME]
    return db_helper.db

async def close_database():
    if db_helper.client is not None:
        db_helper.client.close()
        db_helper.client = None
        db_helper.db = None
