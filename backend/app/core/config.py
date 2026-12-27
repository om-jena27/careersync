from pydantic_settings import BaseSettings, SettingsConfigDict

# Use relative path so it works on both local Windows and Render Linux
DEFAULT_DB_PATH = "sqlite:///./careersync.db"

class Settings(BaseSettings):
    # Read backend/.env or the repo-root .env for local dev.
    # On Render/Vercel, real environment variables take precedence.
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"), env_file_encoding="utf-8", extra="ignore"
    )

    PROJECT_NAME: str = "CareerSync"
    DATABASE_URL: str = DEFAULT_DB_PATH
    JWT_SECRET: str = "super-secret-key-change-in-production-123456"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    GEMINI_API_KEY: str = ""
    GROQ_API_KEY: str = ""  # Do not hardcode API keys to prevent secret leaks
    # Comma-separated frontend origins allowed by CORS
    FRONTEND_URL: str = "http://localhost:3000,http://localhost:3001"

settings = Settings()
