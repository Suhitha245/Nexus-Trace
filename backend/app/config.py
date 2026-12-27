from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "NEXUS-TRACE"
    app_env: str = "development"
    demo_mode: bool = True
    api_prefix: str = "/api"
    log_level: str = "INFO"

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    investigator_api_key: str = ""

    # Authentication & Session Security
    session_secret_key: str = "dev-only-change-before-production-nexus-trace"
    session_cookie_name: str = "nexus_session"
    session_ttl_hours: int = 24
    remember_me_ttl_days: int = 7
    login_rate_limit_attempts: int = 5
    login_rate_limit_window_seconds: int = 300

    # Email Delivery (optional; never falsely claim reset email sent when empty)
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_from: str = ""

    # Optional Passport Signing Key (manage outside source repo via env)
    passport_signing_key: str = ""
    passport_key_id: str = "nexus-trace-hmac-v1"

    # Development-only demo seed passwords (only seeded when app_env == "development" and demo_mode == True)
    demo_investigator_password: str = "NexusDemo@2026"
    demo_admin_password: str = "NexusAdmin@2026"
    demo_viewer_password: str = "NexusViewer@2026"

    database_url: str = f"sqlite:///{(BACKEND_ROOT / 'data' / 'nexus_trace.db').as_posix()}"

    evidence_storage_dir: str = str(BACKEND_ROOT / "data" / "evidence_store")
    report_storage_dir: str = str(BACKEND_ROOT / "data" / "reports")

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    llm_timeout_seconds: int = 30
    llm_max_retries: int = 2

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")

    @property
    def evidence_root(self) -> Path:
        path = Path(self.evidence_storage_dir)
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        path.mkdir(parents=True, exist_ok=True)
        return path.resolve()

    @property
    def report_root(self) -> Path:
        path = Path(self.report_storage_dir)
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        path.mkdir(parents=True, exist_ok=True)
        return path.resolve()

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key and self.gemini_api_key.strip())

    @property
    def is_dev_demo(self) -> bool:
        return self.demo_mode and self.app_env.lower() == "development"

    @property
    def email_delivery_configured(self) -> bool:
        return bool(self.smtp_host and self.smtp_host.strip() and self.smtp_from and self.smtp_from.strip())


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
