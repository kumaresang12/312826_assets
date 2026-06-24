from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    CohortCreate, CohortUpdate, CohortResponse, CohortListResponse,
    FeeCreate, FeeUpdate, FeeResponse, FeeListResponse,
    PaymentCreate, PaymentResponse, PaymentListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Student Routes
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    cohort_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        search=search,
        status=status,
        cohort_id=cohort_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if isinstance(result, dict) and result.get("error"):
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
        if result["error"] == "cohort_not_found":
            raise HTTPException(status_code=404, detail="Cohort not found")
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    if isinstance(result, dict) and result.get("error"):
        if result["error"] == "cohort_not_found":
            raise HTTPException(status_code=404, detail="Cohort not found")
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail="Student has fees. Please handle fees first.")
    return None


# Cohort Routes
@router.get("/cohorts", response_model=CohortListResponse)
def list_cohorts(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_cohorts(
        store,
        search=search,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/cohorts", response_model=CohortResponse, status_code=201)
def create_cohort(
    body: CohortCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_cohort(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/cohorts/{cohort_id}", response_model=CohortResponse)
def get_cohort(
    cohort_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_cohort(store, cohort_id)
    if not result:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return result


@router.put("/cohorts/{cohort_id}", response_model=CohortResponse)
def update_cohort(
    cohort_id: str,
    body: CohortUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_cohort(store, cohort_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Cohort not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/cohorts/{cohort_id}", status_code=204)
def delete_cohort(
    cohort_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_cohort(store, cohort_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cohort not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail="Cohort has students. Please reassign students first.")
    return None


# Fee Routes
@router.get("/fees", response_model=FeeListResponse)
def list_fees(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    fee_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_fees(
        store,
        student_id=student_id,
        status=status,
        fee_type=fee_type,
        page=page,
        page_size=page_size,
    )


@router.post("/fees", response_model=FeeResponse, status_code=201)
def create_fee(
    body: FeeCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_fee(store, body)
    if isinstance(result, dict) and result.get("error"):
        if result["error"] == "student_not_found":
            raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/fees/{fee_id}", response_model=FeeResponse)
def get_fee(
    fee_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_fee(store, fee_id)
    if not result:
        raise HTTPException(status_code=404, detail="Fee not found")
    return result


@router.put("/fees/{fee_id}", response_model=FeeResponse)
def update_fee(
    fee_id: str,
    body: FeeUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_fee(store, fee_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Fee not found")
    return result


@router.delete("/fees/{fee_id}", status_code=204)
def delete_fee(
    fee_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_fee(store, fee_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Fee not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail="Fee has payments. Cannot delete.")
    return None


# Payment Routes
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    fee_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_payments(
        store,
        fee_id=fee_id,
        student_id=student_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_payment(store, body)
    if isinstance(result, dict) and result.get("error"):
        if result["error"] == "fee_not_found":
            raise HTTPException(status_code=404, detail="Fee not found")
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)