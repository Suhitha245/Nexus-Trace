from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.config import get_settings
from app.database.session import get_db
from app.models.entities import User
from app.simulator.scenarios import SCENARIO_CATALOG, reset_demo_environment, trigger_demo_scenario

router = APIRouter(prefix="/simulator", tags=["Demo Simulator"])


def _require_demo_mode():
    if not get_settings().demo_mode:
        raise HTTPException(status_code=403, detail="Demo simulator is disabled outside DEMO_MODE.")


@router.get("/scenarios", dependencies=[Depends(require_role("Investigator", "Administrator"))])
def list_scenarios():
    _require_demo_mode()
    return {"scenarios": list(SCENARIO_CATALOG.values())}


@router.post("/scenarios/{scenario_key}/trigger")
def trigger_scenario(
    scenario_key: str,
    user: User = Depends(require_role("Administrator")),
    db: Session = Depends(get_db),
):
    _require_demo_mode()
    try:
        return trigger_demo_scenario(db, scenario_key, actor=user.username)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/reset")
def reset_demo(
    user: User = Depends(require_role("Administrator")),
    db: Session = Depends(get_db),
):
    _require_demo_mode()
    return reset_demo_environment(db, actor=user.username)
