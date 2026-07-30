from typing import Any, Optional, Literal
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    StudentProfileCreate,
    StudentProfileUpdate,
    StudentProfileResponse,
    StudentProfileList,
    RegistrationStats,
    ErrorResponse
)
from src.services import core

router = APIRouter()


@router.get("/health")
def health_check():
    return {"status": "healthy"}


@router.post("/submit", response_model=StudentProfileResponse, status_code=201)
def submit_student_profile(
    body: StudentProfileCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate all required fields are non-empty
    required_fields = [
        'full_name', 'email', 'phone', 'date_of_birth',
        'street_address', 'city', 'state_province', 'postal_code'
    ]
    data = body.model_dump()
    
    for field in required_fields:
        value = data.get(field)
        if value is None or (isinstance(value, str) and value.strip() == ''):
            raise HTTPException(
                status_code=400,
                detail={
                    "status_code": 400,
                    "error_type": "validation_error",
                    "message": "Missing required fields",
                    "details": {"field": field}
                }
            )
    
    result = core.create_student_profile(store, body)
    return result


@router.get("/student-profiles", response_model=StudentProfileList)
def list_student_profiles(
    search: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    state_province: Optional[str] = Query(default=None),
    sort_by: Literal["full_name", "email", "city", "submitted_at"] = Query(default="submitted_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_student_profiles(
        store,
        search=search,
        city=city,
        state_province=state_province,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/student-profiles/stats", response_model=RegistrationStats)
def get_registration_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_registration_stats(store)


@router.get("/student-profiles/{id}", response_model=StudentProfileResponse)
def get_student_profile(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student_profile(store, id)
    if result is None:
        raise HTTPException(
            status_code=404,
            detail={
                "status_code": 404,
                "error_type": "not_found",
                "message": "Student profile not found"
            }
        )
    return result


@router.put("/student-profiles/{id}", response_model=StudentProfileResponse)
def update_student_profile(
    id: str,
    body: StudentProfileUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_student_profile(store, id, body)
    if result is None:
        raise HTTPException(
            status_code=404,
            detail={
                "status_code": 404,
                "error_type": "not_found",
                "message": "Student profile not found"
            }
        )
    return result


@router.delete("/student-profiles/{id}", status_code=204)
def delete_student_profile(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_student_profile(store, id)
    if not deleted:
        raise HTTPException(
            status_code=404,
            detail={
                "status_code": 404,
                "error_type": "not_found",
                "message": "Student profile not found"
            }
        )
    return Response(status_code=204)