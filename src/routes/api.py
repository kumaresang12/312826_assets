from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    JobRequisitionRequest, JobRequisitionResponse, JobRequisitionUpdate,
    ApplicationRequest, ApplicationResponse, ApplicationUpdate,
    InterviewRequest, InterviewResponse, InterviewUpdate,
    OfferRequest, OfferResponse, OfferUpdate,
    ApprovalRequest, ScreeningRequest, InterviewFeedbackRequest,
    OfferApprovalRequest, OfferResponseRequest, PaginatedResponse
)
from src.services import core
from datetime import date

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Job Requisition routes
@router.get("/job-requisitions")
def get_job_requisitions(
    status: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_job_requisitions(store, status, department, search, page, page_size)

@router.post("/job-requisitions", response_model=JobRequisitionResponse, status_code=201)
def create_job_requisition(
    body: JobRequisitionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_job_requisition(store, body)

@router.get("/job-requisitions/{id}", response_model=JobRequisitionResponse)
def get_job_requisition(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    requisition = core.get_job_requisition(store, id)
    if not requisition:
        raise HTTPException(status_code=404, detail="Job requisition not found")
    return requisition

@router.put("/job-requisitions/{id}", response_model=JobRequisitionResponse)
def update_job_requisition(
    id: str,
    body: JobRequisitionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    requisition = core.update_job_requisition(store, id, body)
    if not requisition:
        raise HTTPException(status_code=404, detail="Job requisition not found")
    return requisition

@router.post("/job-requisitions/{id}/approve", response_model=JobRequisitionResponse)
def approve_job_requisition(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    requisition = core.approve_job_requisition(store, id, body.comments)
    if not requisition:
        raise HTTPException(status_code=404, detail="Job requisition not found")
    if requisition.get("error"):
        raise HTTPException(status_code=422, detail=requisition["error"])
    return requisition

# Application routes
@router.get("/applications")
def get_applications(
    job_requisition_id: Optional[str] = Query(None),
    screening_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(store, job_requisition_id, screening_status, search, page, page_size)

@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.create_application(store, body)
    if application.get("error"):
        raise HTTPException(status_code=404, detail=application["error"])
    return application

@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.get_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.update_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.post("/applications/{id}/screening", response_model=ApplicationResponse)
def screen_application(
    id: str,
    body: ScreeningRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.screen_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    if application.get("error"):
        raise HTTPException(status_code=422, detail=application["error"])
    return application

# Interview routes
@router.get("/interviews")
def get_interviews(
    application_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    interviewer_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_interviews(store, application_id, status, interviewer_id, date_from, date_to, page, page_size)

@router.post("/interviews", response_model=InterviewResponse, status_code=201)
def create_interview(
    body: InterviewRequest,
    store: dict[str, Any] = Depends(get_store)
):
    interview = core.create_interview(store, body)
    if interview.get("error"):
        raise HTTPException(status_code=404, detail=interview["error"])
    return interview

@router.get("/interviews/{id}", response_model=InterviewResponse)
def get_interview(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    interview = core.get_interview(store, id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    return interview

@router.put("/interviews/{id}", response_model=InterviewResponse)
def update_interview(
    id: str,
    body: InterviewRequest,
    store: dict[str, Any] = Depends(get_store)
):
    interview = core.update_interview(store, id, body)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    return interview

@router.post("/interviews/{id}/feedback", response_model=InterviewResponse)
def submit_interview_feedback(
    id: str,
    body: InterviewFeedbackRequest,
    store: dict[str, Any] = Depends(get_store)
):
    interview = core.submit_interview_feedback(store, id, body)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    if interview.get("error"):
        raise HTTPException(status_code=422, detail=interview["error"])
    return interview

# Offer routes
@router.get("/offers")
def get_offers(
    application_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_offers(store, application_id, status, page, page_size)

@router.post("/offers", response_model=OfferResponse, status_code=201)
def create_offer(
    body: OfferRequest,
    store: dict[str, Any] = Depends(get_store)
):
    offer = core.create_offer(store, body)
    if offer.get("error"):
        raise HTTPException(status_code=404, detail=offer["error"])
    return offer

@router.get("/offers/{id}", response_model=OfferResponse)
def get_offer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    offer = core.get_offer(store, id)
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    return offer

@router.put("/offers/{id}", response_model=OfferResponse)
def update_offer(
    id: str,
    body: OfferRequest,
    store: dict[str, Any] = Depends(get_store)
):
    offer = core.update_offer(store, id, body)
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    return offer

@router.post("/offers/{id}/approve", response_model=OfferResponse)
def approve_offer(
    id: str,
    body: OfferApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    offer = core.approve_offer(store, id, body)
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if offer.get("error"):
        raise HTTPException(status_code=422, detail=offer["error"])
    return offer

@router.post("/offers/{id}/respond", response_model=OfferResponse)
def respond_to_offer(
    id: str,
    body: OfferResponseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    offer = core.respond_to_offer(store, id, body)
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if offer.get("error"):
        raise HTTPException(status_code=422, detail=offer["error"])
    return offer