from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    RegisterRequest, RegisterResponse,
    VerifyResponse,
    ResendVerificationRequest, ResendVerificationResponse,
    StudentResponse, UpdateStudentRequest, StudentListResponse,
    CreateProgramRequest, UpdateProgramRequest, ProgramResponse, ProgramListResponse,
    CreateEnrollmentRequest, UpdateEnrollmentRequest, EnrollmentResponse, EnrollmentListResponse
)
from src.services import core

router = APIRouter()


# Auth endpoints
@router.post("/auth/register", response_model=RegisterResponse, status_code=201)
def register_student(body: RegisterRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.register_student(store, body)
    if "error" in result:
        if result["error_type"] == "validation_error":
            raise HTTPException(status_code=400, detail=result["message"])
        elif result["error_type"] == "conflict":
            raise HTTPException(status_code=400, detail=result["message"])
        else:
            raise HTTPException(status_code=500, detail=result["message"])
    return result


@router.get("/auth/verify", response_model=VerifyResponse)
def verify_email(token: str = Query(...), store: dict[str, Any] = Depends(get_store)):
    result = core.verify_email(store, token)
    if "error" in result:
        if result["error_type"] == "not_found":
            raise HTTPException(status_code=404, detail=result["message"])
        elif result["error_type"] == "expired":
            raise HTTPException(status_code=410, detail=result["message"])
        else:
            raise HTTPException(status_code=500, detail=result["message"])
    return result


@router.post("/auth/resend-verification", response_model=ResendVerificationResponse)
def resend_verification(body: ResendVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.resend_verification(store, body)
    if "error" in result:
        if result["error_type"] == "not_found":
            raise HTTPException(status_code=404, detail=result["message"])
        elif result["error_type"] == "already_verified":
            raise HTTPException(status_code=422, detail=result["message"])
        else:
            raise HTTPException(status_code=500, detail=result["message"])
    return result


# Student endpoints
@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: UpdateStudentRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_students(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


# Program endpoints
@router.get("/programs", response_model=ProgramListResponse)
def list_programs(
    search: Optional[str] = Query(default=None, max_length=100),
    department: Optional[str] = Query(default=None, max_length=100),
    degree_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_programs(
        store,
        search=search,
        department=department,
        degree_type=degree_type,
        page=page,
        page_size=page_size
    )


@router.post("/programs", response_model=ProgramResponse, status_code=201)
def create_program(body: CreateProgramRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_program(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/programs/{id}", response_model=ProgramResponse)
def get_program(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_program(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.put("/programs/{id}", response_model=ProgramResponse)
def update_program(id: str, body: UpdateProgramRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_program(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.delete("/programs/{id}", status_code=204)
def delete_program(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_program(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["message"])
    return None


# Enrollment endpoints
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_enrollments(
        store,
        student_id=student_id,
        program_id=program_id,
        status=status,
        page=page,
        page_size=page_size
    )


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: CreateEnrollmentRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_enrollment(store, body)
    if "error" in result:
        if result["error_type"] == "not_found":
            raise HTTPException(status_code=404, detail=result["message"])
        elif result["error_type"] == "validation_error":
            raise HTTPException(status_code=422, detail=result["message"])
        else:
            raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/enrollments/{id}", response_model=EnrollmentResponse)
def get_enrollment(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_enrollment(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.put("/enrollments/{id}", response_model=EnrollmentResponse)
def update_enrollment(id: str, body: UpdateEnrollmentRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.delete("/enrollments/{id}", status_code=204)
def delete_enrollment(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_enrollment(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None