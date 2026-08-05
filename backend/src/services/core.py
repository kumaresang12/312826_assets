"""In-memory data store and CRUD operations for Library Management System."""

import hashlib
import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Optional

from src.schemas import (
    UserRole, UserStatus, BookStatus, MemberStatus, LendingStatus,
    User, Book, Member, LendingTransaction, StaffActivityMetric, AuditLog,
    UserCreate, UserUpdate, BookCreate, BookUpdate, MemberCreate, MemberUpdate,
    LendingIssue, LendingReturn, LendingRenew,
    StaffMetricsSummary, LibrarianMetrics, OperationalMetrics, ActivityTimeSlot,
    ReportConfig, ReportRow, ReportSummary, ReportResponse,
)

# === In-Memory Store ===
_store: dict = {
    "users": {},
    "books": {},
    "members": {},
    "lending_transactions": {},
    "staff_activity_metrics": {},
    "audit_logs": {},
}

# Fine rate per day for overdue books
FINE_RATE_PER_DAY = Decimal("0.50")


def _hash_password(password: str) -> str:
    """Simple password hashing (for demo purposes)."""
    return hashlib.sha256(password.encode()).hexdigest()


def _now() -> datetime:
    return datetime.utcnow()


def _generate_member_code() -> str:
    """Generate a unique member code."""
    count = len(_store["members"]) + 1
    return f"MEM{count:06d}"


# === User Operations ===

def get_user_by_id(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[User]:
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


def get_all_users(role: Optional[UserRole] = None, status: Optional[UserStatus] = None) -> list[User]:
    users = list(_store["users"].values())
    if role:
        users = [u for u in users if u.role == role]
    if status:
        users = [u for u in users if u.status == status]
    return users


def create_user(data: UserCreate) -> User:
    user_id = str(uuid.uuid4())
    now = _now()
    user = User(
        id=user_id,
        email=data.email,
        first_name=data.first_name,
        last_name=data.last_name,
        role=data.role,
        employee_id=data.employee_id,
        phone=data.phone,
        status=UserStatus.ACTIVE,
        failed_login_attempts=0,
        locked_until=None,
        last_login=None,
        created_at=now,
        updated_at=now,
    )
    # Store password hash separately (not in User model for security)
    _store["users"][user_id] = user
    _store.setdefault("passwords", {})[user_id] = _hash_password(data.password)
    return user


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(user, key, value)
    user.updated_at = _now()
    _store["users"][user_id] = user
    return user


def update_user_role(user_id: str, role: UserRole) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    user.role = role
    user.updated_at = _now()
    _store["users"][user_id] = user
    return user


def deactivate_user(user_id: str) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    user.status = UserStatus.INACTIVE
    user.updated_at = _now()
    _store["users"][user_id] = user
    return user


def verify_password(user_id: str, password: str) -> bool:
    stored_hash = _store.get("passwords", {}).get(user_id)
    if not stored_hash:
        return False
    return stored_hash == _hash_password(password)


def increment_failed_login(user_id: str) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    user.failed_login_attempts += 1
    if user.failed_login_attempts >= 5:
        user.status = UserStatus.LOCKED
        user.locked_until = _now() + timedelta(minutes=30)
    user.updated_at = _now()
    _store["users"][user_id] = user
    return user


def reset_failed_login(user_id: str) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login = _now()
    user.updated_at = _now()
    _store["users"][user_id] = user
    return user


# === Book Operations ===

def get_book_by_id(book_id: str) -> Optional[Book]:
    return _store["books"].get(book_id)


def get_book_by_isbn(isbn: str) -> Optional[Book]:
    for book in _store["books"].values():
        if book.isbn == isbn:
            return book
    return None


def get_all_books(
    status: Optional[BookStatus] = None,
    category: Optional[str] = None,
    available_only: bool = False,
) -> list[Book]:
    books = list(_store["books"].values())
    if status:
        books = [b for b in books if b.status == status]
    else:
        books = [b for b in books if b.status == BookStatus.ACTIVE]
    if category:
        books = [b for b in books if b.category and category.lower() in b.category.lower()]
    if available_only:
        books = [b for b in books if b.available_copies > 0]
    return books


def search_books(
    query: Optional[str] = None,
    category: Optional[str] = None,
    available_only: bool = False,
    publication_year_from: Optional[int] = None,
    publication_year_to: Optional[int] = None,
) -> list[Book]:
    books = get_all_books(status=BookStatus.ACTIVE, category=category, available_only=available_only)
    
    if query:
        query_lower = query.lower()
        books = [
            b for b in books
            if query_lower in b.title.lower()
            or query_lower in b.author.lower()
            or query_lower in b.isbn.lower()
            or (b.description and query_lower in b.description.lower())
        ]
    
    if publication_year_from:
        books = [b for b in books if b.publication_year and b.publication_year >= publication_year_from]
    if publication_year_to:
        books = [b for b in books if b.publication_year and b.publication_year <= publication_year_to]
    
    return books


def create_book(data: BookCreate) -> Book:
    book_id = str(uuid.uuid4())
    now = _now()
    book = Book(
        id=book_id,
        isbn=data.isbn,
        title=data.title,
        author=data.author,
        publisher=data.publisher,
        publication_year=data.publication_year,
        category=data.category,
        description=data.description,
        total_copies=data.total_copies,
        available_copies=data.total_copies,
        shelf_location=data.shelf_location,
        cover_image_url=data.cover_image_url,
        status=BookStatus.ACTIVE,
        created_at=now,
        updated_at=now,
    )
    _store["books"][book_id] = book
    return book


def update_book(book_id: str, data: BookUpdate) -> Optional[Book]:
    book = _store["books"].get(book_id)
    if not book:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle total_copies change
    if "total_copies" in update_data:
        old_total = book.total_copies
        new_total = update_data["total_copies"]
        diff = new_total - old_total
        book.available_copies = max(0, book.available_copies + diff)
    
    for key, value in update_data.items():
        setattr(book, key, value)
    book.updated_at = _now()
    _store["books"][book_id] = book
    return book


def delete_book(book_id: str) -> bool:
    book = _store["books"].get(book_id)
    if not book:
        return False
    
    # Check for active loans
    active_loans = [
        t for t in _store["lending_transactions"].values()
        if t.book_id == book_id and t.status == LendingStatus.ISSUED
    ]
    if active_loans:
        return False
    
    book.status = BookStatus.REMOVED
    book.updated_at = _now()
    _store["books"][book_id] = book
    return True


# === Member Operations ===

def get_member_by_id(member_id: str) -> Optional[Member]:
    return _store["members"].get(member_id)


def get_member_by_user_id(user_id: str) -> Optional[Member]:
    for member in _store["members"].values():
        if member.user_id == user_id:
            return member
    return None


def get_member_by_code(member_code: str) -> Optional[Member]:
    for member in _store["members"].values():
        if member.member_code == member_code:
            return member
    return None


def get_all_members(status: Optional[MemberStatus] = None) -> list[Member]:
    members = list(_store["members"].values())
    if status:
        members = [m for m in members if m.status == status]
    return members


def create_member(data: MemberCreate) -> tuple[Member, User]:
    # Create user account first
    user_data = UserCreate(
        email=data.email,
        first_name=data.first_name,
        last_name=data.last_name,
        role=UserRole.MEMBER,
        password=data.password,
    )
    user = create_user(user_data)
    
    # Create member record
    member_id = str(uuid.uuid4())
    now = _now()
    member = Member(
        id=member_id,
        user_id=user.id,
        member_code=_generate_member_code(),
        phone=data.phone,
        address=data.address,
        id_proof_type=data.id_proof_type,
        id_proof_number=data.id_proof_number,
        borrowing_limit=5,
        outstanding_fines=Decimal("0.00"),
        status=MemberStatus.ACTIVE,
        membership_expiry=date.today() + timedelta(days=365),
        created_at=now,
        updated_at=now,
    )
    _store["members"][member_id] = member
    return member, user


def update_member(member_id: str, data: MemberUpdate) -> Optional[Member]:
    member = _store["members"].get(member_id)
    if not member:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(member, key, value)
    member.updated_at = _now()
    _store["members"][member_id] = member
    return member


def get_member_active_loans_count(member_id: str) -> int:
    return len([
        t for t in _store["lending_transactions"].values()
        if t.member_id == member_id and t.status == LendingStatus.ISSUED
    ])


# === Lending Operations ===

def get_transaction_by_id(transaction_id: str) -> Optional[LendingTransaction]:
    return _store["lending_transactions"].get(transaction_id)


def get_transactions_by_member(member_id: str) -> list[LendingTransaction]:
    return [
        t for t in _store["lending_transactions"].values()
        if t.member_id == member_id
    ]


def get_transactions_by_book(book_id: str) -> list[LendingTransaction]:
    return [
        t for t in _store["lending_transactions"].values()
        if t.book_id == book_id
    ]


def get_active_transaction_for_book(book_id: str) -> Optional[LendingTransaction]:
    for t in _store["lending_transactions"].values():
        if t.book_id == book_id and t.status == LendingStatus.ISSUED:
            return t
    return None


def get_all_transactions(
    status: Optional[LendingStatus] = None,
    issued_by: Optional[str] = None,
    returned_to: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
) -> list[LendingTransaction]:
    transactions = list(_store["lending_transactions"].values())
    
    if status:
        transactions = [t for t in transactions if t.status == status]
    if issued_by:
        transactions = [t for t in transactions if t.issued_by == issued_by]
    if returned_to:
        transactions = [t for t in transactions if t.returned_to == returned_to]
    if from_date:
        transactions = [t for t in transactions if t.issue_date.date() >= from_date]
    if to_date:
        transactions = [t for t in transactions if t.issue_date.date() <= to_date]
    
    return transactions


def issue_book(data: LendingIssue, librarian_id: str) -> tuple[Optional[LendingTransaction], Optional[str]]:
    """Issue a book to a member. Returns (transaction, error_message)."""
    # Validate member
    member = get_member_by_id(data.member_id)
    if not member:
        return None, "Member not found"
    if member.status != MemberStatus.ACTIVE:
        return None, f"Member status is {member.status.value}"
    
    # Check borrowing limit
    active_loans = get_member_active_loans_count(data.member_id)
    if active_loans >= member.borrowing_limit:
        return None, f"Borrowing limit reached. Current: {active_loans}/{member.borrowing_limit} books"
    
    # Validate book
    book = get_book_by_id(data.book_id)
    if not book:
        return None, "Book not found"
    if book.status != BookStatus.ACTIVE:
        return None, "Book is not available"
    if book.available_copies <= 0:
        return None, "No copies available"
    
    # Create transaction
    now = _now()
    transaction_id = str(uuid.uuid4())
    transaction = LendingTransaction(
        id=transaction_id,
        book_id=data.book_id,
        member_id=data.member_id,
        issued_by=librarian_id,
        returned_to=None,
        issue_date=now,
        due_date=now + timedelta(days=data.due_days),
        return_date=None,
        renewal_count=0,
        status=LendingStatus.ISSUED,
        fine_amount=Decimal("0.00"),
        fine_paid=False,
        notes=data.notes,
        created_at=now,
        updated_at=now,
    )
    
    # Update book availability
    book.available_copies -= 1
    book.updated_at = now
    _store["books"][data.book_id] = book
    
    # Save transaction
    _store["lending_transactions"][transaction_id] = transaction
    
    # Update staff metrics
    _update_staff_metric(librarian_id, now.date(), issued=1, returned=0)
    
    return transaction, None


def return_book(data: LendingReturn, librarian_id: str) -> tuple[Optional[LendingTransaction], Optional[str]]:
    """Process a book return. Returns (transaction, error_message)."""
    transaction = get_transaction_by_id(data.transaction_id)
    if not transaction:
        return None, "Transaction not found"
    if transaction.status != LendingStatus.ISSUED and transaction.status != LendingStatus.OVERDUE:
        return None, f"Book already {transaction.status.value}"
    
    now = _now()
    
    # Calculate fine if overdue
    if now > transaction.due_date:
        overdue_days = (now - transaction.due_date).days
        transaction.fine_amount = FINE_RATE_PER_DAY * overdue_days
        
        # Add fine to member's account
        member = get_member_by_id(transaction.member_id)
        if member:
            member.outstanding_fines += transaction.fine_amount
            member.updated_at = now
            _store["members"][transaction.member_id] = member
    
    # Update transaction
    transaction.return_date = now
    transaction.returned_to = librarian_id
    transaction.status = LendingStatus.RETURNED
    if data.notes:
        transaction.notes = (transaction.notes or "") + f"\nReturn notes: {data.notes}"
    transaction.updated_at = now
    _store["lending_transactions"][data.transaction_id] = transaction
    
    # Update book availability
    book = get_book_by_id(transaction.book_id)
    if book:
        book.available_copies += 1
        book.updated_at = now
        _store["books"][transaction.book_id] = book
    
    # Update staff metrics
    _update_staff_metric(librarian_id, now.date(), issued=0, returned=1)
    
    return transaction, None


def renew_book(data: LendingRenew, librarian_id: str) -> tuple[Optional[LendingTransaction], Optional[str]]:
    """Renew a book loan. Returns (transaction, error_message)."""
    transaction = get_transaction_by_id(data.transaction_id)
    if not transaction:
        return None, "Transaction not found"
    if transaction.status != LendingStatus.ISSUED:
        return None, f"Cannot renew: status is {transaction.status.value}"
    if transaction.renewal_count >= 2:
        return None, "Maximum renewals (2) reached"
    
    now = _now()
    transaction.due_date = transaction.due_date + timedelta(days=data.additional_days)
    transaction.renewal_count += 1
    transaction.updated_at = now
    _store["lending_transactions"][data.transaction_id] = transaction
    
    return transaction, None


def update_overdue_status():
    """Update status of overdue transactions."""
    now = _now()
    for transaction in _store["lending_transactions"].values():
        if transaction.status == LendingStatus.ISSUED and now > transaction.due_date:
            transaction.status = LendingStatus.OVERDUE
            transaction.updated_at = now


# === Staff Activity Metrics ===

def _update_staff_metric(user_id: str, activity_date: date, issued: int, returned: int):
    """Update or create staff activity metric for a given date."""
    metric_key = f"{user_id}_{activity_date.isoformat()}"
    
    existing = None
    for m in _store["staff_activity_metrics"].values():
        if m.user_id == user_id and m.activity_date == activity_date:
            existing = m
            break
    
    now = _now()
    if existing:
        existing.books_issued_count += issued
        existing.books_returned_count += returned
        existing.updated_at = now
        _store["staff_activity_metrics"][existing.id] = existing
    else:
        metric_id = str(uuid.uuid4())
        metric = StaffActivityMetric(
            id=metric_id,
            user_id=user_id,
            activity_date=activity_date,
            books_issued_count=issued,
            books_returned_count=returned,
            created_at=now,
            updated_at=now,
        )
        _store["staff_activity_metrics"][metric_id] = metric


def get_staff_metrics_summary(from_date: Optional[date] = None, to_date: Optional[date] = None) -> StaffMetricsSummary:
    """Get aggregated staff metrics summary."""
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)
    
    # Previous period for trends
    prev_week_start = week_start - timedelta(days=7)
    prev_week_end = week_start - timedelta(days=1)
    prev_month_start = (month_start - timedelta(days=1)).replace(day=1)
    prev_month_end = month_start - timedelta(days=1)
    
    # Calculate current period metrics
    total_issued_today = 0
    total_returned_today = 0
    total_issued_week = 0
    total_returned_week = 0
    total_issued_month = 0
    total_returned_month = 0
    
    # Previous period
    prev_issued_week = 0
    prev_returned_week = 0
    
    for metric in _store["staff_activity_metrics"].values():
        d = metric.activity_date
        
        if d == today:
            total_issued_today += metric.books_issued_count
            total_returned_today += metric.books_returned_count
        
        if week_start <= d <= today:
            total_issued_week += metric.books_issued_count
            total_returned_week += metric.books_returned_count
        
        if month_start <= d <= today:
            total_issued_month += metric.books_issued_count
            total_returned_month += metric.books_returned_count
        
        if prev_week_start <= d <= prev_week_end:
            prev_issued_week += metric.books_issued_count
            prev_returned_week += metric.books_returned_count
    
    # Calculate trends
    issued_trend = 0.0
    if prev_issued_week > 0:
        issued_trend = ((total_issued_week - prev_issued_week) / prev_issued_week) * 100
    
    returned_trend = 0.0
    if prev_returned_week > 0:
        returned_trend = ((total_returned_week - prev_returned_week) / prev_returned_week) * 100
    
    return StaffMetricsSummary(
        total_issued_today=total_issued_today,
        total_returned_today=total_returned_today,
        total_issued_week=total_issued_week,
        total_returned_week=total_returned_week,
        total_issued_month=total_issued_month,
        total_returned_month=total_returned_month,
        issued_trend_percent=round(issued_trend, 1),
        returned_trend_percent=round(returned_trend, 1),
    )


def get_librarian_metrics(from_date: date, to_date: date) -> list[LibrarianMetrics]:
    """Get metrics breakdown by librarian."""
    librarians = get_all_users(role=UserRole.LIBRARIAN)
    result = []
    
    for librarian in librarians:
        issued = 0
        returned = 0
        
        for metric in _store["staff_activity_metrics"].values():
            if metric.user_id == librarian.id and from_date <= metric.activity_date <= to_date:
                issued += metric.books_issued_count
                returned += metric.books_returned_count
        
        result.append(LibrarianMetrics(
            user_id=librarian.id,
            user_name=f"{librarian.first_name} {librarian.last_name}",
            books_issued=issued,
            books_returned=returned,
            total_transactions=issued + returned,
        ))
    
    return result


def get_activity_timeline(activity_date: date) -> list[ActivityTimeSlot]:
    """Get activity by hour for a given date."""
    # In real implementation, this would track hourly data
    # For demo, generate sample data
    result = []
    for hour in range(9, 21):  # Library hours 9 AM to 8 PM
        count = 0
        for t in _store["lending_transactions"].values():
            if t.issue_date.date() == activity_date and t.issue_date.hour == hour:
                count += 1
            if t.return_date and t.return_date.date() == activity_date and t.return_date.hour == hour:
                count += 1
        result.append(ActivityTimeSlot(hour=hour, count=count))
    return result


def get_operational_metrics() -> OperationalMetrics:
    """Get overall operational metrics."""
    active_members = len([m for m in _store["members"].values() if m.status == MemberStatus.ACTIVE])
    active_books = [b for b in _store["books"].values() if b.status == BookStatus.ACTIVE]
    total_books = sum(b.total_copies for b in active_books)
    books_on_loan = sum(b.total_copies - b.available_copies for b in active_books)
    
    update_overdue_status()
    overdue_count = len([
        t for t in _store["lending_transactions"].values()
        if t.status == LendingStatus.OVERDUE
    ])
    
    # Calculate average loan duration
    completed_transactions = [
        t for t in _store["lending_transactions"].values()
        if t.status == LendingStatus.RETURNED and t.return_date
    ]
    
    avg_duration = 0.0
    if completed_transactions:
        total_days = sum(
            (t.return_date - t.issue_date).days
            for t in completed_transactions
        )
        avg_duration = total_days / len(completed_transactions)
    
    on_loan_percent = (books_on_loan / total_books * 100) if total_books > 0 else 0.0
    
    return OperationalMetrics(
        total_active_members=active_members,
        total_books=total_books,
        books_on_loan=books_on_loan,
        books_on_loan_percent=round(on_loan_percent, 1),
        overdue_books=overdue_count,
        average_loan_duration_days=round(avg_duration, 1),
    )


# === Report Generation ===

def generate_staff_report(config: ReportConfig) -> ReportResponse:
    """Generate staff performance report."""
    rows = []
    total_issued = 0
    total_returned = 0
    
    # Get all metrics in date range
    metrics_in_range = [
        m for m in _store["staff_activity_metrics"].values()
        if config.start_date <= m.activity_date <= config.end_date
    ]
    
    # Filter by librarian if specified
    if config.librarian_id:
        metrics_in_range = [m for m in metrics_in_range if m.user_id == config.librarian_id]
    
    # Group by date or week or month
    if config.grouping == "daily":
        grouped = {}
        for m in metrics_in_range:
            key = m.activity_date.isoformat()
            if key not in grouped:
                grouped[key] = {"issued": 0, "returned": 0, "date": key}
            grouped[key]["issued"] += m.books_issued_count
            grouped[key]["returned"] += m.books_returned_count
        
        for key in sorted(grouped.keys()):
            data = grouped[key]
            issued = data["issued"] if config.metric_type in ("issues", "both") else 0
            returned = data["returned"] if config.metric_type in ("returns", "both") else 0
            rows.append(ReportRow(
                date=data["date"],
                books_issued=issued,
                books_returned=returned,
                total=issued + returned,
            ))
            total_issued += data["issued"]
            total_returned += data["returned"]
    else:
        # Weekly or monthly grouping
        grouped = {}
        for m in metrics_in_range:
            if config.grouping == "weekly":
                # Week starting Monday
                week_start = m.activity_date - timedelta(days=m.activity_date.weekday())
                key = f"Week of {week_start.isoformat()}"
            else:  # monthly
                key = m.activity_date.strftime("%Y-%m")
            
            if key not in grouped:
                grouped[key] = {"issued": 0, "returned": 0}
            grouped[key]["issued"] += m.books_issued_count
            grouped[key]["returned"] += m.books_returned_count
        
        for key in sorted(grouped.keys()):
            data = grouped[key]
            issued = data["issued"] if config.metric_type in ("issues", "both") else 0
            returned = data["returned"] if config.metric_type in ("returns", "both") else 0
            rows.append(ReportRow(
                date=key,
                books_issued=issued,
                books_returned=returned,
                total=issued + returned,
            ))
            total_issued += data["issued"]
            total_returned += data["returned"]
    
    period_days = (config.end_date - config.start_date).days + 1
    
    summary = ReportSummary(
        total_issued=total_issued,
        total_returned=total_returned,
        total_transactions=total_issued + total_returned,
        avg_daily_issued=round(total_issued / period_days, 2) if period_days > 0 else 0,
        avg_daily_returned=round(total_returned / period_days, 2) if period_days > 0 else 0,
        period_days=period_days,
    )
    
    return ReportResponse(
        config=config,
        summary=summary,
        rows=rows,
        generated_at=_now(),
    )


# === Audit Logging ===

def create_audit_log(
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    user_id: Optional[str] = None,
    old_values: Optional[dict] = None,
    new_values: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> AuditLog:
    log_id = str(uuid.uuid4())
    log = AuditLog(
        id=log_id,
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        old_values=old_values,
        new_values=new_values,
        ip_address=ip_address,
        user_agent=user_agent,
        created_at=_now(),
    )
    _store["audit_logs"][log_id] = log
    return log


def get_audit_logs(
    user_id: Optional[str] = None,
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    limit: int = 100,
) -> list[AuditLog]:
    logs = list(_store["audit_logs"].values())
    
    if user_id:
        logs = [l for l in logs if l.user_id == user_id]
    if entity_type:
        logs = [l for l in logs if l.entity_type == entity_type]
    if action:
        logs = [l for l in logs if l.action == action]
    
    # Sort by created_at descending
    logs.sort(key=lambda x: x.created_at, reverse=True)
    return logs[:limit]


# === Seed Data ===

def _seed():
    """Populate store with initial seed data."""
    if _store["users"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create admin user
    admin = create_user(UserCreate(
        email="admin@library.com",
        first_name="System",
        last_name="Administrator",
        role=UserRole.ADMIN,
        password="Admin123!",
        employee_id="EMP001",
    ))
    
    # Create librarians
    librarian1 = create_user(UserCreate(
        email="sarah.johnson@library.com",
        first_name="Sarah",
        last_name="Johnson",
        role=UserRole.LIBRARIAN,
        password="Librarian123!",
        employee_id="EMP002",
    ))
    
    librarian2 = create_user(UserCreate(
        email="michael.chen@library.com",
        first_name="Michael",
        last_name="Chen",
        role=UserRole.LIBRARIAN,
        password="Librarian123!",
        employee_id="EMP003",
    ))
    
    librarian3 = create_user(UserCreate(
        email="emily.davis@library.com",
        first_name="Emily",
        last_name="Davis",
        role=UserRole.LIBRARIAN,
        password="Librarian123!",
        employee_id="EMP004",
    ))
    
    # Create books
    books_data = [
        BookCreate(isbn="9780451524935", title="1984", author="George Orwell", publisher="Signet Classic", publication_year=1949, category="Fiction", description="A dystopian social science fiction novel.", total_copies=5, shelf_location="A-101"),
        BookCreate(isbn="9780061120084", title="To Kill a Mockingbird", author="Harper Lee", publisher="Harper Perennial", publication_year=1960, category="Fiction", description="A novel about racial injustice in the American South.", total_copies=4, shelf_location="A-102"),
        BookCreate(isbn="9780141439518", title="Pride and Prejudice", author="Jane Austen", publisher="Penguin Classics", publication_year=1813, category="Romance", description="A romantic novel of manners.", total_copies=3, shelf_location="A-103"),
        BookCreate(isbn="9780316769488", title="The Catcher in the Rye", author="J.D. Salinger", publisher="Little, Brown", publication_year=1951, category="Fiction", description="A story of teenage angst and alienation.", total_copies=4, shelf_location="A-104"),
        BookCreate(isbn="9780743273565", title="The Great Gatsby", author="F. Scott Fitzgerald", publisher="Scribner", publication_year=1925, category="Fiction", description="A tale of the Jazz Age.", total_copies=5, shelf_location="A-105"),
        BookCreate(isbn="9780140283334", title="On the Road", author="Jack Kerouac", publisher="Penguin Books", publication_year=1957, category="Fiction", description="A Beat Generation novel.", total_copies=2, shelf_location="B-101"),
        BookCreate(isbn="9780060850524", title="Brave New World", author="Aldous Huxley", publisher="Harper Perennial", publication_year=1932, category="Science Fiction", description="A dystopian novel about a futuristic World State.", total_copies=3, shelf_location="B-102"),
        BookCreate(isbn="9780547928227", title="The Hobbit", author="J.R.R. Tolkien", publisher="Mariner Books", publication_year=1937, category="Fantasy", description="A fantasy novel about Bilbo Baggins.", total_copies=4, shelf_location="B-103"),
        BookCreate(isbn="9780439554930", title="Harry Potter and the Sorcerer's Stone", author="J.K. Rowling", publisher="Scholastic", publication_year=1997, category="Fantasy", description="The first book in the Harry Potter series.", total_copies=6, shelf_location="B-104"),
        BookCreate(isbn="9780307474278", title="The Da Vinci Code", author="Dan Brown", publisher="Anchor", publication_year=2003, category="Thriller", description="A mystery thriller novel.", total_copies=4, shelf_location="C-101"),
        BookCreate(isbn="9780062315007", title="The Alchemist", author="Paulo Coelho", publisher="HarperOne", publication_year=1988, category="Fiction", description="A philosophical book about following your dreams.", total_copies=3, shelf_location="C-102"),
        BookCreate(isbn="9780307277671", title="The Road", author="Cormac McCarthy", publisher="Vintage", publication_year=2006, category="Fiction", description="A post-apocalyptic novel.", total_copies=2, shelf_location="C-103"),
    ]
    
    created_books = [create_book(b) for b in books_data]
    
    # Create members
    members_data = [
        MemberCreate(email="john.smith@email.com", first_name="John", last_name="Smith", password="Member123!", phone="555-0101", address="123 Main St, Springfield", id_proof_type="Driver's License", id_proof_number="DL123456"),
        MemberCreate(email="jane.doe@email.com", first_name="Jane", last_name="Doe", password="Member123!", phone="555-0102", address="456 Oak Ave, Springfield", id_proof_type="Passport", id_proof_number="PP789012"),
        MemberCreate(email="bob.wilson@email.com", first_name="Bob", last_name="Wilson", password="Member123!", phone="555-0103", address="789 Pine Rd, Springfield", id_proof_type="State ID", id_proof_number="ST345678"),
        MemberCreate(email="alice.brown@email.com", first_name="Alice", last_name="Brown", password="Member123!", phone="555-0104", address="321 Elm St, Springfield", id_proof_type="Driver's License", id_proof_number="DL901234"),
        MemberCreate(email="charlie.davis@email.com", first_name="Charlie", last_name="Davis", password="Member123!", phone="555-0105", address="654 Maple Dr, Springfield", id_proof_type="Passport", id_proof_number="PP567890"),
    ]
    
    created_members = [create_member(m)[0] for m in members_data]
    
    # Create historical lending transactions and staff metrics
    librarians = [librarian1, librarian2, librarian3]
    
    # Generate transactions for the past 30 days
    for days_ago in range(30, -1, -1):
        transaction_date = today - timedelta(days=days_ago)
        
        # Each librarian processes some books each day
        for lib_idx, librarian in enumerate(librarians):
            # Variable number of issues per day (3-8)
            num_issues = (days_ago + lib_idx) % 6 + 3
            num_returns = max(0, num_issues - 2)
            
            # Update staff metrics directly
            _update_staff_metric(librarian.id, transaction_date, num_issues, num_returns)
    
    # Create some active loans
    active_transactions = [
        (created_members[0].id, created_books[0].id, librarian1.id, 10),
        (created_members[0].id, created_books[1].id, librarian1.id, 5),
        (created_members[1].id, created_books[2].id, librarian2.id, 12),
        (created_members[2].id, created_books[3].id, librarian2.id, 7),
        (created_members[3].id, created_books[4].id, librarian3.id, 3),
        (created_members[4].id, created_books[5].id, librarian3.id, 14),  # Due today
        (created_members[0].id, created_books[6].id, librarian1.id, 20),  # Overdue
    ]
    
    for member_id, book_id, librarian_id, days_since in active_transactions:
        now = _now()
        transaction_id = str(uuid.uuid4())
        issue_date = now - timedelta(days=days_since)
        due_date = issue_date + timedelta(days=14)
        
        status = LendingStatus.ISSUED
        if due_date < now:
            status = LendingStatus.OVERDUE
        
        transaction = LendingTransaction(
            id=transaction_id,
            book_id=book_id,
            member_id=member_id,
            issued_by=librarian_id,
            returned_to=None,
            issue_date=issue_date,
            due_date=due_date,
            return_date=None,
            renewal_count=0,
            status=status,
            fine_amount=Decimal("0.00"),
            fine_paid=False,
            notes=None,
            created_at=issue_date,
            updated_at=issue_date,
        )
        _store["lending_transactions"][transaction_id] = transaction
        
        # Update book availability
        book = _store["books"][book_id]
        book.available_copies -= 1
        _store["books"][book_id] = book


# Run seed on module load
_seed()
