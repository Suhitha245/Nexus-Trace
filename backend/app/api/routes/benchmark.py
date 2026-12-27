from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.database.session import get_db
from app.engines.benchmark_engine import BENCHMARK_CATEGORIES, run_benchmark_suite
from app.models.entities import User

router = APIRouter(prefix="/benchmark", tags=["Investigation Benchmarking"])


@router.get("/categories", dependencies=[Depends(require_role("Investigator", "Administrator"))])
def list_benchmark_categories():
    return {"categories": BENCHMARK_CATEGORIES}


@router.post("/run")
def execute_benchmark(
    user: User = Depends(require_role("Investigator", "Administrator")),
    db: Session = Depends(get_db),
):
    return run_benchmark_suite(db, actor=user.username)
