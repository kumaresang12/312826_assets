from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    StudentRegistrationRequest, StudentUpdateRequest, StudentResponse, StudentListResponse,
    LoginRequest, LoginResponse,
    ExamCreateRequest, ExamUpdateRequest, ExamResponse, ExamListResponse,
    RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationResponse, RegistrationListResponse,
    ResultCreateRequest, ResultUpdateRequest, ResultResponse, ResultListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Auth endpoints
@router.post("/auth/register", response_model=StudentResponse, status_code=201)
def register_student(body: StudentRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.register_student(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already registered")
    return result


@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login_user(store, body.email, body.password)
    if result is None:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return result


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search=search, status=status, program=program,
                             sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_student(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Exam endpoints
@router.get("/exams", response_model=ExamListResponse)
def list_exams(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="exam_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_exams(store, search=search, status=status,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/exams", response_model=ExamResponse, status_code=201)
def create_exam(body: ExamCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_exam(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Exam code already exists")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/exams/{id}", response_model=ExamResponse)
def get_exam(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_exam(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Exam not found")
    return result


@router.put("/exams/{id}", response_model=ExamResponse)
def update_exam(id: str, body: ExamUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_exam(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Exam not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/exams/{id}", status_code=204)
def delete_exam(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_exam(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Exam not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Registration endpoints
@router.get("/registrations", response_model=RegistrationListResponse)
def list_registrations(
    student_id: Optional[str] = Query(default=None),
    exam_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="registered_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_registrations(store, student_id=student_id, exam_id=exam_id, status=status,
                                   sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/registrations", response_model=RegistrationResponse, status_code=201)
def create_registration(body: RegistrationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_registration(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Registration failed")
    if isinstance(result, dict) and result.get("error"):
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/registrations/{id}", response_model=RegistrationResponse)
def get_registration(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_registration(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    return result


@router.put("/registrations/{id}", response_model=RegistrationResponse)
def update_registration(id: str, body: RegistrationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_registration(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    return result


@router.delete("/registrations/{id}", status_code=204)
def delete_registration(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_registration(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Registration not found")
    return None


# Result endpoints
@router.get("/results", response_model=ResultListResponse)
def list_results(
    student_id: Optional[str] = Query(default=None),
    exam_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_results(store, student_id=student_id, exam_id=exam_id, status=status,
                            passed=passed, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/results", response_model=ResultResponse, status_code=201)
def create_result(body: ResultCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_result(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Result creation failed")
    if isinstance(result, dict) and result.get("error"):
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/results/{id}", response_model=ResultResponse)
def get_result(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_result(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")
    return result


@router.put("/results/{id}", response_model=ResultResponse)
def update_result(id: str, body: ResultUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_result(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/results/{id}", status_code=204)
def delete_result(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_result(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/results/{id}/publish", response_model=ResultResponse)
def publish_result(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.publish_result(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)