from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    LoginRequest, AuthResponse, ErrorResponse,
    CreateMemberRequest, UpdateMemberRequest, MemberResponse, MemberListResponse,
    CreateDependentRequest, UpdateDependentRequest, DependentResponse, DependentListResponse,
    CreatePlanRequest, UpdatePlanRequest, PlanResponse, PlanListResponse,
    CoverageResponse, ClaimListResponse
)
from src.services import core

router = APIRouter()

# Auth endpoints
@router.post("/auth/login", response_model=AuthResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

# Member endpoints
@router.get("/members", response_model=MemberListResponse)
def get_members(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    plan_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_members(store, search=search, status=status, plan_id=plan_id, page=page, page_size=page_size)

@router.post("/members", response_model=MemberResponse, status_code=201)
def create_member(body: CreateMemberRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_member(store, body)

@router.get("/members/{id}", response_model=MemberResponse)
def get_member(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_member(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Member not found")
    return result

@router.put("/members/{id}", response_model=MemberResponse)
def update_member(id: str, body: UpdateMemberRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_member(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Member not found")
    return result

@router.get("/members/me", response_model=MemberResponse)
def get_current_member(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, return first member
    members = list(store["members"].values())
    if not members:
        raise HTTPException(status_code=404, detail="Current member not found")
    return members[0]

@router.get("/members/{id}/dependents", response_model=List[DependentResponse])
def get_member_dependents(id: str, store: dict[str, Any] = Depends(get_store)):
    if id not in store["members"]:
        raise HTTPException(status_code=404, detail="Member not found")
    return core.get_member_dependents(store, id)

@router.get("/members/{id}/coverage", response_model=CoverageResponse)
def get_member_coverage(id: str, store: dict[str, Any] = Depends(get_store)):
    if id not in store["members"]:
        raise HTTPException(status_code=404, detail="Member not found")
    result = core.get_member_coverage(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Coverage not found")
    return result

@router.get("/members/{id}/claims", response_model=ClaimListResponse)
def get_member_claims(
    id: str,
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    if id not in store["members"]:
        raise HTTPException(status_code=404, detail="Member not found")
    return core.get_member_claims(store, id, status=status, date_from=date_from, date_to=date_to, page=page, page_size=page_size)

# Dependent endpoints
@router.get("/dependents", response_model=DependentListResponse)
def get_dependents(
    member_id: Optional[str] = Query(default=None),
    relationship: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dependents(store, member_id=member_id, relationship=relationship, page=page, page_size=page_size)

@router.post("/dependents", response_model=DependentResponse, status_code=201)
def create_dependent(body: CreateDependentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_dependent(store, body)

@router.get("/dependents/{id}", response_model=DependentResponse)
def get_dependent(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_dependent(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Dependent not found")
    return result

@router.put("/dependents/{id}", response_model=DependentResponse)
def update_dependent(id: str, body: UpdateDependentRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_dependent(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Dependent not found")
    return result

@router.delete("/dependents/{id}", status_code=204)
def delete_dependent(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_dependent(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Dependent not found")

# Plan endpoints
@router.get("/plans", response_model=PlanListResponse)
def get_plans(
    status: Optional[str] = Query(default=None),
    plan_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_plans(store, status=status, plan_type=plan_type, page=page, page_size=page_size)

@router.post("/plans", response_model=PlanResponse, status_code=201)
def create_plan(body: CreatePlanRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_plan(store, body)

@router.get("/plans/{id}", response_model=PlanResponse)
def get_plan(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_plan(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Plan not found")
    return result

@router.put("/plans/{id}", response_model=PlanResponse)
def update_plan(id: str, body: UpdatePlanRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_plan(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Plan not found")
    return result