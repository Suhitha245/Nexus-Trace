from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.routes import admin, analysis, auth, benchmark, copilot, dashboard, evidence, investigation, passports, reports, security, simulator
from app.config import get_settings
from app.database.session import SessionLocal, engine, get_db, init_db
from app.schemas.common import HealthResponse
from app.security.auth import seed_demo_users
from app.simulator.scenarios import seed_baseline_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db(engine)
    with SessionLocal() as db:
        if get_settings().demo_mode:
            seed_baseline_if_empty(db)
        if get_settings().is_dev_demo:
            seed_demo_users(db)
    yield


settings = get_settings()

app = FastAPI(
    title="NEXUS-TRACE API",
    description=(
        "Autonomous Cross-System Digital Forensics & Root Cause Intelligence Platform. "
        "All evidence hashing, timeline normalization, graph construction, and read-only "
        "policy checks execute deterministically in Python."
    ),
    version="0.3.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(_request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": f"HTTP_{exc.status_code}",
                "message": str(exc.detail),
                "details": None,
            }
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": "VALIDATION_ERROR",
                "message": "Request validation failed.",
                "details": exc.errors(),
            }
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, _exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "An unexpected server error occurred.",
                "details": None,
            }
        },
    )


@app.get("/api/health", response_model=HealthResponse, tags=["System"])
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        environment_mode="DEMO ENVIRONMENT" if settings.demo_mode else "LIVE MONITORING",
        database_dialect=engine.dialect.name,
        gemini_configured=settings.gemini_configured,
        read_only_enforced=True,
        timestamp=datetime.now(timezone.utc),
    )


app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(admin.router, prefix=settings.api_prefix)
app.include_router(dashboard.router, prefix=settings.api_prefix)
app.include_router(evidence.router, prefix=settings.api_prefix)
app.include_router(analysis.router, prefix=settings.api_prefix)
app.include_router(investigation.router, prefix=settings.api_prefix)
app.include_router(reports.router, prefix=settings.api_prefix)
app.include_router(passports.router, prefix=settings.api_prefix)
app.include_router(benchmark.router, prefix=settings.api_prefix)
app.include_router(copilot.router, prefix=settings.api_prefix)
app.include_router(security.router, prefix=settings.api_prefix)
app.include_router(simulator.router, prefix=settings.api_prefix)
