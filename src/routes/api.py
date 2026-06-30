from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import (
    InitiateRegistrationRequest,
    VerifyEmailRequest,
    PersonalInfoRequest,
    EducationRequest,
    ProgramInterestRequest,
    RegistrationSessionResponse,
    StudentResponse,
    StudentListResponse,
    StudentDetailResponse,
    ProgramResponse,
    ProgramCreateRequest,
    ProgramUpdateRequest,
    DashboardStatsResponse,
    AdmissionsPushResponse,
    FailedSubmissionListResponse,
)
from src.services import core

router = APIRouter()


@router.post("/registrations/initiate", response_model=RegistrationSessionResponse, status_code=201)
def initiate_registration(
    body: InitiateRegistrationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.initiate_registration(store, body.email, body.captcha_token)
    if "error" in result:
        if result.get("status_code") == 400:
            raise HTTPException(status_code=400, detail=result["message"])
        elif result.get("status_code") == 429:
            raise HTTPException(status_code=429, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.post("/registrations/verify-email", response_model=RegistrationSessionResponse)
def verify_email(
    body: VerifyEmailRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_email(store, body.session_id, body.token, body.code)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        elif result.get("status_code") == 400:
            raise HTTPException(status_code=400, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/registrations/{session_id}", response_model=RegistrationSessionResponse)
def get_registration_session(
    session_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_registration_session(store, session_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration session not found")
    return result


@router.put("/registrations/{session_id}/personal-info", response_model=RegistrationSessionResponse)
def update_personal_info(
    session_id: str,
    body: PersonalInfoRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_personal_info(store, session_id, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.put("/registrations/{session_id}/education", response_model=RegistrationSessionResponse)
def update_education(
    session_id: str,
    body: EducationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_education(store, session_id, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.put("/registrations/{session_id}/program-interest", response_model=RegistrationSessionResponse)
def update_program_interest(
    session_id: str,
    body: ProgramInterestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_program_interest(store, session_id, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.post("/registrations/{session_id}/submit", response_model=StudentResponse, status_code=201)
def submit_registration(
    session_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_registration(store, session_id)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        elif result.get("status_code") == 400:
            raise HTTPException(status_code=400, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/programs", response_model=List[ProgramResponse])
def list_programs(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_programs(store, search=search, is_active=is_active)


@router.post("/programs", response_model=ProgramResponse, status_code=201)
def create_program(
    body: ProgramCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_program(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/programs/{program_id}", response_model=ProgramResponse)
def get_program(
    program_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_program(store, program_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.put("/programs/{program_id}", response_model=ProgramResponse)
def update_program(
    program_id: str,
    body: ProgramUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_program(store, program_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.delete("/programs/{program_id}", status_code=204)
def delete_program(
    program_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_program(store, program_id)
    if not result:
        raise HTTPException(status_code=404, detail="Program not found")
    return Response(status_code=204)


@router.get("/admin/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    registration_status: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_students(
        store,
        search=search,
        registration_status=registration_status,
        program_id=program_id,
        country=country,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        order=order
    )


@router.get("/admin/students/{student_id}", response_model=StudentDetailResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/admin/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)


@router.post("/admin/students/{student_id}/retry-push", response_model=AdmissionsPushResponse)
def retry_admissions_push(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.retry_admissions_push(store, student_id)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/admin/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to)


@router.get("/admin/failed-submissions", response_model=FailedSubmissionListResponse)
def list_failed_submissions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_failed_submissions(store, page=page, page_size=page_size)


@router.get("/admin/students/export")
def export_students(
    registration_status: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_students(
        store,
        registration_status=registration_status,
        program_id=program_id,
        date_from=date_from,
        date_to=date_to
    )
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=students_export.csv"}
    )