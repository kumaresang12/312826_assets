from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Header
from src.database import get_store
from src.services import core
from src.schemas import (
    MemberRegistrationRequest,
    LoginRequest,
    ChangePasswordRequest,
    MemberUpdateRequest,
    MemberResponse,
    AuthResponse,
    BorrowingResponse,
    BorrowingListResponse,
    NotificationResponse,
    NotificationListResponse,
    MessageResponse,
    UpdatedCountResponse,
)

router = APIRouter()


def get_current_member_id(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
) -> str:
    """Extract and validate member ID from authorization token."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header required")
    
    token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
    member_id = core.validate_token(store, token)
    
    if not member_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    return member_id


@router.get("/health")
def get_health():
    return {"status": "healthy"}


@router.post("/auth/register", response_model=AuthResponse, status_code=201)
def register_member(
    body: MemberRegistrationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.register_member(store, body)
    if "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already registered")
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/login", response_model=AuthResponse)
def login_member(
    body: LoginRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.login_member(store, body.email, body.password)
    if "error" in result:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return result


@router.post("/auth/logout", status_code=204)
def logout_member(
    member_id: str = Depends(get_current_member_id),
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    if authorization:
        token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
        core.logout_member(store, token)
    return None


@router.post("/auth/change-password", response_model=MessageResponse)
def change_password(
    body: ChangePasswordRequest,
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.change_password(store, member_id, body.current_password, body.new_password)
    if "error" in result:
        if result["error"] == "invalid_current_password":
            raise HTTPException(status_code=401, detail="Current password is incorrect")
        raise HTTPException(status_code=400, detail=result["error"])
    return {"message": "Password changed successfully"}


@router.get("/members/me", response_model=MemberResponse)
def get_current_member(
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    member = core.get_member(store, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member


@router.put("/members/me", response_model=MemberResponse)
def update_current_member(
    body: MemberUpdateRequest,
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_member(store, member_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Member not found")
    return result


@router.get("/members/{member_id}", response_model=MemberResponse)
def get_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    member = core.get_member(store, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member


@router.get("/borrowings", response_model=BorrowingListResponse)
def get_borrowings(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="borrowed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_borrowings(
        store,
        member_id=member_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/borrowings/{borrowing_id}", response_model=BorrowingResponse)
def get_borrowing(
    borrowing_id: str,
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    borrowing = core.get_borrowing(store, member_id, borrowing_id)
    if not borrowing:
        raise HTTPException(status_code=404, detail="Borrowing not found")
    return borrowing


@router.post("/borrowings/{borrowing_id}/renew", response_model=BorrowingResponse)
def renew_borrowing(
    borrowing_id: str,
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.renew_borrowing(store, member_id, borrowing_id)
    if "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail="Borrowing not found")
        if result["error"] == "max_renewals":
            raise HTTPException(status_code=422, detail="Maximum renewals (2) reached")
        if result["error"] == "not_active":
            raise HTTPException(status_code=400, detail="Only active borrowings can be renewed")
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(
        store,
        member_id=member_id,
        is_read=is_read,
        page=page,
        page_size=page_size
    )


@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.mark_notification_read(store, member_id, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/read-all", response_model=UpdatedCountResponse)
def mark_all_notifications_read(
    member_id: str = Depends(get_current_member_id),
    store: dict[str, Any] = Depends(get_store)
):
    count = core.mark_all_notifications_read(store, member_id)
    return {"updated_count": count}