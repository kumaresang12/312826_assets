from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest, StudentResponse, StudentListResponse,
    ExamCreateRequest, ExamUpdateRequest, ExamResponse, ExamListResponse,
    RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationResponse, RegistrationListResponse,
    ResultCreateRequest, ResultUpdateRequest, ResultResponse, ResultListResponse,
    DashboardStatsResponse,
)
from src.services import core

router = APIRouter()


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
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
        program=program,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_student(store, student_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Exam Endpoints
@router.get("/exams", response_model=ExamListResponse)
def list_exams(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="exam_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_exams(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/exams", response_model=ExamResponse, status_code=201)
def create_exam(
    body: ExamCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_exam(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/exams/{exam_id}", response_model=ExamResponse)
def get_exam(
    exam_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    exam = core.get_exam(store, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return exam


@router.put("/exams/{exam_id}", response_model=ExamResponse)
def update_exam(
    exam_id: str,
    body: ExamUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_exam(store, exam_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Exam not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/exams/{exam_id}", status_code=204)
def delete_exam(
    exam_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_exam(store, exam_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Exam not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Registration Endpoints
@router.get("/registrations", response_model=RegistrationListResponse)
def list_registrations(
    student_id: Optional[str] = Query(default=None),
    exam_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="registration_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_registrations(
        store,
        student_id=student_id,
        exam_id=exam_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/registrations", response_model=RegistrationResponse, status_code=201)
def create_registration(
    body: RegistrationCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_registration(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/registrations/{registration_id}", response_model=RegistrationResponse)
def get_registration(
    registration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    registration = core.get_registration(store, registration_id)
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    return registration


@router.put("/registrations/{registration_id}", response_model=RegistrationResponse)
def update_registration(
    registration_id: str,
    body: RegistrationUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_registration(store, registration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Registration not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/registrations/{registration_id}", status_code=204)
def delete_registration(
    registration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_registration(store, registration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Result Endpoints
@router.get("/results", response_model=ResultListResponse)
def list_results(
    student_id: Optional[str] = Query(default=None),
    exam_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    grade: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_results(
        store,
        student_id=student_id,
        exam_id=exam_id,
        status=status,
        grade=grade,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/results", response_model=ResultResponse, status_code=201)
def create_result(
    body: ResultCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_result(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/results/{result_id}", response_model=ResultResponse)
def get_result(
    result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_result(store, result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    return result


@router.put("/results/{result_id}", response_model=ResultResponse)
def update_result(
    result_id: str,
    body: ResultUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_result(store, result_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/results/{result_id}", status_code=204)
def delete_result(
    result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_result(store, result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)