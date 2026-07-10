from datetime import datetime, timedelta
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, UserRegistrationRequest, UserResponse,
    UserUpdateRequest, ApplicationCreateRequest, ApplicationResponse,
    ApplicationUpdateRequest, ApplicationListResponse, DocumentResponse,
    DocumentListResponse, DownloadUrlResponse
)
from src.services import core

router = APIRouter()

# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse, status_code=200)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.authenticate_user(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    # Check if user exists
    for user in store["users"].values():
        if user["email"] == body.email:
            raise HTTPException(status_code=400, detail="User already exists")
    return core.create_user(store, body)

# User endpoints
@router.get("/users/profile", response_model=UserResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    # In a real app, this would get user_id from JWT token
    # For demo, return the first user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    return users[0]

@router.put("/users/profile", response_model=UserResponse)
def update_user_profile(body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    # In a real app, this would get user_id from JWT token
    # For demo, update the first user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    user_id = users[0]["id"]
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def get_applications(
    status: Optional[str] = Query(None),
    loan_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # In a real app, this would filter by current user_id from JWT token
    # For demo, return all applications
    return core.get_applications(
        store, status=status, loan_type=loan_type, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(body: ApplicationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    # In a real app, this would get user_id from JWT token
    # For demo, use the first user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    user_id = users[0]["id"]
    return core.create_application(store, user_id, body)

@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_application(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result

@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(id: str, body: ApplicationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_application(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result

@router.delete("/applications/{id}", status_code=204)
def delete_application(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_application(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")

@router.post("/applications/{id}/submit", response_model=ApplicationResponse)
def submit_application(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_application(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    application_id: Optional[str] = Query(None),
    document_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, application_id=application_id, document_type=document_type, status=status)

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    application_id: str = Form(...),
    document_type: str = Form(...),
    description: Optional[str] = Form(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_document(store, file, application_id, document_type, description)

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result

@router.delete("/documents/{id}", status_code=204)
def delete_document(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_document(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")

@router.get("/documents/{id}/download", response_model=DownloadUrlResponse)
def download_document(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.generate_download_url(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result