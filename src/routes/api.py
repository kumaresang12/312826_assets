from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    SystemRequest, SystemResponse, SystemUpdate,
    CapabilityRequest, CapabilityResponse, CapabilityUpdate,
    PersonnelRequest, PersonnelResponse, PersonnelUpdate,
    PaginatedSystemsResponse, PaginatedCapabilitiesResponse, PaginatedPersonnelResponse
)
from src.services import core

router = APIRouter()

# System routes
@router.get("/systems", response_model=PaginatedSystemsResponse)
def get_systems(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_systems(store, search=search, status=status, type=type, page=page, page_size=page_size)
    return PaginatedSystemsResponse(
        items=[SystemResponse(**item) for item in result["systems"]],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        pages=result["pagination"]["total_pages"]
    )

@router.post("/systems", response_model=SystemResponse, status_code=201)
def create_system(
    body: SystemRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.create_system(store, body)
    return SystemResponse(**record)

@router.get("/systems/{id}", response_model=SystemResponse)
def get_system(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.get_system(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="System not found")
    return SystemResponse(**record)

@router.put("/systems/{id}", response_model=SystemResponse)
def update_system(
    id: str,
    body: SystemRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_system(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="System not found")
    return SystemResponse(**record)

@router.delete("/systems/{id}", status_code=204)
def delete_system(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_system(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="System not found")

# Capability routes
@router.get("/capabilities", response_model=PaginatedCapabilitiesResponse)
def get_capabilities(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    system_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_capabilities(store, search=search, category=category, system_id=system_id, page=page, page_size=page_size)
    return PaginatedCapabilitiesResponse(
        items=[CapabilityResponse(**item) for item in result["capabilities"]],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        pages=result["pagination"]["total_pages"]
    )

@router.post("/capabilities", response_model=CapabilityResponse, status_code=201)
def create_capability(
    body: CapabilityRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.create_capability(store, body)
    return CapabilityResponse(**record)

@router.get("/capabilities/{id}", response_model=CapabilityResponse)
def get_capability(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.get_capability(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Capability not found")
    return CapabilityResponse(**record)

@router.put("/capabilities/{id}", response_model=CapabilityResponse)
def update_capability(
    id: str,
    body: CapabilityRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_capability(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Capability not found")
    return CapabilityResponse(**record)

@router.delete("/capabilities/{id}", status_code=204)
def delete_capability(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_capability(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Capability not found")

# Personnel routes
@router.get("/personnel", response_model=PaginatedPersonnelResponse)
def get_personnel(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_personnel(store, search=search, role=role, department=department, page=page, page_size=page_size)
    return PaginatedPersonnelResponse(
        items=[PersonnelResponse(**item) for item in result["personnel"]],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        pages=result["pagination"]["total_pages"]
    )

@router.post("/personnel", response_model=PersonnelResponse, status_code=201)
def create_personnel(
    body: PersonnelRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.create_personnel(store, body)
    return PersonnelResponse(**record)

@router.get("/personnel/{id}", response_model=PersonnelResponse)
def get_personnel_member(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.get_personnel_member(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Personnel not found")
    return PersonnelResponse(**record)

@router.put("/personnel/{id}", response_model=PersonnelResponse)
def update_personnel(
    id: str,
    body: PersonnelRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_personnel(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Personnel not found")
    return PersonnelResponse(**record)

@router.delete("/personnel/{id}", status_code=204)
def delete_personnel(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_personnel(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Personnel not found")