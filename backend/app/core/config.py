from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[3]
FIXTURES_DIR = ROOT_DIR / "fixtures"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "CarePilot API"
    API_V1_PREFIX: str = "/api/v1"
    CAREPILOT_ENV: str = "development"
    CAREPILOT_DEMO_MODE: bool = True
    CAREPILOT_TIMEZONE: str = "Asia/Kolkata"
    DATABASE_URL: str = f"sqlite+aiosqlite:///{(ROOT_DIR / 'backend' / 'carepilot_demo.db').as_posix()}"
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    DATA_RETENTION_DAYS: int = 90
    RATE_LIMIT_PER_MINUTE: int = 120
    SECRET_KEY: str = "carepilot-demo-secret-key"


settings = Settings()
