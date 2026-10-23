"""Application Settings and Configuration."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(_BACKEND_DIR / ".env", ".env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "Helios Find My Yojna Backend"
    APP_VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    APP_ENV: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # CORS configuration
    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    # Database connection string
    DATABASE_URL: str = "sqlite+aiosqlite:///./helios_dev.db"

    # Security & Administration
    SECRET_KEY: str = "helios-development-secret-key-change-in-production-123456789"
    ADMIN_API_KEY: str = "helios_adm_secret_9f8b4c2e1d7a3560_prod_local"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # SSRF & Network Protection limits
    SSRF_TIMEOUT_SECONDS: float = 5.0
    SSRF_MAX_REDIRECTS: int = 3
    MAX_FETCH_SIZE_BYTES: int = 1048576  # 1 MB

    # Storage
    STORAGE_PROVIDER: str = "local"
    LOCAL_STORAGE_PATH: str = "./storage/vault"

    # External AI / LLM Provider settings
    # GroqCloud (Active Provider)
    GROQ_API_KEY: str | None = None
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    GROQ_TIMEOUT_SECONDS: float = 15.0
    GROQ_BASE_URL: str = "https://api.groq.com/openai/v1"
    GROQ_TEMPERATURE: float = 0.2
    GROQ_MAX_OUTPUT_TOKENS: int = 1024

    # Gemini (Retained for fallback / backwards compatibility)
    GEMINI_API_KEY: str | None = None
    GEMINI_MODEL: str = "gemini-3.8-flash"
    GEMINI_TIMEOUT_SECONDS: float = 12.0
    GEMINI_TEMPERATURE: float = 0.2
    GEMINI_MAX_OUTPUT_TOKENS: int = 1024

    @property
    def masked_groq_key(self) -> str:
        if not self.GROQ_API_KEY:
            return "gsk_...none"
        if len(self.GROQ_API_KEY) <= 8:
            return "gsk_***"
        return f"{self.GROQ_API_KEY[:4]}...{self.GROQ_API_KEY[-4:]}"

    @property
    def masked_admin_key(self) -> str:
        if not self.ADMIN_API_KEY:
            return "adm_...none"
        return f"{self.ADMIN_API_KEY[:6]}...{self.ADMIN_API_KEY[-4:]}"


settings = Settings()
