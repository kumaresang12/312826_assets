from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    MigrationCreate, MigrationUpdate, MigrationResponse, MigrationListResponse,
    ValidationCreate, ValidationUpdate, ValidationResponse, ValidationListResponse,
    SignoffCreate, SignoffUpdate, SignoffResponse, SignoffListResponse,
    MigrationSummary
)
from src.services import core

router = APIRouter()


# Migration endpoints
@router.get("/migrations", response_model=MigrationListResponse)
def list_migrations(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migrations(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/migrations", response_model=MigrationResponse, status_code=201)
def create_migration(
    body: MigrationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration(store, body)


@router.get("/migrations/{id}", response_model=MigrationResponse)
def get_migration(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_migration(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


@router.put("/migrations/{id}", response_model=MigrationResponse)
def update_migration(
    id: str,
    body: MigrationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_migration(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


@router.delete("/migrations/{id}", status_code=204)
def delete_migration(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_migration(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration not found")
    return Response(status_code=204)


@router.get("/migrations/{id}/summary", response_model=MigrationSummary)
def get_migration_summary(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_migration_summary(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


# Validation endpoints
@router.get("/validations", response_model=ValidationListResponse)
def list_validations(
    migration_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_validations(
        store,
        migration_id=migration_id,
        test_type=test_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/validations", response_model=ValidationResponse, status_code=201)
def create_validation(
    body: ValidationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify migration exists
    migration = core.get_migration(store, body.migration_id)
    if not migration:
        raise HTTPException(status_code=404, detail="Migration not found")
    return core.create_validation(store, body)


@router.get("/validations/{id}", response_model=ValidationResponse)
def get_validation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_validation(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.put("/validations/{id}", response_model=ValidationResponse)
def update_validation(
    id: str,
    body: ValidationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_validation(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.delete("/validations/{id}", status_code=204)
def delete_validation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_validation(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Validation not found")
    return Response(status_code=204)


@router.post("/validations/{id}/execute", response_model=ValidationResponse)
def execute_validation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.execute_validation(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


# Signoff endpoints
@router.get("/signoffs", response_model=SignoffListResponse)
def list_signoffs(
    migration_id: Optional[str] = Query(default=None),
    signoff_type: Optional[str] = Query(default=None),
    decision: Optional[str] = Query(default=None),
    sort_by: str = Query(default="signed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_signoffs(
        store,
        migration_id=migration_id,
        signoff_type=signoff_type,
        decision=decision,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/signoffs", response_model=SignoffResponse, status_code=201)
def create_signoff(
    body: SignoffCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify migration exists
    migration = core.get_migration(store, body.migration_id)
    if not migration:
        raise HTTPException(status_code=404, detail="Migration not found")
    
    # Check unique constraint on (migration_id, signoff_type)
    existing = core.find_signoff_by_migration_and_type(store, body.migration_id, body.signoff_type)
    if existing:
        raise HTTPException(
            status_code=422, 
            detail=f"Signoff of type '{body.signoff_type}' already exists for this migration"
        )
    
    return core.create_signoff(store, body)


@router.get("/signoffs/{id}", response_model=SignoffResponse)
def get_signoff(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_signoff(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Signoff not found")
    return result


@router.put("/signoffs/{id}", response_model=SignoffResponse)
def update_signoff(
    id: str,
    body: SignoffUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    # Check go_nogo constraint
    if body.decision == "approved":
        signoff = core.get_signoff(store, id)
        if signoff and signoff.get("signoff_type") == "go_nogo":
            migration_id = signoff.get("migration_id")
            if not core.can_approve_go_nogo(store, migration_id):
                raise HTTPException(
                    status_code=422,
                    detail="Cannot approve Go/No-Go signoff until Technical, QA, and UAT signoffs are approved"
                )
    
    result = core.update_signoff(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Signoff not found")
    return result


@router.delete("/signoffs/{id}", status_code=204)
def delete_signoff(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_signoff(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Signoff not found")
    return Response(status_code=204)