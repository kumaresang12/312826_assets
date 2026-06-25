from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    ProfileCreateRequest, ProfileUpdateRequest, ProfileResponse, ProfileListResponse,
    BeneficiaryCreateRequest, BeneficiaryUpdateRequest, BeneficiaryResponse, BeneficiaryListResponse,
    WorkflowSubmissionCreateRequest, WorkflowSubmissionStatusUpdate, WorkflowSubmissionResponse, WorkflowSubmissionListResponse,
    ValidationResponse, EmailValidationRequest, PhoneValidationRequest, ErrorResponse
)
from src.services import core

router = APIRouter()


# Profile Routes
@router.get("/profiles", response_model=ProfileListResponse)
def list_profiles(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_profiles(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/profiles", response_model=ProfileResponse, status_code=201)
def create_profile(
    body: ProfileCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_profile(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/profiles/{profile_id}", response_model=ProfileResponse)
def get_profile(
    profile_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_profile(store, profile_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result


@router.put("/profiles/{profile_id}", response_model=ProfileResponse)
def update_profile(
    profile_id: str,
    body: ProfileUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_profile(store, profile_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/profiles/{profile_id}", status_code=204)
def delete_profile(
    profile_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_profile(store, profile_id)
    if not success:
        raise HTTPException(status_code=404, detail="Profile not found")
    return None


@router.post("/profiles/{profile_id}/validate-email", response_model=ValidationResponse)
def validate_profile_email(
    profile_id: str,
    body: EmailValidationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.validate_profile_email(store, profile_id, body.email)


@router.post("/profiles/{profile_id}/validate-phone", response_model=ValidationResponse)
def validate_profile_phone(
    profile_id: str,
    body: PhoneValidationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.validate_profile_phone(store, profile_id, body.phone)


# Beneficiary Routes
@router.get("/beneficiaries", response_model=BeneficiaryListResponse)
def list_beneficiaries(
    profile_id: Optional[str] = Query(default=None),
    relationship: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_beneficiaries(
        store,
        profile_id=profile_id,
        relationship=relationship,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/beneficiaries", response_model=BeneficiaryResponse, status_code=201)
def create_beneficiary(
    body: BeneficiaryCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_beneficiary(store, body)
    if isinstance(result, dict) and result.get("error"):
        if result["status_code"] == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/beneficiaries/{beneficiary_id}", response_model=BeneficiaryResponse)
def get_beneficiary(
    beneficiary_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_beneficiary(store, beneficiary_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    return result


@router.put("/beneficiaries/{beneficiary_id}", response_model=BeneficiaryResponse)
def update_beneficiary(
    beneficiary_id: str,
    body: BeneficiaryUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_beneficiary(store, beneficiary_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.delete("/beneficiaries/{beneficiary_id}", status_code=204)
def delete_beneficiary(
    beneficiary_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_beneficiary(store, beneficiary_id)
    if not success:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    return None


# Workflow Submission Routes
@router.get("/workflow-submissions", response_model=WorkflowSubmissionListResponse)
def list_workflow_submissions(
    profile_id: Optional[str] = Query(default=None),
    workflow_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="submitted_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_workflow_submissions(
        store,
        profile_id=profile_id,
        workflow_type=workflow_type,
        status=status,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/workflow-submissions", response_model=WorkflowSubmissionResponse, status_code=201)
def create_workflow_submission(
    body: WorkflowSubmissionCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_workflow_submission(store, body)
    if isinstance(result, dict) and result.get("error"):
        if result["status_code"] == 404:
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/workflow-submissions/{submission_id}", response_model=WorkflowSubmissionResponse)
def get_workflow_submission(
    submission_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_workflow_submission(store, submission_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow submission not found")
    return result


@router.patch("/workflow-submissions/{submission_id}/status", response_model=WorkflowSubmissionResponse)
def update_workflow_submission_status(
    submission_id: str,
    body: WorkflowSubmissionStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_workflow_submission_status(store, submission_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow submission not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["message"])
    return result