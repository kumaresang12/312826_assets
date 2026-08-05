"""API routes for Library Management System."""

import csv
import io
from datetime import date, datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Header, Query, Response
from pydantic import BaseModel

from src.schemas import (
    UserRole, UserStatus, BookStatus, MemberStatus, LendingStatus,
    UserCreate, UserUpdate, UserRoleUpdate, UserResponse,
    BookCreate, BookUpdate, Book,
    MemberCreate, MemberUpdate, MemberResponse,
    LendingIssue, LendingReturn, LendingRenew, LendingTransactionResponse,
    LoginRequest, LoginResponse,
    StaffMetricsSummary, LibrarianMetrics, OperationalMetrics, ActivityTimeSlot,
    ReportConfig, ReportResponse,
    AuditLog,
)
from src.services import core

router = APIRouter()


# === Helper Functions ===

def _get_current_user(authorization: Optional[str] = None) -> Optional[core.User]:
    """Extract user from authorization header (simplified for demo)."""
    if not authorization:
        return None
    
    # In production, this would validate JWT token
    # For demo, we use format: "Bearer user_id"
    try:
        parts = authorization.split(" ")
        if len(parts) != 2 or parts[0] != "Bearer":
            return None
        user_id = parts[1]
        return core.get_user_by_id(user_id)
    except Exception:
        return None


def _require_auth(authorization: Optional[str]) -> core.User:
    """Require authentication."""
    user = _get_current_user(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    if user.status == UserStatus.INACTIVE:
        raise HTTPException(status_code=403, detail="Account deactivated. Contact administrator.")
    if user.status == UserStatus.LOCKED:
        raise HTTPException(status_code=403, detail="Account locked. Try again later.")
    return user


def _require_role(user: core.User, allowed_roles: list[UserRole]) -> None:
    """Require specific role(s)."""
    if user.role not in allowed_roles:
        core.create_audit_log(
            action="ACCESS_DENIED",
            entity_type="RBAC",
            user_id=user.id,
            new_values={"attempted_roles": [r.value for r in allowed_roles], "user_role": user.role.value},
        )
        raise HTTPException(status_code=403, detail="Access Denied: Insufficient permissions")


def _user_to_response(user: core.User) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        role=user.role,
        status=user.status,
        employee_id=user.employee_id,
        phone=user.phone,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


def _transaction_to_response(t: core.LendingTransaction) -> LendingTransactionResponse:
    book = core.get_book_by_id(t.book_id)
    member = core.get_member_by_id(t.member_id)
    member_user = core.get_user_by_id(member.user_id) if member else None
    issued_by_user = core.get_user_by_id(t.issued_by)
    returned_to_user = core.get_user_by_id(t.returned_to) if t.returned_to else None
    
    return LendingTransactionResponse(
        id=t.id,
        book_id=t.book_id,
        member_id=t.member_id,
        issued_by=t.issued_by,
        returned_to=t.returned_to,
        issue_date=t.issue_date,
        due_date=t.due_date,
        return_date=t.return_date,
        renewal_count=t.renewal_count,
        status=t.status,
        fine_amount=t.fine_amount,
        fine_paid=t.fine_paid,
        notes=t.notes,
        created_at=t.created_at,
        updated_at=t.updated_at,
        book_title=book.title if book else None,
        book_isbn=book.isbn if book else None,
        member_name=f"{member_user.first_name} {member_user.last_name}" if member_user else None,
        member_code=member.member_code if member else None,
        issued_by_name=f"{issued_by_user.first_name} {issued_by_user.last_name}" if issued_by_user else None,
        returned_to_name=f"{returned_to_user.first_name} {returned_to_user.last_name}" if returned_to_user else None,
    )


# === Health Check ===

@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# === Authentication ===

@router.post("/api/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    user = core.get_user_by_email(request.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if user.status == UserStatus.LOCKED:
        if user.locked_until and datetime.utcnow() > user.locked_until:
            # Unlock the account
            core.reset_failed_login(user.id)
            user = core.get_user_by_id(user.id)
        else:
            raise HTTPException(status_code=403, detail="Account locked. Try again later.")
    
    if user.status == UserStatus.INACTIVE:
        raise HTTPException(status_code=403, detail="Account deactivated. Contact administrator.")
    
    if not core.verify_password(user.id, request.password):
        core.increment_failed_login(user.id)
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    core.reset_failed_login(user.id)
    
    # In production, generate JWT token
    # For demo, return user_id as token
    return LoginResponse(
        access_token=user.id,
        token_type="bearer",
        user=_user_to_response(user),
    )


@router.post("/api/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    # In production, invalidate token
    return {"message": "Logged out successfully"}


# === User Management ===

@router.get("/api/users", response_model=list[UserResponse])
async def list_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    users = core.get_all_users(role=role, status=status)
    return [_user_to_response(u) for u in users]


@router.get("/api/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    authorization: Optional[str] = Header(None),
):
    current_user = _require_auth(authorization)
    
    # Users can view their own profile
    if current_user.id != user_id:
        _require_role(current_user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return _user_to_response(user)


@router.post("/api/users", response_model=UserResponse, status_code=201)
async def create_user(
    data: UserCreate,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    # Check if email exists
    existing = core.get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_user = core.create_user(data)
    
    core.create_audit_log(
        action="CREATE_USER",
        entity_type="User",
        entity_id=new_user.id,
        user_id=user.id,
        new_values={"email": new_user.email, "role": new_user.role.value},
    )
    
    return _user_to_response(new_user)


@router.put("/api/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    data: UserUpdate,
    authorization: Optional[str] = Header(None),
):
    current_user = _require_auth(authorization)
    
    # Users can update their own profile (limited fields)
    if current_user.id != user_id:
        _require_role(current_user, [UserRole.ADMIN])
    
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Non-admins can only update certain fields
    if current_user.role != UserRole.ADMIN:
        allowed_fields = {"phone"}
        update_data = data.model_dump(exclude_unset=True)
        for field in update_data:
            if field not in allowed_fields:
                raise HTTPException(status_code=403, detail=f"Cannot update field: {field}")
    
    updated = core.update_user(user_id, data)
    return _user_to_response(updated)


@router.delete("/api/users/{user_id}")
async def delete_user(
    user_id: str,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    target = core.get_user_by_id(user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Prevent self-deactivation
    if user.id == user_id:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own account")
    
    core.deactivate_user(user_id)
    
    core.create_audit_log(
        action="DEACTIVATE_USER",
        entity_type="User",
        entity_id=user_id,
        user_id=user.id,
    )
    
    return {"message": "User deactivated successfully"}


@router.put("/api/users/{user_id}/role", response_model=UserResponse)
async def update_user_role(
    user_id: str,
    data: UserRoleUpdate,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    target = core.get_user_by_id(user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    
    old_role = target.role
    updated = core.update_user_role(user_id, data.role)
    
    core.create_audit_log(
        action="UPDATE_ROLE",
        entity_type="User",
        entity_id=user_id,
        user_id=user.id,
        old_values={"role": old_role.value},
        new_values={"role": data.role.value},
    )
    
    return _user_to_response(updated)


# === Book Catalog ===

@router.get("/api/books", response_model=list[Book])
async def list_books(
    category: Optional[str] = None,
    available_only: bool = False,
    authorization: Optional[str] = Header(None),
):
    # Public endpoint but with limited data for guests
    books = core.get_all_books(category=category, available_only=available_only)
    return books


@router.get("/api/books/search", response_model=list[Book])
async def search_books(
    q: Optional[str] = None,
    category: Optional[str] = None,
    available_only: bool = False,
    year_from: Optional[int] = None,
    year_to: Optional[int] = None,
    authorization: Optional[str] = Header(None),
):
    books = core.search_books(
        query=q,
        category=category,
        available_only=available_only,
        publication_year_from=year_from,
        publication_year_to=year_to,
    )
    return books


@router.get("/api/books/{book_id}", response_model=Book)
async def get_book(book_id: str):
    book = core.get_book_by_id(book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


@router.get("/api/books/isbn/{isbn}", response_model=Book)
async def get_book_by_isbn(isbn: str):
    book = core.get_book_by_isbn(isbn)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


@router.post("/api/books", response_model=Book, status_code=201)
async def create_book(
    data: BookCreate,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    # Check if ISBN exists
    existing = core.get_book_by_isbn(data.isbn)
    if existing:
        raise HTTPException(status_code=400, detail="ISBN already exists")
    
    book = core.create_book(data)
    
    core.create_audit_log(
        action="CREATE_BOOK",
        entity_type="Book",
        entity_id=book.id,
        user_id=user.id,
        new_values={"isbn": book.isbn, "title": book.title},
    )
    
    return book


@router.put("/api/books/{book_id}", response_model=Book)
async def update_book(
    book_id: str,
    data: BookUpdate,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    book = core.get_book_by_id(book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    updated = core.update_book(book_id, data)
    
    core.create_audit_log(
        action="UPDATE_BOOK",
        entity_type="Book",
        entity_id=book_id,
        user_id=user.id,
    )
    
    return updated


@router.delete("/api/books/{book_id}")
async def delete_book(
    book_id: str,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    book = core.get_book_by_id(book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    success = core.delete_book(book_id)
    if not success:
        raise HTTPException(status_code=400, detail="Cannot remove: Book currently on loan")
    
    core.create_audit_log(
        action="DELETE_BOOK",
        entity_type="Book",
        entity_id=book_id,
        user_id=user.id,
    )
    
    return {"message": "Book removed successfully"}


# === Member Management ===

@router.get("/api/members", response_model=list[MemberResponse])
async def list_members(
    status: Optional[MemberStatus] = None,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    members = core.get_all_members(status=status)
    result = []
    for m in members:
        member_user = core.get_user_by_id(m.user_id)
        result.append(MemberResponse(
            id=m.id,
            user_id=m.user_id,
            member_code=m.member_code,
            phone=m.phone,
            address=m.address,
            id_proof_type=m.id_proof_type,
            id_proof_number=m.id_proof_number,
            borrowing_limit=m.borrowing_limit,
            outstanding_fines=m.outstanding_fines,
            status=m.status,
            membership_expiry=m.membership_expiry,
            created_at=m.created_at,
            updated_at=m.updated_at,
            user=_user_to_response(member_user) if member_user else None,
        ))
    return result


@router.get("/api/members/{member_id}", response_model=MemberResponse)
async def get_member(
    member_id: str,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    
    member = core.get_member_by_id(member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    # Members can view their own profile
    if user.role == UserRole.MEMBER:
        user_member = core.get_member_by_user_id(user.id)
        if not user_member or user_member.id != member_id:
            raise HTTPException(status_code=403, detail="Access denied")
    
    member_user = core.get_user_by_id(member.user_id)
    return MemberResponse(
        id=member.id,
        user_id=member.user_id,
        member_code=member.member_code,
        phone=member.phone,
        address=member.address,
        id_proof_type=member.id_proof_type,
        id_proof_number=member.id_proof_number,
        borrowing_limit=member.borrowing_limit,
        outstanding_fines=member.outstanding_fines,
        status=member.status,
        membership_expiry=member.membership_expiry,
        created_at=member.created_at,
        updated_at=member.updated_at,
        user=_user_to_response(member_user) if member_user else None,
    )


@router.get("/api/members/code/{member_code}", response_model=MemberResponse)
async def get_member_by_code(
    member_code: str,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    member = core.get_member_by_code(member_code)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    member_user = core.get_user_by_id(member.user_id)
    return MemberResponse(
        id=member.id,
        user_id=member.user_id,
        member_code=member.member_code,
        phone=member.phone,
        address=member.address,
        id_proof_type=member.id_proof_type,
        id_proof_number=member.id_proof_number,
        borrowing_limit=member.borrowing_limit,
        outstanding_fines=member.outstanding_fines,
        status=member.status,
        membership_expiry=member.membership_expiry,
        created_at=member.created_at,
        updated_at=member.updated_at,
        user=_user_to_response(member_user) if member_user else None,
    )


@router.post("/api/members", response_model=MemberResponse, status_code=201)
async def register_member(
    data: MemberCreate,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    # Check if email exists
    existing = core.get_user_by_email(data.email)
    if existing:
        existing_member = core.get_member_by_user_id(existing.id)
        if existing_member:
            raise HTTPException(
                status_code=400,
                detail=f"Email already registered. Member ID: {existing_member.member_code}"
            )
    
    member, member_user = core.create_member(data)
    
    core.create_audit_log(
        action="REGISTER_MEMBER",
        entity_type="Member",
        entity_id=member.id,
        user_id=user.id,
        new_values={"member_code": member.member_code, "email": data.email},
    )
    
    return MemberResponse(
        id=member.id,
        user_id=member.user_id,
        member_code=member.member_code,
        phone=member.phone,
        address=member.address,
        id_proof_type=member.id_proof_type,
        id_proof_number=member.id_proof_number,
        borrowing_limit=member.borrowing_limit,
        outstanding_fines=member.outstanding_fines,
        status=member.status,
        membership_expiry=member.membership_expiry,
        created_at=member.created_at,
        updated_at=member.updated_at,
        user=_user_to_response(member_user),
    )


@router.put("/api/members/{member_id}", response_model=MemberResponse)
async def update_member(
    member_id: str,
    data: MemberUpdate,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    
    member = core.get_member_by_id(member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    # Members can update their own limited fields
    if user.role == UserRole.MEMBER:
        user_member = core.get_member_by_user_id(user.id)
        if not user_member or user_member.id != member_id:
            raise HTTPException(status_code=403, detail="Access denied")
        
        allowed_fields = {"phone", "address"}
        update_data = data.model_dump(exclude_unset=True)
        for field in update_data:
            if field not in allowed_fields:
                raise HTTPException(status_code=403, detail=f"Cannot update field: {field}")
    else:
        _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    updated = core.update_member(member_id, data)
    member_user = core.get_user_by_id(updated.user_id)
    
    return MemberResponse(
        id=updated.id,
        user_id=updated.user_id,
        member_code=updated.member_code,
        phone=updated.phone,
        address=updated.address,
        id_proof_type=updated.id_proof_type,
        id_proof_number=updated.id_proof_number,
        borrowing_limit=updated.borrowing_limit,
        outstanding_fines=updated.outstanding_fines,
        status=updated.status,
        membership_expiry=updated.membership_expiry,
        created_at=updated.created_at,
        updated_at=updated.updated_at,
        user=_user_to_response(member_user) if member_user else None,
    )


# === Lending Operations ===

@router.get("/api/lending/transactions", response_model=list[LendingTransactionResponse])
async def list_transactions(
    status: Optional[LendingStatus] = None,
    member_id: Optional[str] = None,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    
    # Members can only see their own transactions
    if user.role == UserRole.MEMBER:
        user_member = core.get_member_by_user_id(user.id)
        if not user_member:
            return []
        transactions = core.get_transactions_by_member(user_member.id)
    else:
        _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
        if member_id:
            transactions = core.get_transactions_by_member(member_id)
        else:
            transactions = core.get_all_transactions(status=status)
    
    return [_transaction_to_response(t) for t in transactions]


@router.get("/api/lending/transactions/{transaction_id}", response_model=LendingTransactionResponse)
async def get_transaction(
    transaction_id: str,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    
    transaction = core.get_transaction_by_id(transaction_id)
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Members can only see their own transactions
    if user.role == UserRole.MEMBER:
        user_member = core.get_member_by_user_id(user.id)
        if not user_member or user_member.id != transaction.member_id:
            raise HTTPException(status_code=403, detail="Access denied")
    
    return _transaction_to_response(transaction)


@router.post("/api/lending/issue", response_model=LendingTransactionResponse, status_code=201)
async def issue_book(
    data: LendingIssue,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    transaction, error = core.issue_book(data, user.id)
    if error:
        raise HTTPException(status_code=400, detail=error)
    
    core.create_audit_log(
        action="ISSUE_BOOK",
        entity_type="LendingTransaction",
        entity_id=transaction.id,
        user_id=user.id,
        new_values={"book_id": data.book_id, "member_id": data.member_id},
    )
    
    return _transaction_to_response(transaction)


@router.post("/api/lending/return", response_model=LendingTransactionResponse)
async def return_book(
    data: LendingReturn,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    transaction, error = core.return_book(data, user.id)
    if error:
        raise HTTPException(status_code=400, detail=error)
    
    core.create_audit_log(
        action="RETURN_BOOK",
        entity_type="LendingTransaction",
        entity_id=transaction.id,
        user_id=user.id,
        new_values={"fine_amount": str(transaction.fine_amount)},
    )
    
    return _transaction_to_response(transaction)


@router.post("/api/lending/renew", response_model=LendingTransactionResponse)
async def renew_book(
    data: LendingRenew,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    
    transaction = core.get_transaction_by_id(data.transaction_id)
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Members can renew their own books
    if user.role == UserRole.MEMBER:
        user_member = core.get_member_by_user_id(user.id)
        if not user_member or user_member.id != transaction.member_id:
            raise HTTPException(status_code=403, detail="Access denied")
    
    renewed, error = core.renew_book(data, user.id)
    if error:
        raise HTTPException(status_code=400, detail=error)
    
    return _transaction_to_response(renewed)


@router.get("/api/lending/member/{member_id}", response_model=list[LendingTransactionResponse])
async def get_member_transactions(
    member_id: str,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    
    # Members can only see their own transactions
    if user.role == UserRole.MEMBER:
        user_member = core.get_member_by_user_id(user.id)
        if not user_member or user_member.id != member_id:
            raise HTTPException(status_code=403, detail="Access denied")
    
    transactions = core.get_transactions_by_member(member_id)
    return [_transaction_to_response(t) for t in transactions]


@router.get("/api/lending/overdue", response_model=list[LendingTransactionResponse])
async def get_overdue_transactions(
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN, UserRole.LIBRARIAN])
    
    core.update_overdue_status()
    transactions = core.get_all_transactions(status=LendingStatus.OVERDUE)
    return [_transaction_to_response(t) for t in transactions]


# === Dashboard ===

@router.get("/api/dashboard/staff-metrics", response_model=StaffMetricsSummary)
async def get_staff_metrics_summary(
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    return core.get_staff_metrics_summary()


@router.get("/api/dashboard/librarian-metrics", response_model=list[LibrarianMetrics])
async def get_librarian_metrics(
    start_date: date = Query(default=None),
    end_date: date = Query(default=None),
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    if not start_date:
        start_date = date.today() - timedelta(days=30)
    if not end_date:
        end_date = date.today()
    
    return core.get_librarian_metrics(start_date, end_date)


@router.get("/api/dashboard/activity-timeline", response_model=list[ActivityTimeSlot])
async def get_activity_timeline(
    activity_date: date = Query(default=None),
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    if not activity_date:
        activity_date = date.today()
    
    return core.get_activity_timeline(activity_date)


@router.get("/api/dashboard/operational-summary", response_model=OperationalMetrics)
async def get_operational_summary(
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    return core.get_operational_metrics()


# === Reports ===

@router.post("/api/reports/staff-activity", response_model=ReportResponse)
async def generate_staff_activity_report(
    config: ReportConfig,
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    return core.generate_staff_report(config)


@router.get("/api/reports/export/csv")
async def export_report_csv(
    start_date: date,
    end_date: date,
    librarian_id: Optional[str] = None,
    metric_type: str = "both",
    grouping: str = "daily",
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    config = ReportConfig(
        start_date=start_date,
        end_date=end_date,
        librarian_id=librarian_id,
        metric_type=metric_type,
        grouping=grouping,
    )
    report = core.generate_staff_report(config)
    
    # Generate CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Books Issued", "Books Returned", "Total"])
    for row in report.rows:
        writer.writerow([row.date, row.books_issued, row.books_returned, row.total])
    
    # Add summary
    writer.writerow([])
    writer.writerow(["Summary"])
    writer.writerow(["Total Issued", report.summary.total_issued])
    writer.writerow(["Total Returned", report.summary.total_returned])
    writer.writerow(["Total Transactions", report.summary.total_transactions])
    writer.writerow(["Avg Daily Issued", report.summary.avg_daily_issued])
    writer.writerow(["Avg Daily Returned", report.summary.avg_daily_returned])
    writer.writerow(["Period Days", report.summary.period_days])
    
    csv_content = output.getvalue()
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=staff_report_{start_date}_{end_date}.csv"
        }
    )


# === Audit Logs ===

@router.get("/api/audit-logs", response_model=list[AuditLog])
async def get_audit_logs(
    user_id: Optional[str] = None,
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    limit: int = Query(default=100, le=1000),
    authorization: Optional[str] = Header(None),
):
    user = _require_auth(authorization)
    _require_role(user, [UserRole.ADMIN])
    
    return core.get_audit_logs(
        user_id=user_id,
        entity_type=entity_type,
        action=action,
        limit=limit,
    )


# === Categories ===

@router.get("/api/categories")
async def get_categories():
    """Get list of unique book categories."""
    books = core.get_all_books()
    categories = set()
    for book in books:
        if book.category:
            categories.add(book.category)
    return sorted(list(categories))
