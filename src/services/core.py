import uuid
import hashlib
import secrets
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    MemberRegistrationRequest,
    MemberUpdateRequest,
)

_MEMBERS = "members"
_BORROWINGS = "borrowings"
_NOTIFICATIONS = "notifications"
_SESSIONS = "sessions"


def _hash_password(password: str) -> str:
    """Simple password hashing using SHA-256."""
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, password_hash: str) -> bool:
    """Verify password against stored hash."""
    return _hash_password(password) == password_hash


def _generate_token() -> str:
    """Generate a random token for authentication."""
    return secrets.token_urlsafe(32)


def _next_member_number(store: dict[str, Any]) -> str:
    """Generate sequential member number LIB-NNNNN."""
    count = len(store[_MEMBERS])
    return f"LIB-{count + 1:05d}"


def _format_member_response(member: dict) -> dict:
    """Format member for response (exclude password_hash)."""
    return {
        "id": member["id"],
        "email": member["email"],
        "first_name": member["first_name"],
        "last_name": member["last_name"],
        "phone": member.get("phone"),
        "address": member.get("address"),
        "member_number": member["member_number"],
        "membership_status": member["membership_status"],
        "created_at": member["created_at"],
        "updated_at": member["updated_at"],
    }


def _update_borrowing_status(borrowing: dict) -> dict:
    """Update borrowing status based on due_date and returned_at."""
    if borrowing.get("returned_at"):
        borrowing["status"] = "returned"
    elif borrowing["due_date"] < date.today().isoformat():
        borrowing["status"] = "overdue"
    else:
        borrowing["status"] = "active"
    return borrowing


def register_member(store: dict[str, Any], data: MemberRegistrationRequest) -> dict:
    """Register a new member."""
    email_lower = data.email.lower()
    
    for member in store[_MEMBERS].values():
        if member["email"].lower() == email_lower:
            return {"error": "email_exists"}
    
    member_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    member = {
        "id": member_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "address": data.address,
        "member_number": _next_member_number(store),
        "membership_status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_MEMBERS][member_id] = member
    
    token = _generate_token()
    store[_SESSIONS][token] = {
        "member_id": member_id,
        "created_at": now,
    }
    
    return {
        "member": _format_member_response(member),
        "token": token,
    }


def login_member(store: dict[str, Any], email: str, password: str) -> dict:
    """Authenticate a member."""
    email_lower = email.lower()
    
    member = None
    for m in store[_MEMBERS].values():
        if m["email"].lower() == email_lower:
            member = m
            break
    
    if not member or not _verify_password(password, member["password_hash"]):
        return {"error": "invalid_credentials"}
    
    token = _generate_token()
    store[_SESSIONS][token] = {
        "member_id": member["id"],
        "created_at": datetime.utcnow(),
    }
    
    return {
        "member": _format_member_response(member),
        "token": token,
    }


def logout_member(store: dict[str, Any], token: str) -> None:
    """Invalidate a session token."""
    if token in store[_SESSIONS]:
        del store[_SESSIONS][token]


def validate_token(store: dict[str, Any], token: str) -> Optional[str]:
    """Validate token and return member_id if valid."""
    session = store[_SESSIONS].get(token)
    if session:
        return session["member_id"]
    return None


def change_password(store: dict[str, Any], member_id: str, current_password: str, new_password: str) -> dict:
    """Change member password."""
    member = store[_MEMBERS].get(member_id)
    if not member:
        return {"error": "member_not_found"}
    
    if not _verify_password(current_password, member["password_hash"]):
        return {"error": "invalid_current_password"}
    
    member["password_hash"] = _hash_password(new_password)
    member["updated_at"] = datetime.utcnow()
    
    return {"success": True}


def get_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get member by ID."""
    member = store[_MEMBERS].get(member_id)
    if member:
        return _format_member_response(member)
    return None


def update_member(store: dict[str, Any], member_id: str, data: MemberUpdateRequest) -> Optional[dict]:
    """Update member profile."""
    member = store[_MEMBERS].get(member_id)
    if not member:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            member[field] = value
    
    member["updated_at"] = datetime.utcnow()
    
    return _format_member_response(member)


def get_borrowings(
    store: dict[str, Any],
    member_id: str,
    status: Optional[str] = None,
    sort_by: str = "borrowed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    """Get borrowings for a member with filtering, sorting, and pagination."""
    items = [
        _update_borrowing_status(b.copy())
        for b in store[_BORROWINGS].values()
        if b["member_id"] == member_id
    ]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    reverse = (order == "desc")
    if sort_by == "book_title":
        items.sort(key=lambda i: i.get("book_title", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_borrowing(store: dict[str, Any], member_id: str, borrowing_id: str) -> Optional[dict]:
    """Get a specific borrowing for a member."""
    borrowing = store[_BORROWINGS].get(borrowing_id)
    if borrowing and borrowing["member_id"] == member_id:
        return _update_borrowing_status(borrowing.copy())
    return None


def renew_borrowing(store: dict[str, Any], member_id: str, borrowing_id: str) -> dict:
    """Renew a borrowing (extend due date by 14 days)."""
    borrowing = store[_BORROWINGS].get(borrowing_id)
    
    if not borrowing or borrowing["member_id"] != member_id:
        return {"error": "not_found"}
    
    borrowing = _update_borrowing_status(borrowing)
    
    if borrowing["status"] != "active":
        return {"error": "not_active"}
    
    if borrowing["renewal_count"] >= 2:
        return {"error": "max_renewals"}
    
    current_due = date.fromisoformat(borrowing["due_date"])
    new_due = current_due + timedelta(days=14)
    
    borrowing["due_date"] = new_due.isoformat()
    borrowing["renewal_count"] += 1
    borrowing["updated_at"] = datetime.utcnow()
    
    _create_notification(
        store,
        member_id,
        "Borrowing Renewed",
        f"Your borrowing of '{borrowing['book_title']}' has been renewed. New due date: {new_due.isoformat()}",
        "renewal_success"
    )
    
    return _update_borrowing_status(borrowing.copy())


def get_notifications(
    store: dict[str, Any],
    member_id: str,
    is_read: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get notifications for a member with filtering and pagination."""
    items = [
        n for n in store[_NOTIFICATIONS].values()
        if n["member_id"] == member_id
    ]
    
    unread_count = sum(1 for n in items if not n["is_read"])
    
    if is_read is not None:
        items = [i for i in items if i["is_read"] == is_read]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "unread_count": unread_count,
    }


def mark_notification_read(store: dict[str, Any], member_id: str, notification_id: str) -> Optional[dict]:
    """Mark a notification as read."""
    notification = store[_NOTIFICATIONS].get(notification_id)
    if not notification or notification["member_id"] != member_id:
        return None
    
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], member_id: str) -> int:
    """Mark all notifications for a member as read."""
    count = 0
    for notification in store[_NOTIFICATIONS].values():
        if notification["member_id"] == member_id and not notification["is_read"]:
            notification["is_read"] = True
            count += 1
    return count


def _create_notification(
    store: dict[str, Any],
    member_id: str,
    title: str,
    message: str,
    notification_type: str
) -> dict:
    """Create a notification for a member."""
    notification_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    notification = {
        "id": notification_id,
        "member_id": member_id,
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "is_read": False,
        "created_at": now,
    }
    
    store[_NOTIFICATIONS][notification_id] = notification
    return notification


def _create_borrowing(
    store: dict[str, Any],
    member_id: str,
    book_title: str,
    book_author: str,
    book_isbn: str,
    borrowed_at: datetime,
    due_date: date,
    returned_at: Optional[datetime] = None,
    renewal_count: int = 0
) -> dict:
    """Create a borrowing record."""
    borrowing_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    borrowing = {
        "id": borrowing_id,
        "member_id": member_id,
        "book_title": book_title,
        "book_author": book_author,
        "book_isbn": book_isbn,
        "borrowed_at": borrowed_at,
        "due_date": due_date.isoformat(),
        "returned_at": returned_at,
        "status": "active",
        "renewal_count": renewal_count,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_BORROWINGS][borrowing_id] = borrowing
    return _update_borrowing_status(borrowing)


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_MEMBERS]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    member1_id = str(uuid.uuid4())
    member1 = {
        "id": member1_id,
        "email": "john.smith@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Smith",
        "phone": "+1-555-0101",
        "address": "123 Main Street, Springfield, IL 62701",
        "member_number": "LIB-00001",
        "membership_status": "active",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    store[_MEMBERS][member1_id] = member1
    
    member2_id = str(uuid.uuid4())
    member2 = {
        "id": member2_id,
        "email": "emily.johnson@example.com",
        "password_hash": _hash_password("securepass456"),
        "first_name": "Emily",
        "last_name": "Johnson",
        "phone": "+1-555-0102",
        "address": "456 Oak Avenue, Chicago, IL 60601",
        "member_number": "LIB-00002",
        "membership_status": "active",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    store[_MEMBERS][member2_id] = member2
    
    member3_id = str(uuid.uuid4())
    member3 = {
        "id": member3_id,
        "email": "michael.brown@example.com",
        "password_hash": _hash_password("mypassword789"),
        "first_name": "Michael",
        "last_name": "Brown",
        "phone": None,
        "address": "789 Elm Street, Boston, MA 02101",
        "member_number": "LIB-00003",
        "membership_status": "suspended",
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=5),
    }
    store[_MEMBERS][member3_id] = member3
    
    _create_borrowing(
        store,
        member1_id,
        "The Great Gatsby",
        "F. Scott Fitzgerald",
        "978-0743273565",
        now - timedelta(days=10),
        today + timedelta(days=4),
    )
    
    _create_borrowing(
        store,
        member1_id,
        "To Kill a Mockingbird",
        "Harper Lee",
        "978-0446310789",
        now - timedelta(days=25),
        today - timedelta(days=4),
    )
    
    _create_borrowing(
        store,
        member1_id,
        "1984",
        "George Orwell",
        "978-0451524935",
        now - timedelta(days=45),
        today - timedelta(days=31),
        returned_at=now - timedelta(days=32),
    )
    
    _create_borrowing(
        store,
        member2_id,
        "Pride and Prejudice",
        "Jane Austen",
        "978-0141439518",
        now - timedelta(days=7),
        today + timedelta(days=7),
    )
    
    _create_borrowing(
        store,
        member2_id,
        "The Catcher in the Rye",
        "J.D. Salinger",
        "978-0316769488",
        now - timedelta(days=30),
        today - timedelta(days=16),
        returned_at=now - timedelta(days=18),
    )
    
    _create_notification(
        store,
        member1_id,
        "Book Due Soon",
        "Your borrowing of 'The Great Gatsby' is due in 4 days.",
        "due_reminder"
    )
    
    _create_notification(
        store,
        member1_id,
        "Overdue Book Alert",
        "Your borrowing of 'To Kill a Mockingbird' is overdue. Please return it as soon as possible.",
        "overdue_alert"
    )
    
    _create_notification(
        store,
        member1_id,
        "Welcome to the Library",
        "Thank you for joining our library! Your member number is LIB-00001.",
        "system"
    )
    
    _create_notification(
        store,
        member2_id,
        "Book Due Reminder",
        "Your borrowing of 'Pride and Prejudice' is due in 7 days.",
        "due_reminder"
    )
    
    _create_notification(
        store,
        member3_id,
        "Account Suspended",
        "Your account has been suspended due to overdue books. Please contact the library.",
        "system"
    )