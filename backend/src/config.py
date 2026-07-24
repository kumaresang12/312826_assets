import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env from backend/ (one level above src/)
load_dotenv(Path(__file__).resolve().parent.parent / ".env")


class Settings:
    APP_BASE_PATH: str = os.getenv("APP_BASE_PATH", "").rstrip("/")
    JWT_SECRET: str = os.getenv("JWT_SECRET", "default-secret-key")
    JWT_EXPIRY_HOURS: int = int(os.getenv("JWT_EXPIRY_HOURS", "24"))
    JWT_ALGORITHM: str = "HS256"


settings = Settings()
