from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(default=None),
    skills: Optional[str] = Query(default=None),
    experience_level: Optional[Literal["entry", "mid", "senior"]] = Query(default=None),
    graduation_year: Optional[int] = Query(default=None, ge=2020),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search, skills, experience_level, graduation_year, page, page_size)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.get("/jobs", response_model=JobListResponse)
def get_jobs(
    search: Optional[str] = Query(default=None),
    job_type: Optional[Literal["full_time", "part_time", "internship", "contract"]] = Query(default=None),
    location: Optional[str] = Query(default=None),
    company_id: Optional[str] = Query(default=None),
    skills: Optional[str] = Query(default=None),
    status: Optional[Literal["draft", "published", "closed", "archived"]] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_jobs(store, search, job_type, location, company_id, skills, status, page, page_size)

@router.post("/jobs", response_model=JobResponse, status_code=201)
def create_job(body: JobRequest, store: dict[str, Any] = Depends(get_store)):
    # Mock company_id for demonstration - in real app would get from auth
    return core.create_job(store, "mock-company-id", body)

@router.get("/jobs/{id}", response_model=JobResponse)
def get_job(id: str, store: dict[str, Any] = Depends(get_store)):
    job = core.get_job(store, id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.put("/jobs/{id}", response_model=JobResponse)
def update_job(id: str, body: JobRequest, store: dict[str, Any] = Depends(get_store)):
    job = core.update_job(store, id, body)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.delete("/jobs/{id}", status_code=204)
def delete_job(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_job(store, id):
        raise HTTPException(status_code=404, detail="Job not found")

@router.get("/applications", response_model=ApplicationListResponse)
def get_applications(
    student_id: Optional[str] = Query(default=None),
    job_id: Optional[str] = Query(default=None),
    company_id: Optional[str] = Query(default=None),
    status: Optional[Literal["submitted", "reviewed", "shortlisted", "interview", "accepted", "rejected", "withdrawn"]] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(store, student_id, job_id, company_id, status, page, page_size)

@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(body: ApplicationRequest, store: dict[str, Any] = Depends(get_store)):
    # Mock student_id for demonstration - in real app would get from auth
    return core.create_application(store, "mock-student-id", body)

@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.get_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application_status(id: str, body: ApplicationStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    application = core.update_application_status(store, id, body.status, body.notes)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.delete("/applications/{id}", status_code=204)
def withdraw_application(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.withdraw_application(store, id):
        raise HTTPException(status_code=404, detail="Application not found")

@router.get("/companies", response_model=CompanyListResponse)
def get_companies(
    search: Optional[str] = Query(default=None),
    verification_status: Optional[Literal["pending", "verified", "rejected"]] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_companies(store, search, verification_status, page, page_size)

@router.get("/companies/{id}", response_model=CompanyResponse)
def get_company(id: str, store: dict[str, Any] = Depends(get_store)):
    company = core.get_company(store, id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company

@router.put("/companies/{id}", response_model=CompanyResponse)
def update_company(id: str, body: CompanyRequest, store: dict[str, Any] = Depends(get_store)):
    company = core.update_company(store, id, body)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company

@router.put("/companies/{id}/verify", response_model=CompanyResponse)
def verify_company(id: str, body: CompanyVerification, store: dict[str, Any] = Depends(get_store)):
    company = core.verify_company(store, id, body.verification_status, body.notes)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company

@router.get("/analytics/dashboard", response_model=DashboardAnalytics)
def get_dashboard_analytics(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_analytics(store)

@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would get from auth
    return core.get_notifications(store, "mock-user-id", unread_only, page, page_size)

@router.put("/notifications/{id}/mark-read", response_model=NotificationResponse)
def mark_notification_read(id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification