import uuid
import hashlib
import secrets
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    RegisterRequest,
    LoginRequest,
    StudentProfileRequest,
)
from src.database import get_store


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    hashed = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100000)
    return f"{salt}${hashed.hex()}"


def _verify_password(password: str, password_hash: str) -> bool:
    try:
        salt, hashed = password_hash.split("$")
        new_hash = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100000)
        return new_hash.hex() == hashed
    except ValueError:
        return False


def _generate_access_token() -> str:
    return secrets.token_urlsafe(32)


def _generate_refresh_token() -> str:
    return secrets.token_urlsafe(64)


def _generate_student_id(store: dict[str, Any]) -> str:
    year = datetime.utcnow().year
    sequence = store.get("student_id_sequence", {})
    current_count = sequence.get(str(year), 0) + 1
    sequence[str(year)] = current_count
    store["student_id_sequence"] = sequence
    return f"STU-{year}-{current_count:06d}"


def _get_user_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    for user in store["users"].values():
        if user["email"].lower() == email.lower():
            return user
    return None


def _get_profile_by_user_id(store: dict[str, Any], user_id: str) -> Optional[dict]:
    for profile in store["student_profiles"].values():
        if profile["user_id"] == user_id:
            return profile
    return None


def _enrich_profile_with_email(store: dict[str, Any], profile: dict) -> dict:
    user = store["users"].get(profile["user_id"])
    enriched = profile.copy()
    enriched["email"] = user["email"] if user else ""
    return enriched


# Authentication Services
def register_user(store: dict[str, Any], data: RegisterRequest) -> dict:
    existing = _get_user_by_email(store, data.email)
    if existing:
        return {"error": "Email already registered"}

    user_id = str(uuid.uuid4())
    now = datetime.utcnow()

    user = {
        "id": user_id,
        "email": data.email.lower(),
        "password_hash": _hash_password(data.password),
        "role": "STUDENT",
        "email_verified": False,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = user

    # Create empty profile
    profile_id = str(uuid.uuid4())
    student_id = _generate_student_id(store)
    profile = {
        "id": profile_id,
        "user_id": user_id,
        "student_id": student_id,
        "first_name": None,
        "last_name": None,
        "date_of_birth": None,
        "gender": None,
        "phone_number": None,
        "address_line_1": None,
        "address_line_2": None,
        "city": None,
        "state_province": None,
        "postal_code": None,
        "country": None,
        "status": "DRAFT",
        "rejection_reason": None,
        "submitted_at": None,
        "reviewed_at": None,
        "reviewed_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store["student_profiles"][profile_id] = profile

    return {
        "id": user["id"],
        "email": user["email"],
        "role": user["role"],
        "email_verified": user["email_verified"],
        "created_at": user["created_at"],
    }


def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    user = _get_user_by_email(store, data.email)
    if not user:
        return {"error": "Invalid credentials"}

    if not _verify_password(data.password, user["password_hash"]):
        return {"error": "Invalid credentials"}

    access_token = _generate_access_token()
    refresh_token = _generate_refresh_token()
    now = datetime.utcnow()

    # Store access token mapping
    token_id = str(uuid.uuid4())
    store["refresh_tokens"][token_id] = {
        "id": token_id,
        "user_id": user["id"],
        "token": refresh_token,
        "access_token": access_token,
        "expires_at": now + timedelta(days=7),
        "access_expires_at": now + timedelta(minutes=30),
        "created_at": now,
    }

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": 1800,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "role": user["role"],
            "email_verified": user["email_verified"],
            "created_at": user["created_at"],
        },
    }


def logout_user(store: dict[str, Any], access_token: str) -> None:
    to_delete = []
    for token_id, token_data in store["refresh_tokens"].items():
        if token_data.get("access_token") == access_token:
            to_delete.append(token_id)
    for token_id in to_delete:
        del store["refresh_tokens"][token_id]


def validate_access_token(store: dict[str, Any], access_token: str) -> Optional[dict]:
    now = datetime.utcnow()
    for token_data in store["refresh_tokens"].values():
        if token_data.get("access_token") == access_token:
            if token_data["access_expires_at"] > now:
                user = store["users"].get(token_data["user_id"])
                return user
    return None


def refresh_access_token(store: dict[str, Any], refresh_token: str) -> dict:
    now = datetime.utcnow()
    for token_id, token_data in store["refresh_tokens"].items():
        if token_data["token"] == refresh_token:
            if token_data["expires_at"] < now:
                return {"error": "Refresh token expired"}

            user = store["users"].get(token_data["user_id"])
            if not user:
                return {"error": "User not found"}

            # Generate new tokens
            new_access_token = _generate_access_token()
            new_refresh_token = _generate_refresh_token()

            # Update token record
            token_data["access_token"] = new_access_token
            token_data["token"] = new_refresh_token
            token_data["access_expires_at"] = now + timedelta(minutes=30)
            token_data["expires_at"] = now + timedelta(days=7)

            return {
                "access_token": new_access_token,
                "refresh_token": new_refresh_token,
                "token_type": "Bearer",
                "expires_in": 1800,
                "user": {
                    "id": user["id"],
                    "email": user["email"],
                    "role": user["role"],
                    "email_verified": user["email_verified"],
                    "created_at": user["created_at"],
                },
            }

    return {"error": "Invalid refresh token"}


# Profile Services
def get_own_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    profile = _get_profile_by_user_id(store, user_id)
    if not profile:
        return None
    return _enrich_profile_with_email(store, profile)


def create_or_update_profile(
    store: dict[str, Any], user_id: str, data: StudentProfileRequest
) -> dict:
    profile = _get_profile_by_user_id(store, user_id)
    if not profile:
        return {"error": "Profile not found"}

    if profile["status"] in ["PENDING_REVIEW", "APPROVED"]:
        return {"error": "Cannot modify profile with current status"}

    now = datetime.utcnow()
    update_data = data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        profile[field] = value

    if profile["status"] == "REJECTED":
        profile["status"] = "DRAFT"
        profile["rejection_reason"] = None

    profile["updated_at"] = now

    return _enrich_profile_with_email(store, profile)


def submit_profile(store: dict[str, Any], user_id: str) -> dict:
    profile = _get_profile_by_user_id(store, user_id)
    if not profile:
        return {"error": "Profile not found"}

    if profile["status"] not in ["DRAFT", "REJECTED"]:
        return {"error": "Profile cannot be submitted with current status"}

    # Validate required fields
    required_fields = [
        "first_name",
        "last_name",
        "date_of_birth",
        "gender",
        "phone_number",
        "address_line_1",
        "city",
        "state_province",
        "postal_code",
        "country",
    ]

    missing_fields = [f for f in required_fields if not profile.get(f)]
    if missing_fields:
        return {"error": f"Missing required fields: {', '.join(missing_fields)}"}

    # Validate date of birth (13-100 years)
    dob = profile["date_of_birth"]
    if isinstance(dob, str):
        dob = date.fromisoformat(dob)
    today = date.today()
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

    if age < 13:
        return {"error": "Student must be at least 13 years old"}
    if age > 100:
        return {"error": "Invalid date of birth"}

    now = datetime.utcnow()
    profile["status"] = "PENDING_REVIEW"
    profile["submitted_at"] = now
    profile["rejection_reason"] = None
    profile["updated_at"] = now

    return _enrich_profile_with_email(store, profile)


def get_profile_status(store: dict[str, Any], user_id: str) -> Optional[dict]:
    profile = _get_profile_by_user_id(store, user_id)
    if not profile:
        return None

    return {
        "status": profile["status"],
        "rejection_reason": profile.get("rejection_reason"),
        "submitted_at": profile.get("submitted_at"),
        "reviewed_at": profile.get("reviewed_at"),
    }


# Admin Services
def list_profiles_for_review(
    store: dict[str, Any],
    status: Optional[str] = None,
    search: Optional[str] = None,
    submitted_from: Optional[date] = None,
    submitted_to: Optional[date] = None,
    sort_by: str = "submitted_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["student_profiles"].values())

    # Filter by status
    if status:
        items = [i for i in items if i["status"] == status]

    # Search by name or email
    if search:
        search_lower = search.lower()
        filtered = []
        for item in items:
            first_name = (item.get("first_name") or "").lower()
            last_name = (item.get("last_name") or "").lower()
            user = store["users"].get(item["user_id"])
            email = (user["email"] if user else "").lower()
            if (
                search_lower in first_name
                or search_lower in last_name
                or search_lower in email
            ):
                filtered.append(item)
        items = filtered

    # Filter by submitted date range
    if submitted_from:
        items = [
            i
            for i in items
            if i.get("submitted_at")
            and (
                i["submitted_at"].date() >= submitted_from
                if isinstance(i["submitted_at"], datetime)
                else date.fromisoformat(str(i["submitted_at"])[:10]) >= submitted_from
            )
        ]

    if submitted_to:
        items = [
            i
            for i in items
            if i.get("submitted_at")
            and (
                i["submitted_at"].date() <= submitted_to
                if isinstance(i["submitted_at"], datetime)
                else date.fromisoformat(str(i["submitted_at"])[:10]) <= submitted_to
            )
        ]

    # Sort
    reverse = order == "desc"

    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if sort_by in ["first_name", "last_name"] else datetime.min
        return val

    items.sort(key=get_sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Enrich with email
    enriched = [_enrich_profile_with_email(store, p) for p in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_profile_for_review(
    store: dict[str, Any], profile_id: str, admin_id: str
) -> Optional[dict]:
    profile = store["student_profiles"].get(profile_id)
    if not profile:
        return None

    # Create VIEW audit log
    _create_audit_log(store, admin_id, profile_id, "VIEW", None)

    return _enrich_profile_with_email(store, profile)


def approve_profile(store: dict[str, Any], profile_id: str, admin_id: str) -> dict:
    profile = store["student_profiles"].get(profile_id)
    if not profile:
        return {"error": "Profile not found"}

    if profile["status"] != "PENDING_REVIEW":
        return {"error": "Profile must be in PENDING_REVIEW status to approve"}

    now = datetime.utcnow()
    profile["status"] = "APPROVED"
    profile["reviewed_at"] = now
    profile["reviewed_by"] = admin_id
    profile["updated_at"] = now

    _create_audit_log(store, admin_id, profile_id, "APPROVE", None)

    return _enrich_profile_with_email(store, profile)


def reject_profile(
    store: dict[str, Any], profile_id: str, admin_id: str, rejection_reason: str
) -> dict:
    profile = store["student_profiles"].get(profile_id)
    if not profile:
        return {"error": "Profile not found"}

    if profile["status"] != "PENDING_REVIEW":
        return {"error": "Profile must be in PENDING_REVIEW status to reject"}

    now = datetime.utcnow()
    profile["status"] = "REJECTED"
    profile["rejection_reason"] = rejection_reason
    profile["reviewed_at"] = now
    profile["reviewed_by"] = admin_id
    profile["updated_at"] = now

    _create_audit_log(store, admin_id, profile_id, "REJECT", rejection_reason)

    return _enrich_profile_with_email(store, profile)


def _create_audit_log(
    store: dict[str, Any],
    admin_id: str,
    profile_id: str,
    action_type: str,
    details: Optional[str],
) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()

    admin = store["users"].get(admin_id)
    profile = store["student_profiles"].get(profile_id)

    admin_email = admin["email"] if admin else ""
    student_name = ""
    if profile:
        first = profile.get("first_name") or ""
        last = profile.get("last_name") or ""
        student_name = f"{first} {last}".strip()

    log = {
        "id": log_id,
        "admin_id": admin_id,
        "admin_email": admin_email,
        "profile_id": profile_id,
        "student_name": student_name,
        "action_type": action_type,
        "details": details,
        "created_at": now,
    }
    store["audit_logs"][log_id] = log
    return log


def list_audit_logs(
    store: dict[str, Any],
    action_type: Optional[str] = None,
    profile_id: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["audit_logs"].values())

    if action_type:
        items = [i for i in items if i["action_type"] == action_type]

    if profile_id:
        items = [i for i in items if i["profile_id"] == profile_id]

    if from_date:
        items = [
            i
            for i in items
            if i["created_at"].date() >= from_date
            if isinstance(i["created_at"], datetime)
            else True
        ]

    if to_date:
        items = [
            i
            for i in items
            if i["created_at"].date() <= to_date
            if isinstance(i["created_at"], datetime)
            else True
        ]

    # Sort by created_at descending
    items.sort(key=lambda i: i["created_at"], reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    profiles = list(store["student_profiles"].values())
    today = date.today()

    total_profiles = len(profiles)
    pending_review = sum(1 for p in profiles if p["status"] == "PENDING_REVIEW")

    approved_today = sum(
        1
        for p in profiles
        if p["status"] == "APPROVED"
        and p.get("reviewed_at")
        and (
            p["reviewed_at"].date() == today
            if isinstance(p["reviewed_at"], datetime)
            else False
        )
    )

    rejected_today = sum(
        1
        for p in profiles
        if p["status"] == "REJECTED"
        and p.get("reviewed_at")
        and (
            p["reviewed_at"].date() == today
            if isinstance(p["reviewed_at"], datetime)
            else False
        )
    )

    # Calculate average review time
    review_times = []
    for p in profiles:
        if p.get("submitted_at") and p.get("reviewed_at"):
            submitted = p["submitted_at"]
            reviewed = p["reviewed_at"]
            if isinstance(submitted, datetime) and isinstance(reviewed, datetime):
                diff = (reviewed - submitted).total_seconds() / 3600
                review_times.append(diff)

    avg_review_time = sum(review_times) / len(review_times) if review_times else None

    return {
        "total_profiles": total_profiles,
        "pending_review": pending_review,
        "approved_today": approved_today,
        "rejected_today": rejected_today,
        "avg_review_time_hours": round(avg_review_time, 2) if avg_review_time else None,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["users"]:
        return

    now = datetime.utcnow()

    # Create admin user
    admin_id = str(uuid.uuid4())
    admin = {
        "id": admin_id,
        "email": "admin@university.edu",
        "password_hash": _hash_password("Admin123!"),
        "role": "ADMIN",
        "email_verified": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store["users"][admin_id] = admin

    # Create student users with profiles
    students_data = [
        {
            "email": "john.smith@student.edu",
            "first_name": "John",
            "last_name": "Smith",
            "date_of_birth": date(2000, 5, 15),
            "gender": "MALE",
            "phone_number": "5551234567",
            "address_line_1": "123 College Ave",
            "city": "Boston",
            "state_province": "Massachusetts",
            "postal_code": "02101",
            "country": "United States",
            "status": "APPROVED",
            "submitted_at": now - timedelta(days=5),
            "reviewed_at": now - timedelta(days=3),
        },
        {
            "email": "sarah.johnson@student.edu",
            "first_name": "Sarah",
            "last_name": "Johnson",
            "date_of_birth": date(2001, 8, 22),
            "gender": "FEMALE",
            "phone_number": "5559876543",
            "address_line_1": "456 University Blvd",
            "address_line_2": "Apt 302",
            "city": "Cambridge",
            "state_province": "Massachusetts",
            "postal_code": "02138",
            "country": "United States",
            "status": "PENDING_REVIEW",
            "submitted_at": now - timedelta(days=1),
            "reviewed_at": None,
        },
        {
            "email": "michael.chen@student.edu",
            "first_name": "Michael",
            "last_name": "Chen",
            "date_of_birth": date(1999, 12, 3),
            "gender": "MALE",
            "phone_number": "5552468135",
            "address_line_1": "789 Academic Dr",
            "city": "Newton",
            "state_province": "Massachusetts",
            "postal_code": "02458",
            "country": "United States",
            "status": "REJECTED",
            "rejection_reason": "Please provide a valid phone number with country code",
            "submitted_at": now - timedelta(days=7),
            "reviewed_at": now - timedelta(days=6),
        },
        {
            "email": "emily.davis@student.edu",
            "first_name": None,
            "last_name": None,
            "date_of_birth": None,
            "gender": None,
            "phone_number": None,
            "address_line_1": None,
            "city": None,
            "state_province": None,
            "postal_code": None,
            "country": None,
            "status": "DRAFT",
            "submitted_at": None,
            "reviewed_at": None,
        },
    ]

    for idx, data in enumerate(students_data):
        user_id = str(uuid.uuid4())
        user = {
            "id": user_id,
            "email": data["email"],
            "password_hash": _hash_password("Student123!"),
            "role": "STUDENT",
            "email_verified": True,
            "created_at": now - timedelta(days=10 - idx),
            "updated_at": now - timedelta(days=10 - idx),
        }
        store["users"][user_id] = user

        profile_id = str(uuid.uuid4())
        student_id = _generate_student_id(store)
        profile = {
            "id": profile_id,
            "user_id": user_id,
            "student_id": student_id,
            "first_name": data["first_name"],
            "last_name": data["last_name"],
            "date_of_birth": data["date_of_birth"],
            "gender": data["gender"],
            "phone_number": data["phone_number"],
            "address_line_1": data["address_line_1"],
            "address_line_2": data.get("address_line_2"),
            "city": data["city"],
            "state_province": data["state_province"],
            "postal_code": data["postal_code"],
            "country": data["country"],
            "status": data["status"],
            "rejection_reason": data.get("rejection_reason"),
            "submitted_at": data["submitted_at"],
            "reviewed_at": data["reviewed_at"],
            "reviewed_by": admin_id if data["reviewed_at"] else None,
            "created_at": now - timedelta(days=10 - idx),
            "updated_at": now - timedelta(days=1),
        }
        store["student_profiles"][profile_id] = profile

        # Create audit logs for reviewed profiles
        if data["reviewed_at"] and data["status"] in ["APPROVED", "REJECTED"]:
            action = "APPROVE" if data["status"] == "APPROVED" else "REJECT"
            details = data.get("rejection_reason") if action == "REJECT" else None
            log_id = str(uuid.uuid4())
            store["audit_logs"][log_id] = {
                "id": log_id,
                "admin_id": admin_id,
                "admin_email": admin["email"],
                "profile_id": profile_id,
                "student_name": f"{data['first_name']} {data['last_name']}",
                "action_type": action,
                "details": details,
                "created_at": data["reviewed_at"],
            }