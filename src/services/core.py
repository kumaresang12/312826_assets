import uuid
import hashlib
import secrets
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate,
    UserCreate, UserUpdate
)


# Password hashing (simple bcrypt-like simulation for in-memory)
def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, password_hash: str) -> bool:
    return _hash_password(password) == password_hash


def _validate_password(password: str) -> bool:
    if len(password) < 8:
        return False
    if not re.search(r"[A-Z]", password):
        return False
    if not re.search(r"[a-z]", password):
        return False
    if not re.search(r"\d", password):
        return False
    return True


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _levenshtein_distance(s1: str, s2: str) -> int:
    if len(s1) < len(s2):
        return _levenshtein_distance(s2, s1)
    if len(s2) == 0:
        return len(s1)
    
    previous_row = range(len(s2) + 1)
    for i, c1 in enumerate(s1):
        current_row = [i + 1]
        for j, c2 in enumerate(s2):
            insertions = previous_row[j + 1] + 1
            deletions = current_row[j] + 1
            substitutions = previous_row[j] + (c1 != c2)
            current_row.append(min(insertions, deletions, substitutions))
        previous_row = current_row
    
    return previous_row[-1]


def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"P{count + 1:06d}"


def _create_audit_log(
    store: dict[str, Any],
    user_id: Optional[str],
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    before_value: Optional[dict] = None,
    after_value: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user_email = None
    user_name = None
    if user_id and user_id in store["users"]:
        user = store["users"][user_id]
        user_email = user.get("email")
        user_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".strip()
    
    log = {
        "id": log_id,
        "user_id": user_id,
        "user_email": user_email,
        "user_name": user_name,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "before_value": before_value,
        "after_value": after_value,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "created_at": now,
    }
    store["audit_logs"][log_id] = log
    return log


# Auth functions
def login(
    store: dict[str, Any],
    email: str,
    password: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    user = None
    for u in store["users"].values():
        if u.get("email") == email and u.get("is_active", True):
            user = u
            break
    
    if not user:
        return None
    
    if not _verify_password(password, user.get("password_hash", "")):
        return None
    
    token = _generate_token()
    token_hash = _hash_token(token)
    session_id = str(uuid.uuid4())
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=30)
    
    session = {
        "id": session_id,
        "user_id": user["id"],
        "token_hash": token_hash,
        "expires_at": expires_at,
        "last_activity": now,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "created_at": now,
    }
    store["sessions"][session_id] = session
    
    _create_audit_log(
        store,
        user["id"],
        "LOGIN",
        "session",
        session_id,
        ip_address=ip_address,
        user_agent=user_agent
    )
    
    user_response = {k: v for k, v in user.items() if k != "password_hash"}
    
    return {
        "token": token,
        "user": user_response,
        "must_change_password": user.get("must_change_password", False)
    }


def logout(store: dict[str, Any], token: str) -> bool:
    token_hash = _hash_token(token)
    session_to_delete = None
    
    for session_id, session in store["sessions"].items():
        if session.get("token_hash") == token_hash:
            session_to_delete = session_id
            break
    
    if not session_to_delete:
        return False
    
    session = store["sessions"][session_to_delete]
    user_id = session.get("user_id")
    
    _create_audit_log(
        store,
        user_id,
        "LOGOUT",
        "session",
        session_to_delete
    )
    
    del store["sessions"][session_to_delete]
    return True


def get_session_by_token(store: dict[str, Any], token: str) -> Optional[dict]:
    token_hash = _hash_token(token)
    now = datetime.utcnow()
    
    for session in store["sessions"].values():
        if session.get("token_hash") == token_hash:
            if session.get("expires_at") and session["expires_at"] > now:
                session["last_activity"] = now
                session["expires_at"] = now + timedelta(minutes=30)
                return session
            break
    
    return None


def change_password(
    store: dict[str, Any],
    token: str,
    current_password: str,
    new_password: str
) -> Optional[str]:
    session = get_session_by_token(store, token)
    if not session:
        return None
    
    user_id = session.get("user_id")
    user = store["users"].get(user_id)
    if not user:
        return None
    
    if not _verify_password(current_password, user.get("password_hash", "")):
        return "invalid_current"
    
    if not _validate_password(new_password):
        return "invalid_new"
    
    before_value = {k: v for k, v in user.items() if k != "password_hash"}
    
    user["password_hash"] = _hash_password(new_password)
    user["must_change_password"] = False
    user["updated_at"] = datetime.utcnow()
    
    after_value = {k: v for k, v in user.items() if k != "password_hash"}
    
    _create_audit_log(
        store,
        user_id,
        "UPDATE",
        "user",
        user_id,
        before_value=before_value,
        after_value=after_value
    )
    
    return "success"


# Patient functions
def create_patient(
    store: dict[str, Any],
    data: PatientCreate,
    created_by: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    if not data.force_create:
        duplicates = check_duplicates(
            store,
            data.first_name,
            data.last_name,
            data.date_of_birth,
            data.mobile_phone
        )
        if duplicates["has_potential_duplicates"]:
            return {
                "error": "duplicates_found",
                "duplicates": duplicates["potential_duplicates"]
            }
    
    patient_id = str(uuid.uuid4())
    patient_number = _next_patient_number(store)
    now = datetime.utcnow()
    
    patient_data = data.model_dump(exclude={"force_create"})
    
    patient = {
        "id": patient_id,
        "patient_number": patient_number,
        **patient_data,
        "is_active": True,
        "created_by": created_by,
        "updated_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][patient_id] = patient
    
    after_value = {k: v for k, v in patient.items()}
    if isinstance(after_value.get("date_of_birth"), date):
        after_value["date_of_birth"] = after_value["date_of_birth"].isoformat()
    if isinstance(after_value.get("created_at"), datetime):
        after_value["created_at"] = after_value["created_at"].isoformat()
    if isinstance(after_value.get("updated_at"), datetime):
        after_value["updated_at"] = after_value["updated_at"].isoformat()
    
    _create_audit_log(
        store,
        created_by,
        "CREATE",
        "patient",
        patient_id,
        after_value=after_value,
        ip_address=ip_address,
        user_agent=user_agent
    )
    
    return patient


def get_patients(
    store: dict[str, Any],
    search: Optional[str] = None,
    gender: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["patients"].values())
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    else:
        items = [i for i in items if i.get("is_active", True)]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()
            or search_lower in str(i.get("mobile_phone", "")).lower()
        ]
    
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_patient(
    store: dict[str, Any],
    patient_id: str,
    user_id: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    patient = store["patients"].get(patient_id)
    if not patient or not patient.get("is_active", True):
        return None
    
    _create_audit_log(
        store,
        user_id,
        "VIEW",
        "patient",
        patient_id,
        ip_address=ip_address,
        user_agent=user_agent
    )
    
    return patient


def update_patient(
    store: dict[str, Any],
    patient_id: str,
    data: PatientUpdate,
    updated_by: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    patient = store["patients"].get(patient_id)
    if not patient or not patient.get("is_active", True):
        return None
    
    before_value = {k: v for k, v in patient.items()}
    if isinstance(before_value.get("date_of_birth"), date):
        before_value["date_of_birth"] = before_value["date_of_birth"].isoformat()
    if isinstance(before_value.get("created_at"), datetime):
        before_value["created_at"] = before_value["created_at"].isoformat()
    if isinstance(before_value.get("updated_at"), datetime):
        before_value["updated_at"] = before_value["updated_at"].isoformat()
    
    for field, value in data.model_dump(exclude_unset=True).items():
        patient[field] = value
    
    patient["updated_by"] = updated_by
    patient["updated_at"] = datetime.utcnow()
    
    after_value = {k: v for k, v in patient.items()}
    if isinstance(after_value.get("date_of_birth"), date):
        after_value["date_of_birth"] = after_value["date_of_birth"].isoformat()
    if isinstance(after_value.get("created_at"), datetime):
        after_value["created_at"] = after_value["created_at"].isoformat()
    if isinstance(after_value.get("updated_at"), datetime):
        after_value["updated_at"] = after_value["updated_at"].isoformat()
    
    _create_audit_log(
        store,
        updated_by,
        "UPDATE",
        "patient",
        patient_id,
        before_value=before_value,
        after_value=after_value,
        ip_address=ip_address,
        user_agent=user_agent
    )
    
    return patient


def delete_patient(
    store: dict[str, Any],
    patient_id: str,
    deleted_by: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> bool:
    patient = store["patients"].get(patient_id)
    if not patient:
        return False
    
    before_value = {k: v for k, v in patient.items()}
    if isinstance(before_value.get("date_of_birth"), date):
        before_value["date_of_birth"] = before_value["date_of_birth"].isoformat()
    if isinstance(before_value.get("created_at"), datetime):
        before_value["created_at"] = before_value["created_at"].isoformat()
    if isinstance(before_value.get("updated_at"), datetime):
        before_value["updated_at"] = before_value["updated_at"].isoformat()
    
    patient["is_active"] = False
    patient["updated_by"] = deleted_by
    patient["updated_at"] = datetime.utcnow()
    
    after_value = {k: v for k, v in patient.items()}
    if isinstance(after_value.get("date_of_birth"), date):
        after_value["date_of_birth"] = after_value["date_of_birth"].isoformat()
    if isinstance(after_value.get("created_at"), datetime):
        after_value["created_at"] = after_value["created_at"].isoformat()
    if isinstance(after_value.get("updated_at"), datetime):
        after_value["updated_at"] = after_value["updated_at"].isoformat()
    
    _create_audit_log(
        store,
        deleted_by,
        "DELETE",
        "patient",
        patient_id,
        before_value=before_value,
        after_value=after_value,
        ip_address=ip_address,
        user_agent=user_agent
    )
    
    return True


def check_duplicates(
    store: dict[str, Any],
    first_name: str,
    last_name: str,
    date_of_birth: date,
    mobile_phone: Optional[str] = None
) -> dict:
    potential_duplicates = []
    search_name = f"{first_name}{last_name}".lower()
    
    for patient in store["patients"].values():
        if not patient.get("is_active", True):
            continue
        
        patient_name = f"{patient.get('first_name', '')}{patient.get('last_name', '')}".lower()
        distance = _levenshtein_distance(search_name, patient_name)
        
        patient_dob = patient.get("date_of_birth")
        if isinstance(patient_dob, str):
            patient_dob = date.fromisoformat(patient_dob)
        
        if distance <= 3 and patient_dob == date_of_birth:
            score = 80
            
            max_len = max(len(search_name), len(patient_name))
            if max_len > 0:
                similarity = (max_len - distance) / max_len
                score = int(80 + (similarity * 10))
            
            if mobile_phone and patient.get("mobile_phone") == mobile_phone:
                score = min(100, score + 10)
            
            potential_duplicates.append({
                "patient": patient,
                "match_score": score
            })
    
    potential_duplicates.sort(key=lambda x: x["match_score"], reverse=True)
    
    return {
        "has_potential_duplicates": len(potential_duplicates) > 0,
        "potential_duplicates": potential_duplicates
    }


# User functions
def create_user(
    store: dict[str, Any],
    data: UserCreate,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    for user in store["users"].values():
        if user.get("email") == data.email:
            return {"error": "email_exists"}
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "is_active": True,
        "must_change_password": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = user
    
    after_value = {k: v for k, v in user.items() if k != "password_hash"}
    if isinstance(after_value.get("created_at"), datetime):
        after_value["created_at"] = after_value["created_at"].isoformat()
    if isinstance(after_value.get("updated_at"), datetime):
        after_value["updated_at"] = after_value["updated_at"].isoformat()
    
    _create_audit_log(
        store,
        None,
        "CREATE",
        "user",
        user_id,
        after_value=after_value,
        ip_address=ip_address,
        user_agent=user_agent
    )
    
    user_response = {k: v for k, v in user.items() if k != "password_hash"}
    return user_response


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["users"].values())
    
    items = [{k: v for k, v in u.items() if k != "password_hash"} for u in items]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return {k: v for k, v in user.items() if k != "password_hash"}


def update_user(
    store: dict[str, Any],
    user_id: str,
    data: UserUpdate,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    if data.email and data.email != user.get("email"):
        for u in store["users"].values():
            if u.get("email") == data.email and u.get("id") != user_id:
                return {"error": "email_exists"}
    
    before_value = {k: v for k, v in user.items() if k != "password_hash"}
    if isinstance(before_value.get("created_at"), datetime):
        before_value["created_at"] = before_value["created_at"].isoformat()
    if isinstance(before_value.get("updated_at"), datetime):
        before_value["updated_at"] = before_value["updated_at"].isoformat()
    
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    
    after_value = {k: v for k, v in user.items() if k != "password_hash"}
    if isinstance(after_value.get("created_at"), datetime):
        after_value["created_at"] = after_value["created_at"].isoformat()
    if isinstance(after_value.get("updated_at"), datetime):
        after_value["updated_at"] = after_value["updated_at"].isoformat()
    
    _create_audit_log(
        store,
        user_id,
        "UPDATE",
        "user",
        user_id,
        before_value=before_value,
        after_value=after_value,
        ip_address=ip_address,
        user_agent=user_agent
    )
    
    return {k: v for k, v in user.items() if k != "password_hash"}


# Audit Log functions
def get_audit_logs(
    store: dict[str, Any],
    user_id: Optional[str] = None,
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["audit_logs"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if date_from:
        items = [
            i for i in items
            if i.get("created_at") and i["created_at"].date() >= date_from
        ]
    
    if date_to:
        items = [
            i for i in items
            if i.get("created_at") and i["created_at"].date() <= date_to
        ]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def export_audit_logs(
    store: dict[str, Any],
    date_from: date,
    date_to: date
) -> str:
    items = list(store["audit_logs"].values())
    
    items = [
        i for i in items
        if i.get("created_at")
        and i["created_at"].date() >= date_from
        and i["created_at"].date() <= date_to
    ]
    
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    headers = [
        "id", "user_id", "user_email", "user_name", "action",
        "entity_type", "entity_id", "ip_address", "user_agent", "created_at"
    ]
    
    lines = [",".join(headers)]
    
    for item in items:
        row = []
        for h in headers:
            val = item.get(h, "")
            if val is None:
                val = ""
            elif isinstance(val, datetime):
                val = val.isoformat()
            else:
                val = str(val).replace('"', '""')
                if "," in val or '"' in val or "\n" in val:
                    val = f'"{val}"'
            row.append(val)
        lines.append(",".join(row))
    
    return "\n".join(lines)


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store["patients"].values())
    users = list(store["users"].values())
    
    active_patients = [p for p in patients if p.get("is_active", True)]
    total_patients = len(active_patients)
    
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)
    
    patients_today = 0
    patients_this_week = 0
    patients_this_month = 0
    
    for p in active_patients:
        created_at = p.get("created_at")
        if isinstance(created_at, datetime):
            created_date = created_at.date()
            if created_date == today:
                patients_today += 1
            if created_date >= week_start:
                patients_this_week += 1
            if created_date >= month_start:
                patients_this_month += 1
    
    active_users = len([u for u in users if u.get("is_active", True)])
    
    recent = sorted(
        active_patients,
        key=lambda x: x.get("created_at", datetime.min),
        reverse=True
    )[:5]
    
    return {
        "total_patients": total_patients,
        "patients_registered_today": patients_today,
        "patients_registered_this_week": patients_this_week,
        "patients_registered_this_month": patients_this_month,
        "total_active_users": active_users,
        "recent_registrations": recent
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    admin_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "admin@efahospital.com",
        "password_hash": _hash_password("Admin123!"),
        "first_name": "System",
        "last_name": "Administrator",
        "role": "admin",
        "is_active": True,
        "must_change_password": False,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    staff1_id = str(uuid.uuid4())
    store["users"][staff1_id] = {
        "id": staff1_id,
        "email": "mary.johnson@efahospital.com",
        "password_hash": _hash_password("Staff123!"),
        "first_name": "Mary",
        "last_name": "Johnson",
        "role": "registration_staff",
        "is_active": True,
        "must_change_password": True,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    
    staff2_id = str(uuid.uuid4())
    store["users"][staff2_id] = {
        "id": staff2_id,
        "email": "james.wilson@efahospital.com",
        "password_hash": _hash_password("Staff123!"),
        "first_name": "James",
        "last_name": "Wilson",
        "role": "registration_staff",
        "is_active": True,
        "must_change_password": True,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    
    patients_data = [
        {
            "first_name": "John",
            "last_name": "Smith",
            "middle_name": "Michael",
            "date_of_birth": date(1985, 3, 15),
            "gender": "male",
            "mobile_phone": "+12025551234",
            "email": "john.smith@email.com",
            "address_line_1": "123 Oak Street",
            "city": "Springfield",
            "state_province": "Illinois",
            "postal_code": "62701",
            "emergency_contact_name": "Sarah Smith",
            "emergency_contact_phone": "+12025555678",
            "emergency_contact_relationship": "Spouse",
            "created_days_ago": 10,
        },
        {
            "first_name": "Emily",
            "last_name": "Davis",
            "preferred_name": "Emmy",
            "date_of_birth": date(1992, 7, 22),
            "gender": "female",
            "mobile_phone": "+12025552345",
            "email": "emily.davis@email.com",
            "address_line_1": "456 Maple Avenue",
            "address_line_2": "Apt 3B",
            "city": "Springfield",
            "state_province": "Illinois",
            "postal_code": "62702",
            "emergency_contact_name": "Robert Davis",
            "emergency_contact_phone": "+12025556789",
            "emergency_contact_relationship": "Father",
            "created_days_ago": 5,
        },
        {
            "first_name": "Michael",
            "last_name": "Brown",
            "date_of_birth": date(1978, 11, 8),
            "gender": "male",
            "mobile_phone": "+12025553456",
            "address_line_1": "789 Pine Road",
            "city": "Chicago",
            "state_province": "Illinois",
            "postal_code": "60601",
            "created_days_ago": 3,
        },
        {
            "first_name": "Sarah",
            "last_name": "Williams",
            "middle_name": "Anne",
            "date_of_birth": date(1990, 5, 30),
            "gender": "female",
            "mobile_phone": "+12025554567",
            "email": "sarah.williams@email.com",
            "alternate_phone": "+12025559876",
            "address_line_1": "321 Elm Street",
            "city": "Springfield",
            "state_province": "Illinois",
            "postal_code": "62703",
            "emergency_contact_name": "David Williams",
            "emergency_contact_phone": "+12025558765",
            "emergency_contact_relationship": "Brother",
            "created_days_ago": 1,
        },
        {
            "first_name": "Robert",
            "last_name": "Taylor",
            "date_of_birth": date(1965, 9, 12),
            "gender": "male",
            "mobile_phone": "+12025555678",
            "email": "robert.taylor@email.com",
            "address_line_1": "654 Birch Lane",
            "city": "Chicago",
            "state_province": "Illinois",
            "postal_code": "60602",
            "emergency_contact_name": "Linda Taylor",
            "emergency_contact_phone": "+12025557654",
            "emergency_contact_relationship": "Wife",
            "created_days_ago": 0,
        },
    ]
    
    for idx, p_data in enumerate(patients_data):
        patient_id = str(uuid.uuid4())
        patient_number = f"P{idx + 1:06d}"
        created_at = now - timedelta(days=p_data.pop("created_days_ago"))
        
        patient = {
            "id": patient_id,
            "patient_number": patient_number,
            **p_data,
            "is_active": True,
            "created_by": staff1_id,
            "updated_by": None,
            "created_at": created_at,
            "updated_at": created_at,
        }
        
        for field in [
            "middle_name", "preferred_name", "email", "alternate_phone",
            "address_line_2", "emergency_contact_name", "emergency_contact_phone",
            "emergency_contact_relationship"
        ]:
            if field not in patient:
                patient[field] = None
        
        store["patients"][patient_id] = patient