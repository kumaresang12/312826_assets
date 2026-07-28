import hashlib
import os
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from src.schemas import FeedbackCategory, FeedbackCreate, FeedbackTag

# In-memory stores
_feedback_store: dict[str, dict[str, Any]] = {}
_session_store: dict[str, datetime] = {}  # token -> expires_at
_auth_attempts: dict[str, dict[str, Any]] = {}  # ip_hash -> {attempts, locked_until}
_rate_limit: dict[str, dict[str, Any]] = {}  # ip_hash -> {attempts, window_start}


def hash_ip(ip: str) -> str:
    """Hash IP address for privacy."""
    return hashlib.sha256(ip.encode()).hexdigest()


def create_feedback(data: FeedbackCreate, ip_address: Optional[str] = None) -> dict[str, Any]:
    """Create a new feedback entry."""
    feedback_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    feedback = {
        "id": feedback_id,
        "rating": data.rating,
        "comment": data.comment,
        "category": data.category.value,
        "tags": [t.value for t in data.tags],
        "created_at": now,
        "ip_hash": hash_ip(ip_address) if ip_address else None,
    }
    
    _feedback_store[feedback_id] = feedback
    return feedback


def get_feedback_list(
    page: int = 1,
    limit: int = 10,
    category: Optional[str] = None,
    min_rating: Optional[int] = None,
    max_rating: Optional[int] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> tuple[list[dict[str, Any]], int]:
    """Get paginated and filtered feedback list."""
    # Filter feedback
    filtered = []
    for fb in _feedback_store.values():
        if category and fb["category"] != category:
            continue
        if min_rating and fb["rating"] < min_rating:
            continue
        if max_rating and fb["rating"] > max_rating:
            continue
        if start_date and fb["created_at"] < start_date:
            continue
        if end_date and fb["created_at"] > end_date:
            continue
        filtered.append(fb)
    
    # Sort by created_at descending (newest first)
    filtered.sort(key=lambda x: x["created_at"], reverse=True)
    
    total_items = len(filtered)
    
    # Paginate
    start = (page - 1) * limit
    end = start + limit
    paginated = filtered[start:end]
    
    return paginated, total_items


def verify_password(password: str) -> bool:
    """Verify admin password against environment variable."""
    admin_password = os.getenv("ADMIN_PASSWORD", "admin123")
    return password == admin_password


def create_session_token() -> tuple[str, int]:
    """Create a new session token. Returns (token, expires_in_seconds)."""
    token = secrets.token_urlsafe(32)
    expiry_hours = int(os.getenv("SESSION_EXPIRY_HOURS", "1"))
    expires_at = datetime.now(timezone.utc) + timedelta(hours=expiry_hours)
    expires_in = expiry_hours * 3600
    
    _session_store[token] = expires_at
    return token, expires_in


def validate_session_token(token: str) -> bool:
    """Validate session token."""
    if token not in _session_store:
        return False
    
    expires_at = _session_store[token]
    if datetime.now(timezone.utc) > expires_at:
        del _session_store[token]
        return False
    
    return True


def check_auth_lockout(ip_hash: str) -> tuple[bool, int]:
    """Check if IP is locked out from auth attempts. Returns (is_locked, attempts_remaining)."""
    if ip_hash not in _auth_attempts:
        return False, 5
    
    attempt_data = _auth_attempts[ip_hash]
    
    # Check if locked
    if attempt_data.get("locked_until"):
        if datetime.now(timezone.utc) < attempt_data["locked_until"]:
            return True, 0
        else:
            # Lockout expired, reset
            _auth_attempts[ip_hash] = {"attempts": 0, "locked_until": None}
            return False, 5
    
    attempts_remaining = 5 - attempt_data.get("attempts", 0)
    return False, max(0, attempts_remaining)


def record_auth_attempt(ip_hash: str, success: bool) -> int:
    """Record authentication attempt. Returns attempts remaining."""
    if ip_hash not in _auth_attempts:
        _auth_attempts[ip_hash] = {"attempts": 0, "locked_until": None}
    
    if success:
        # Reset on success
        _auth_attempts[ip_hash] = {"attempts": 0, "locked_until": None}
        return 5
    
    # Failed attempt
    _auth_attempts[ip_hash]["attempts"] += 1
    attempts = _auth_attempts[ip_hash]["attempts"]
    
    if attempts >= 5:
        # Lock for 5 minutes
        _auth_attempts[ip_hash]["locked_until"] = datetime.now(timezone.utc) + timedelta(minutes=5)
        return 0
    
    return 5 - attempts


def check_rate_limit(ip_hash: str, max_requests: int = 10, window_ms: int = 60000) -> bool:
    """Check if IP is rate limited. Returns True if allowed, False if limited."""
    now = datetime.now(timezone.utc)
    window = timedelta(milliseconds=window_ms)
    
    if ip_hash not in _rate_limit:
        _rate_limit[ip_hash] = {"attempts": 1, "window_start": now}
        return True
    
    rate_data = _rate_limit[ip_hash]
    
    # Check if window has expired
    if now - rate_data["window_start"] > window:
        _rate_limit[ip_hash] = {"attempts": 1, "window_start": now}
        return True
    
    # Within window, check attempts
    if rate_data["attempts"] >= max_requests:
        return False
    
    rate_data["attempts"] += 1
    return True


def _seed() -> None:
    """Seed initial data for development."""
    if _feedback_store:
        return  # Already seeded
    
    sample_feedback = [
        {
            "rating": 5,
            "comment": "Excellent service! The team was incredibly helpful and resolved my issue within minutes.",
            "category": FeedbackCategory.CUSTOMER_FEEDBACK,
            "tags": [FeedbackTag.SUPPORT, FeedbackTag.GENERAL],
        },
        {
            "rating": 4,
            "comment": "Great product overall. Would love to see more features in the future.",
            "category": FeedbackCategory.CUSTOMER_FEEDBACK,
            "tags": [FeedbackTag.PRODUCT],
        },
        {
            "rating": 5,
            "comment": "The new flexible work policy has been amazing. Really appreciate management listening to feedback.",
            "category": FeedbackCategory.EMPLOYEE_SATISFACTION,
            "tags": [FeedbackTag.WORKPLACE, FeedbackTag.MANAGEMENT],
        },
        {
            "rating": 3,
            "comment": "Good workplace but compensation could be better compared to industry standards.",
            "category": FeedbackCategory.EMPLOYEE_SATISFACTION,
            "tags": [FeedbackTag.COMPENSATION],
        },
        {
            "rating": 4,
            "comment": "Customer support team is very responsive and knowledgeable about the product.",
            "category": FeedbackCategory.CUSTOMER_FEEDBACK,
            "tags": [FeedbackTag.SUPPORT, FeedbackTag.PRODUCT],
        },
    ]
    
    for i, fb_data in enumerate(sample_feedback):
        feedback_id = str(uuid.uuid4())
        created_at = datetime.now(timezone.utc) - timedelta(hours=i * 24)
        
        _feedback_store[feedback_id] = {
            "id": feedback_id,
            "rating": fb_data["rating"],
            "comment": fb_data["comment"],
            "category": fb_data["category"].value,
            "tags": [t.value for t in fb_data["tags"]],
            "created_at": created_at,
            "ip_hash": None,
        }


# Seed on import
_seed()
