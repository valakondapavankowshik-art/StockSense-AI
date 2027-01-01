from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    app_name: str = "StockSense AI"
    app_version: str = "1.0.0"
    app_env: str = "development"
    demo_mode: bool = True
    api_port: int = 8000
    frontend_url: str = "http://localhost:5173"

    llm_provider: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-flash-latest"

    news_api_key: str = ""
    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_db: str = "stocksense"
    chroma_persist_dir: str = "./data/chroma"

    model_config = SettingsConfigDict(env_file=str(ROOT_ENV), env_file_encoding="utf-8", extra="ignore")


settings = Settings()
