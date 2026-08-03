from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, CreateUserRequest, UpdateUserRequest, 
    UserResponse, UserListResponse, CreateSubmissionRequest, UpdateSubmissionRequest,
    SubmissionResponse, SubmissionListResponse, BatchUpdateRequest, BatchUpdateResponse,
    CreateNoteRequest, NoteResponse
)
from src.services import core

router = APIRouter()

# Authentication endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body.email, body.password)

@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

# Submission endpoints
@router.get("/submissions", response_model=SubmissionListResponse)
def get_submissions(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    enrollment_term: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_submissions(
        store,
        search=search,
        status=status,
        program=program,
        enrollment_term=enrollment_term,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )

@router.post("/submissions", response_model=SubmissionResponse, status_code=201)
def create_submission(body: CreateSubmissionRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_submission(store, body)

@router.get("/submissions/{id}", response_model=SubmissionResponse)
def get_submission(id: str, store: dict[str, Any] = Depends(get_store)):
    submission = core.get_submission(store, id)
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    return submission

@router.put("/submissions/{id}", response_model=SubmissionResponse)
def update_submission(id: str, body: UpdateSubmissionRequest, store: dict[str, Any] = Depends(get_store)):
    submission = core.update_submission(store, id, body)
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    return submission

@router.patch("/submissions/batch-update", response_model=BatchUpdateResponse)
def batch_update_submissions(body: BatchUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.batch_update_submissions(store, body.submission_ids, body.status)

# Note endpoints
@router.post("/notes", response_model=NoteResponse, status_code=201)
def create_note(body: CreateNoteRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_note(store, body.submission_id, "system", body.content)

@router.get("/notes/submission/{submission_id}", response_model=List[NoteResponse])
def get_submission_notes(submission_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_submission(store, submission_id):
        raise HTTPException(status_code=404, detail="Submission not found")
    return core.get_submission_notes(store, submission_id)

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(
        store,
        search=search,
        role=role,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_user(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="User not found")