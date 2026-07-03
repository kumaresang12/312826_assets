from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    StudentRequest, StudentResponse, StudentUpdate,
    CompanyRequest, CompanyResponse, CompanyUpdate,
    JobRequest, JobResponse, JobUpdate,
    ApplicationRequest, ApplicationResponse, ApplicationUpdateRequest,
    InterviewRequest, InterviewResponse, InterviewUpdate
)
from src.services import core

router = APIRouter()

# Students
@router.get("/students")
def get_students(
    search: Optional[str] = Query(None),
    graduation_year: Optional[int] = Query(None),
    major: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search=search, graduation_year=graduation_year, 
                           major=major, page=page, page_size=page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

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

# Companies
@router.get("/companies")
def get_companies(
    search: Optional[str] = Query(None),
    industry: Optional[str] = Query(None),
    size: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_companies(store, search=search, industry=industry, 
                            size=size, page=page, page_size=page_size)

@router.post("/companies", response_model=CompanyResponse, status_code=201)
def create_company(body: CompanyRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_company(store, body)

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

# Jobs
@router.get("/jobs")
def get_jobs(
    search: Optional[str] = Query(None),
    company_id: Optional[str] = Query(None),
    job_type: Optional[str] = Query(None),
    location: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_jobs(store, search=search, company_id=company_id, 
                       job_type=job_type, location=location, status=status,
                       page=page, page_size=page_size)

@router.post("/jobs", response_model=JobResponse, status_code=201)
def create_job(body: JobRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_job(store, body)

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
    success = core.delete_job(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Job not found")

# Applications
@router.get("/applications")
def get_applications(
    student_id: Optional[str] = Query(None),
    job_id: Optional[str] = Query(None),
    company_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(store, student_id=student_id, job_id=job_id,
                               company_id=company_id, status=status,
                               page=page, page_size=page_size)

@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(body: ApplicationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_application(store, body)

@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.get_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(id: str, body: ApplicationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    application = core.update_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

# Interviews
@router.get("/interviews")
def get_interviews(
    application_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    company_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_interviews(store, application_id=application_id, student_id=student_id,
                             company_id=company_id, status=status, date_from=date_from,
                             date_to=date_to, page=page, page_size=page_size)

@router.post("/interviews", response_model=InterviewResponse, status_code=201)
def create_interview(body: InterviewRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_interview(store, body)

@router.get("/interviews/{id}", response_model=InterviewResponse)
def get_interview(id: str, store: dict[str, Any] = Depends(get_store)):
    interview = core.get_interview(store, id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    return interview

@router.put("/interviews/{id}", response_model=InterviewResponse)
def update_interview(id: str, body: InterviewRequest, store: dict[str, Any] = Depends(get_store)):
    interview = core.update_interview(store, id, body)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    return interview

@router.delete("/interviews/{id}", status_code=204)
def delete_interview(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_interview(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Interview not found")