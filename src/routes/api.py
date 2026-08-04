from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import PlainTextResponse
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    UserCreate, UserResponse, UserUpdate, LoginRequest, RefreshTokenRequest,
    CalculateRequest, CalculationResponse, MemoryValueRequest, MemoryResponse,
    ChangePasswordRequest, AuthResponse, CalculatorState, CalculationHistoryResponse,
    Calculation
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/register", response_model=AuthResponse, status_code=201)
def register_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_user(store, body.username, body.password)

@router.post("/auth/logout", status_code=204)
def logout_user(store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would extract the refresh token from headers/cookies
    # For this demo, we'll just return success
    return Response(status_code=204)

@router.post("/auth/refresh", response_model=AuthResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    return core.refresh_access_token(store, body.refresh_token)

# Calculator endpoints
@router.post("/calculator/calculate", response_model=CalculationResponse)
def calculate(body: CalculateRequest, store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using a hardcoded user_id
    # In a real implementation, this would come from JWT token
    user_id = "demo-user-id"
    return core.calculate(store, body.operand1, body.operator, body.operand2, user_id)

@router.post("/calculator/clear", status_code=204)
def clear_calculator(store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    core.clear_calculator(store, user_id)
    return Response(status_code=204)

@router.get("/calculator/state", response_model=CalculatorState)
def get_calculator_state(store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    return core.get_calculator_state(store, user_id)

@router.get("/calculator/memory", response_model=MemoryResponse)
def get_memory_value(store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    return core.get_memory_value(store, user_id)

@router.post("/calculator/memory/add", response_model=MemoryResponse)
def memory_add(body: MemoryValueRequest, store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    return core.memory_add(store, body.value, user_id)

@router.post("/calculator/memory/subtract", response_model=MemoryResponse)
def memory_subtract(body: MemoryValueRequest, store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    return core.memory_subtract(store, body.value, user_id)

@router.post("/calculator/memory/clear", response_model=MemoryResponse)
def memory_clear(store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    return core.memory_clear(store, user_id)

@router.get("/calculator/history", response_model=CalculationHistoryResponse)
def get_calculation_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    operator: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = "demo-user-id"
    return core.get_calculation_history(
        store, user_id, page, page_size, operator, date_from, date_to
    )

@router.get("/calculator/history/{id}", response_model=Calculation)
def get_calculation(id: str, store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    result = core.get_calculation(store, id, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return result

@router.delete("/calculator/history/{id}", status_code=204)
def delete_calculation(id: str, store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    success = core.delete_calculation(store, id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return Response(status_code=204)

@router.post("/calculator/history/{id}/reuse", response_model=CalculationResponse)
def reuse_calculation(id: str, store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    result = core.reuse_calculation(store, id, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return result

@router.get("/calculator/history/export", response_class=PlainTextResponse)
def export_calculation_history(
    operator: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = "demo-user-id"
    csv_content = core.export_calculation_history(store, user_id, operator, date_from, date_to)
    return PlainTextResponse(content=csv_content, media_type="text/csv")

# User endpoints
@router.get("/user/profile", response_model=UserResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    result = core.get_user_profile(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

@router.put("/user/profile", response_model=UserResponse)
def update_user_profile(body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    result = core.update_user_profile(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

@router.post("/user/change-password", status_code=204)
def change_password(body: ChangePasswordRequest, store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    success = core.change_password(store, user_id, body.current_password, body.new_password)
    if not success:
        raise HTTPException(status_code=401, detail="Invalid current password")
    return Response(status_code=204)

@router.delete("/user/delete", status_code=204)
def delete_user_account(store: dict[str, Any] = Depends(get_store)):
    user_id = "demo-user-id"
    success = core.delete_user_account(store, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)