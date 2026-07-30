import uuid
import hashlib
import secrets
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import PatientCreate, PatientUpdate, UserCreate, UserUpdate
from src.database import get_store


USERS_COLLECTION = "users"
PATIENTS_COLLECTION = "patients"
AUDIT_LOGS_COLLECTION = "audit_logs"
SESSIONS_COLLECTION = "sessions"

_current_user_id: Optional[str] = None


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    hash_obj = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000)
    return f"{salt}${hash_obj.hex()}"


def _verify_password(password: str, password_hash: str) -> bool:
    try:
        salt, stored_hash = password_hash.split('$')
        hash_obj = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000)
        return hash_obj.hex() == stored_hash
    except Exception:
        return False


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


def _next_patient_id(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS_COLLECTION])
    return f"P{count + 1:06d}"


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


def create_audit_log(
    store: dict[str, Any],
    user_id: Optional[str],
    action_type: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    before_value: Optional[dict] = None,
    after_value: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    username = None
    if user_id and user_id in store[USERS_COLLECTION]:
        username = store[USERS_COLLECTION][user_id].get("username")
    record = {
        "id": record_id,
        "user_id": user_id,
        "username": username,
        "action_type": action_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "before_value": before_value,
        "after_value": after_value,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "created_at": now,
    }
    store[AUDIT_LOGS_COLLECTION][record_id] = record
    return record


def login(store: dict[str, Any], username: str, password: str, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> Optional[dict]:
    global _current_user_id
    user = None
    for u in store[USERS_COLLECTION].values():
        if u.get("username") == username and u.get("is_active", True):
            user = u
            break
    if not user:
        return None
    if not _verify_password(password, user.get("password_hash", "")):
        return None
    user["last_login_at"] = datetime.utcnow()
    _current_user_id = user["id"]
    token = _generate_token()
    session_id = str(uuid.uuid4())
    store[SESSIONS_COLLECTION][session_id] = {
        "id": session_id,
        "user_id": user["id"],
        "token": token,
        "created_at": datetime.utcnow()
    }
    create_audit_log(store, user["id"], "LOGIN", "session", session_id, ip_address=ip_address, user_agent=user_agent)
    user_response = {k: v for k, v in user.items() if k != "password_hash"}
    return {
        "access_token": token,
        "token_type": "Bearer",
        "expires_in": 1800,
        "user": user_response,
        "requires_password_change": user.get("requires_password_change", False)
    }


def logout(store: dict[str, Any], ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> None:
    global _current_user_id
    if _current_user_id:
        create_audit_log(store, _current_user_id, "LOGOUT", "session", ip_address=ip_address, user_agent=user_agent)
    _current_user_id = None


def change_password(store: dict[str, Any], current_password: str, new_password: str, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> bool:
    global _current_user_id
    if not _current_user_id:
        return False
    user = store[USERS_COLLECTION].get(_current_user_id)
    if not user:
        return False
    if not _verify_password(current_password, user.get("password_hash", "")):
        return False
    before_value = {"requires_password_change": user.get("requires_password_change")}
    user["password_hash"] = _hash_password(new_password)
    user["requires_password_change"] = False
    user["updated_at"] = datetime.utcnow()
    after_value = {"requires_password_change": False}
    create_audit_log(store, _current_user_id, "UPDATE", "user", _current_user_id, before_value, after_value, ip_address, user_agent)
    return True


def create_patient(store: dict[str, Any], data: PatientCreate, registered_by_id: Optional[str] = None, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> dict:
    global _current_user_id
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_id = _next_patient_id(store)
    user_id = registered_by_id or _current_user_id
    username = None
    if user_id and user_id in store[USERS_COLLECTION]:
        username = store[USERS_COLLECTION][user_id].get("username")
    record = {
        "id": record_id,
        "patient_id": patient_id,
        **data.model_dump(),
        "is_active": True,
        "registered_by_id": user_id,
        "registered_by_username": username,
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    create_audit_log(store, user_id, "CREATE", "patient", record_id, after_value=record, ip_address=ip_address, user_agent=user_agent)
    return record


def get_patients(
    store: dict[str, Any],
    search: Optional[str] = None,
    gender: Optional[str] = None,
    city: Optional[str] = None,
    state_province: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("mobile_phone", "")).lower()
        ]
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    if city:
        items = [i for i in items if i.get("city", "").lower() == city.lower()]
    if state_province:
        items = [i for i in items if i.get("state_province", "").lower() == state_province.lower()]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_patient(store: dict[str, Any], patient_id: str, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> Optional[dict]:
    global _current_user_id
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if patient:
        create_audit_log(store, _current_user_id, "VIEW", "patient", patient_id, ip_address=ip_address, user_agent=user_agent)
    return patient


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> Optional[dict]:
    global _current_user_id
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return None
    before_value = dict(patient)
    for field, value in data.model_dump(exclude_unset=True).items():
        patient[field] = value
    patient["updated_at"] = datetime.utcnow()
    after_value = dict(patient)
    create_audit_log(store, _current_user_id, "UPDATE", "patient", patient_id, before_value, after_value, ip_address, user_agent)
    return patient


def delete_patient(store: dict[str, Any], patient_id: str, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> bool:
    global _current_user_id
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return False
    before_value = {"is_active": patient.get("is_active")}
    patient["is_active"] = False
    patient["updated_at"] = datetime.utcnow()
    after_value = {"is_active": False}
    create_audit_log(store, _current_user_id, "DELETE", "patient", patient_id, before_value, after_value, ip_address, user_agent)
    return True


def check_patient_duplicates(store: dict[str, Any], first_name: str, last_name: str, date_of_birth: date) -> dict:
    duplicates = []
    input_name = f"{first_name} {last_name}".lower()
    for patient in store[PATIENTS_COLLECTION].values():
        patient_dob = patient.get("date_of_birth")
        if isinstance(patient_dob, str):
            patient_dob = date.fromisoformat(patient_dob)
        if patient_dob != date_of_birth:
            continue
        patient_name = f"{patient.get('first_name', '')} {patient.get('last_name', '')}".lower()
        distance = _levenshtein_distance(input_name, patient_name)
        if distance <= 3:
            max_len = max(len(input_name), len(patient_name))
            similarity = 1 - (distance / max_len) if max_len > 0 else 1.0
            duplicates.append({
                "id": patient["id"],
                "patient_id": patient["patient_id"],
                "first_name": patient["first_name"],
                "last_name": patient["last_name"],
                "date_of_birth": patient_dob,
                "similarity_score": round(similarity, 2)
            })
    duplicates.sort(key=lambda x: x["similarity_score"], reverse=True)
    return {
        "has_potential_duplicates": len(duplicates) > 0,
        "potential_duplicates": duplicates
    }


def create_user(store: dict[str, Any], data: UserCreate, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> Optional[dict]:
    global _current_user_id
    for u in store[USERS_COLLECTION].values():
        if u.get("username") == data.username or u.get("email") == data.email:
            return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "username": data.username,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "role": data.role,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "is_active": True,
        "requires_password_change": True,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    response = {k: v for k, v in record.items() if k != "password_hash"}
    create_audit_log(store, _current_user_id, "CREATE", "user", record_id, after_value=response, ip_address=ip_address, user_agent=user_agent)
    return response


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
    items = list(store[USERS_COLLECTION].values())
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("username", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    if role:
        items = [i for i in items if i.get("role") == role]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    clean_items = [{k: v for k, v in i.items() if k != "password_hash"} for i in paginated]
    return {
        "items": clean_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if user:
        return {k: v for k, v in user.items() if k != "password_hash"}
    return None


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate, ip_address: Optional[str] = None, user_agent: Optional[str] = None):
    global _current_user_id
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        for u in store[USERS_COLLECTION].values():
            if u["id"] != user_id and u.get("email") == update_data["email"]:
                return False
    before_value = {k: v for k, v in user.items() if k != "password_hash"}
    for field, value in update_data.items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    after_value = {k: v for k, v in user.items() if k != "password_hash"}
    create_audit_log(store, _current_user_id, "UPDATE", "user", user_id, before_value, after_value, ip_address, user_agent)
    return after_value


def delete_user(store: dict[str, Any], user_id: str, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> bool:
    global _current_user_id
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return False
    before_value = {"is_active": user.get("is_active")}
    user["is_active"] = False
    user["updated_at"] = datetime.utcnow()
    after_value = {"is_active": False}
    for patient in store[PATIENTS_COLLECTION].values():
        if patient.get("registered_by_id") == user_id:
            patient["registered_by_id"] = None
            patient["registered_by_username"] = None
    create_audit_log(store, _current_user_id, "DELETE", "user", user_id, before_value, after_value, ip_address, user_agent)
    return True


def reset_user_password(store: dict[str, Any], user_id: str, new_password: str, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> bool:
    global _current_user_id
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return False
    before_value = {"requires_password_change": user.get("requires_password_change")}
    user["password_hash"] = _hash_password(new_password)
    user["requires_password_change"] = True
    user["updated_at"] = datetime.utcnow()
    after_value = {"requires_password_change": True}
    create_audit_log(store, _current_user_id, "UPDATE", "user", user_id, before_value, after_value, ip_address, user_agent)
    return True


def get_audit_logs(
    store: dict[str, Any],
    user_id: Optional[str] = None,
    action_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if start_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= start_date]
    if end_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= end_date]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_audit_log(store: dict[str, Any], audit_log_id: str) -> Optional[dict]:
    return store[AUDIT_LOGS_COLLECTION].get(audit_log_id)


def export_audit_logs(
    store: dict[str, Any],
    user_id: Optional[str] = None,
    action_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> str:
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if start_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= start_date]
    if end_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= end_date]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    lines = ["timestamp,username,action_type,entity_type,entity_id,ip_address"]
    for item in items:
        timestamp = item.get("created_at", "").isoformat() if item.get("created_at") else ""
        username = item.get("username") or ""
        action = item.get("action_type") or ""
        entity = item.get("entity_type") or ""
        entity_id = item.get("entity_id") or ""
        ip = item.get("ip_address") or ""
        lines.append(f"{timestamp},{username},{action},{entity},{entity_id},{ip}")
    return "\n".join(lines)


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[PATIENTS_COLLECTION].values())
    users = list(store[USERS_COLLECTION].values())
    today = date.today()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)
    total_patients = len(patients)
    patients_today = sum(1 for p in patients if p.get("created_at") and p["created_at"].date() == today)
    patients_this_week = sum(1 for p in patients if p.get("created_at") and p["created_at"].date() >= week_ago)
    patients_this_month = sum(1 for p in patients if p.get("created_at") and p["created_at"].date() >= month_ago)
    total_users = len(users)
    active_users = sum(1 for u in users if u.get("is_active", True))
    return {
        "total_patients": total_patients,
        "patients_today": patients_today,
        "patients_this_week": patients_this_week,
        "patients_this_month": patients_this_month,
        "total_users": total_users,
        "active_users": active_users
    }


def seed_data() -> None:
    store = get_store()
    if store[USERS_COLLECTION]:
        return
    admin_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store[USERS_COLLECTION][admin_id] = {
        "id": admin_id,
        "username": "admin",
        "email": "admin@efahospital.com",
        "password_hash": _hash_password("admin123"),
        "role": "admin",
        "first_name": "System",
        "last_name": "Administrator",
        "is_active": True,
        "requires_password_change": False,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    staff1_id = str(uuid.uuid4())
    store[USERS_COLLECTION][staff1_id] = {
        "id": staff1_id,
        "username": "jsmith",
        "email": "jsmith@efahospital.com",
        "password_hash": _hash_password("password123"),
        "role": "registration_staff",
        "first_name": "John",
        "last_name": "Smith",
        "is_active": True,
        "requires_password_change": True,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    staff2_id = str(uuid.uuid4())
    store[USERS_COLLECTION][staff2_id] = {
        "id": staff2_id,
        "username": "mjohnson",
        "email": "mjohnson@efahospital.com",
        "password_hash": _hash_password("password123"),
        "role": "registration_staff",
        "first_name": "Mary",
        "last_name": "Johnson",
        "is_active": True,
        "requires_password_change": True,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    patient1_id = str(uuid.uuid4())
    store[PATIENTS_COLLECTION][patient1_id] = {
        "id": patient1_id,
        "patient_id": "P000001",
        "first_name": "James",
        "last_name": "Wilson",
        "middle_name": "Robert",
        "preferred_name": "Jim",
        "date_of_birth": date(1985, 3, 15),
        "gender": "male",
        "mobile_phone": "+12025551234",
        "email": "jwilson@email.com",
        "alternate_phone": None,
        "address_line_1": "123 Oak Street",
        "address_line_2": "Apt 4B",
        "city": "Springfield",
        "state_province": "Illinois",
        "postal_code": "62701",
        "emergency_contact_name": "Sarah Wilson",
        "emergency_contact_phone": "+12025555678",
        "emergency_contact_relationship": "Spouse",
        "is_active": True,
        "registered_by_id": staff1_id,
        "registered_by_username": "jsmith",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    patient2_id = str(uuid.uuid4())
    store[PATIENTS_COLLECTION][patient2_id] = {
        "id": patient2_id,
        "patient_id": "P000002",
        "first_name": "Emily",
        "last_name": "Brown",
        "middle_name": None,
        "preferred_name": "Em",
        "date_of_birth": date(1990, 7, 22),
        "gender": "female",
        "mobile_phone": "+12025552345",
        "email": "ebrown@email.com",
        "alternate_phone": "+12025559876",
        "address_line_1": "456 Maple Avenue",
        "address_line_2": None,
        "city": "Chicago",
        "state_province": "Illinois",
        "postal_code": "60601",
        "emergency_contact_name": "Michael Brown",
        "emergency_contact_phone": "+12025554321",
        "emergency_contact_relationship": "Brother",
        "is_active": True,
        "registered_by_id": staff2_id,
        "registered_by_username": "mjohnson",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    patient3_id = str(uuid.uuid4())
    store[PATIENTS_COLLECTION][patient3_id] = {
        "id": patient3_id,
        "patient_id": "P000003",
        "first_name": "Robert",
        "last_name": "Davis",
        "middle_name": "Allen",
        "preferred_name": None,
        "date_of_birth": date(1978, 11, 8),
        "gender": "male",
        "mobile_phone": "+12025553456",
        "email": None,
        "alternate_phone": None,
        "address_line_1": "789 Pine Road",
        "address_line_2": "Suite 100",
        "city": "Peoria",
        "state_province": "Illinois",
        "postal_code": "61602",
        "emergency_contact_name": "Linda Davis",
        "emergency_contact_phone": "+12025558765",
        "emergency_contact_relationship": "Wife",
        "is_active": True,
        "registered_by_id": staff1_id,
        "registered_by_username": "jsmith",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    patient4_id = str(uuid.uuid4())
    store[PATIENTS_COLLECTION][patient4_id] = {
        "id": patient4_id,
        "patient_id": "P000004",
        "first_name": "Jennifer",
        "last_name": "Martinez",
        "middle_name": "Lynn",
        "preferred_name": "Jenny",
        "date_of_birth": date(1995, 5, 30),
        "gender": "female",
        "mobile_phone": "+12025554567",
        "email": "jmartinez@email.com",
        "alternate_phone": None,
        "address_line_1": "321 Elm Court",
        "address_line_2": None,
        "city": "Springfield",
        "state_province": "Illinois",
        "postal_code": "62702",
        "emergency_contact_name": "Carlos Martinez",
        "emergency_contact_phone": "+12025556543",
        "emergency_contact_relationship": "Father",
        "is_active": True,
        "registered_by_id": staff2_id,
        "registered_by_username": "mjohnson",
        "created_at": now,
        "updated_at": now,
    }