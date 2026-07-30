import uuid
import hashlib
import secrets
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse,
    PatientCreateRequest, PatientUpdateRequest, PatientResponse,
    DuplicateCheckRequest, DuplicateCheckResponse, PotentialDuplicate
)

USERS_COLLECTION = "users"
PATIENTS_COLLECTION = "patients"
AUDIT_LOGS_COLLECTION = "audit_logs"
SESSIONS_COLLECTION = "sessions"

_current_user_id: Optional[str] = None


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    hashed = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000)
    return f"{salt}${hashed.hex()}"


def _verify_password(password: str, password_hash: str) -> bool:
    try:
        salt, hashed = password_hash.split('$')
        expected = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000)
        return hashed == expected.hex()
    except (ValueError, AttributeError):
        return False


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


def _next_patient_id(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS_COLLECTION])
    return f"P{count + 1:06d}"


def _calculate_age(dob: date) -> int:
    today = date.today()
    age = today.year - dob.year
    if (today.month, today.day) < (dob.month, dob.day):
        age -= 1
    return age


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


def _fuzzy_match_score(name1: str, name2: str) -> int:
    n1 = name1.lower().strip()
    n2 = name2.lower().strip()
    if n1 == n2:
        return 100
    max_len = max(len(n1), len(n2))
    if max_len == 0:
        return 100
    distance = _levenshtein_distance(n1, n2)
    return max(0, int((1 - distance / max_len) * 100))


def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str,
                      action: str, changes: dict, user_id: str, ip_address: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = store[USERS_COLLECTION].get(user_id, {})
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "changes": changes,
        "user_id": user_id,
        "user_name": user.get("full_name", "Unknown"),
        "ip_address": ip_address,
        "created_at": now,
    }
    store[AUDIT_LOGS_COLLECTION][record_id] = record
    return record


def _enrich_patient(store: dict[str, Any], patient: dict) -> dict:
    dob = patient.get("date_of_birth")
    if isinstance(dob, str):
        dob = date.fromisoformat(dob)
    age = _calculate_age(dob) if dob else 0
    user = store[USERS_COLLECTION].get(patient.get("registered_by_id"), {})
    return {
        **patient,
        "age": age,
        "registered_by_name": user.get("full_name", "Unknown"),
        "date_of_birth": dob if isinstance(dob, date) else patient.get("date_of_birth")
    }


# Auth Functions
def login(store: dict[str, Any], email: str, password: str, ip_address: str) -> Optional[dict]:
    global _current_user_id
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == email and user.get("status") == "active":
            if _verify_password(password, user.get("password_hash", "")):
                token = _generate_token()
                session_id = str(uuid.uuid4())
                now = datetime.utcnow()
                store[SESSIONS_COLLECTION][session_id] = {
                    "id": session_id,
                    "user_id": user["id"],
                    "token_hash": hashlib.sha256(token.encode()).hexdigest(),
                    "expires_at": now + timedelta(seconds=1800),
                    "created_at": now,
                }
                user["last_login_at"] = now
                user["updated_at"] = now
                _current_user_id = user["id"]
                user_response = {k: v for k, v in user.items() if k != "password_hash"}
                return {
                    "access_token": token,
                    "token_type": "Bearer",
                    "expires_in": 1800,
                    "user": user_response
                }
    return None


def logout(store: dict[str, Any]) -> bool:
    global _current_user_id
    _current_user_id = None
    return True


def change_password(store: dict[str, Any], current_password: str, new_password: str) -> bool:
    global _current_user_id
    if not _current_user_id:
        return False
    user = store[USERS_COLLECTION].get(_current_user_id)
    if not user:
        return False
    if not _verify_password(current_password, user.get("password_hash", "")):
        return False
    user["password_hash"] = _hash_password(new_password)
    user["updated_at"] = datetime.utcnow()
    return True


# User Functions
def create_user(store: dict[str, Any], data: UserCreateRequest, ip_address: str) -> Optional[dict]:
    global _current_user_id
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == data.email:
            return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "full_name": data.full_name,
        "role": data.role,
        "status": "active",
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    acting_user = _current_user_id or record_id
    _create_audit_log(store, "user", record_id, "create",
                      {"new": {k: v for k, v in record.items() if k != "password_hash"}},
                      acting_user, ip_address)
    return {k: v for k, v in record.items() if k != "password_hash"}


def get_users(store: dict[str, Any], search: str = None, role: str = None,
              status: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = [
        {k: v for k, v in u.items() if k != "password_hash"}
        for u in store[USERS_COLLECTION].values()
    ]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("full_name", "").lower()
                 or search_lower in i.get("email", "").lower()]
    if role:
        items = [i for i in items if i.get("role") == role]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = order == "desc"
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


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    return {k: v for k, v in user.items() if k != "password_hash"}


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest, ip_address: str) -> Optional[dict]:
    global _current_user_id
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    old_values = {k: v for k, v in user.items() if k != "password_hash"}
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        del update_data["email"]
    for field, value in update_data.items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    new_values = {k: v for k, v in user.items() if k != "password_hash"}
    acting_user = _current_user_id or user_id
    _create_audit_log(store, "user", user_id, "update",
                      {"old": old_values, "new": new_values}, acting_user, ip_address)
    return new_values


def delete_user(store: dict[str, Any], user_id: str, ip_address: str) -> bool:
    global _current_user_id
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return False
    old_values = {k: v for k, v in user.items() if k != "password_hash"}
    user["status"] = "inactive"
    user["updated_at"] = datetime.utcnow()
    acting_user = _current_user_id or user_id
    _create_audit_log(store, "user", user_id, "delete",
                      {"old": old_values}, acting_user, ip_address)
    return True


# Patient Functions
def check_duplicates(store: dict[str, Any], data: DuplicateCheckRequest) -> dict:
    potential_duplicates = []
    for patient in store[PATIENTS_COLLECTION].values():
        if patient.get("deleted_at"):
            continue
        first_name_score = _fuzzy_match_score(data.first_name, patient.get("first_name", ""))
        last_name_score = _fuzzy_match_score(data.last_name, patient.get("last_name", ""))
        name_score = (first_name_score + last_name_score) // 2
        patient_dob = patient.get("date_of_birth")
        if isinstance(patient_dob, str):
            patient_dob = date.fromisoformat(patient_dob)
        dob_match = patient_dob == data.date_of_birth if patient_dob else False
        phone_match = patient.get("mobile_phone") == data.mobile_phone
        score = name_score
        if dob_match:
            score = min(100, score + 20)
        if phone_match:
            score = min(100, score + 30)
        if score >= 80:
            enriched = _enrich_patient(store, patient)
            potential_duplicates.append({
                "patient": enriched,
                "match_score": score
            })
    potential_duplicates.sort(key=lambda x: x["match_score"], reverse=True)
    return {
        "has_potential_duplicates": len(potential_duplicates) > 0,
        "potential_duplicates": potential_duplicates
    }


def create_patient(store: dict[str, Any], data: PatientCreateRequest, ip_address: str) -> Optional[dict]:
    global _current_user_id
    if not data.force_create:
        dup_check = DuplicateCheckRequest(
            first_name=data.first_name,
            last_name=data.last_name,
            date_of_birth=data.date_of_birth,
            mobile_phone=data.mobile_phone
        )
        duplicates = check_duplicates(store, dup_check)
        if duplicates["has_potential_duplicates"]:
            return None
    today = date.today()
    min_dob = today - timedelta(days=120 * 365)
    if data.date_of_birth > today or data.date_of_birth < min_dob:
        return {"error": "Date of birth must be between today and 120 years ago"}
    registered_by = _current_user_id
    if not registered_by:
        users = list(store[USERS_COLLECTION].values())
        if users:
            registered_by = users[0]["id"]
        else:
            return {"error": "No user available for registration"}
    record_id = str(uuid.uuid4())
    patient_id = _next_patient_id(store)
    now = datetime.utcnow()
    patient_data = data.model_dump()
    del patient_data["force_create"]
    record = {
        "id": record_id,
        "patient_id": patient_id,
        **patient_data,
        "status": "active",
        "registered_by_id": registered_by,
        "created_at": now,
        "updated_at": now,
        "deleted_at": None,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    _create_audit_log(store, "patient", record_id, "create",
                      {"new": record}, registered_by, ip_address)
    return _enrich_patient(store, record)


def get_patients(store: dict[str, Any], search: str = None, gender: str = None,
                 city: str = None, state: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = [p for p in store[PATIENTS_COLLECTION].values() if not p.get("deleted_at")]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("patient_id", "").lower() or
            search_lower in i.get("mobile_phone", "").lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    if city:
        items = [i for i in items if i.get("city", "").lower() == city.lower()]
    if state:
        items = [i for i in items if i.get("state", "").lower() == state.lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_patient(store, p) for p in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient or patient.get("deleted_at"):
        return None
    return _enrich_patient(store, patient)


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdateRequest, ip_address: str) -> Optional[dict]:
    global _current_user_id
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient or patient.get("deleted_at"):
        return None
    old_values = dict(patient)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field not in ["patient_id", "id", "created_at", "registered_by_id"]:
            patient[field] = value
    patient["updated_at"] = datetime.utcnow()
    acting_user = _current_user_id or patient.get("registered_by_id")
    _create_audit_log(store, "patient", patient_id, "update",
                      {"old": old_values, "new": dict(patient)}, acting_user, ip_address)
    return _enrich_patient(store, patient)


def delete_patient(store: dict[str, Any], patient_id: str, ip_address: str) -> bool:
    global _current_user_id
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient or patient.get("deleted_at"):
        return False
    old_values = dict(patient)
    patient["deleted_at"] = datetime.utcnow()
    patient["updated_at"] = datetime.utcnow()
    acting_user = _current_user_id or patient.get("registered_by_id")
    _create_audit_log(store, "patient", patient_id, "delete",
                      {"old": old_values}, acting_user, ip_address)
    return True


def export_patients(store: dict[str, Any], status: str = None) -> str:
    items = [p for p in store[PATIENTS_COLLECTION].values() if not p.get("deleted_at")]
    if status:
        items = [i for i in items if i.get("status") == status]
    headers = ["patient_id", "first_name", "middle_name", "last_name", "preferred_name",
               "date_of_birth", "gender", "mobile_phone", "email", "alternate_phone",
               "address_line1", "address_line2", "city", "state", "postal_code",
               "emergency_contact_name", "emergency_contact_phone", "emergency_contact_relationship",
               "status", "created_at", "updated_at"]
    lines = [",".join(headers)]
    for item in items:
        row = []
        for h in headers:
            val = item.get(h, "")
            if val is None:
                val = ""
            val = str(val).replace('"', '""')
            if "," in val or '"' in val:
                val = f'"{val}"'
            row.append(val)
        lines.append(",".join(row))
    return "\n".join(lines)


# Audit Log Functions
def get_audit_logs(store: dict[str, Any], entity_type: str = None, action: str = None,
                   user_id: str = None, entity_id: str = None, from_date: str = None,
                   to_date: str = None, sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if action:
        items = [i for i in items if i.get("action") == action]
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if from_date:
        from_dt = datetime.fromisoformat(from_date)
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_dt]
    if to_date:
        to_dt = datetime.fromisoformat(to_date) + timedelta(days=1)
        items = [i for i in items if i.get("created_at") and i["created_at"] < to_dt]
    reverse = order == "desc"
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


def export_audit_logs(store: dict[str, Any], entity_type: str = None,
                      from_date: str = None, to_date: str = None) -> str:
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if from_date:
        from_dt = datetime.fromisoformat(from_date)
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_dt]
    if to_date:
        to_dt = datetime.fromisoformat(to_date) + timedelta(days=1)
        items = [i for i in items if i.get("created_at") and i["created_at"] < to_dt]
    headers = ["id", "entity_type", "entity_id", "action", "user_id", "user_name", "ip_address", "created_at"]
    lines = [",".join(headers)]
    for item in items:
        row = []
        for h in headers:
            val = item.get(h, "")
            if val is None:
                val = ""
            val = str(val).replace('"', '""')
            if "," in val or '"' in val:
                val = f'"{val}"'
            row.append(val)
        lines.append(",".join(row))
    return "\n".join(lines)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)
    patients = [p for p in store[PATIENTS_COLLECTION].values()
                if not p.get("deleted_at") and p.get("status") == "active"]
    total_patients = len(patients)
    patients_today = 0
    patients_this_week = 0
    patients_this_month = 0
    for p in patients:
        created = p.get("created_at")
        if created:
            created_date = created.date() if isinstance(created, datetime) else created
            if created_date == today:
                patients_today += 1
            if created_date >= week_start:
                patients_this_week += 1
            if created_date >= month_start:
                patients_this_month += 1
    active_users = len([u for u in store[USERS_COLLECTION].values() if u.get("status") == "active"])
    recent = sorted(patients, key=lambda p: p.get("created_at") or "", reverse=True)[:5]
    recent_enriched = [_enrich_patient(store, p) for p in recent]
    return {
        "total_patients": total_patients,
        "patients_today": patients_today,
        "patients_this_week": patients_this_week,
        "patients_this_month": patients_this_month,
        "active_users": active_users,
        "recent_registrations": recent_enriched
    }


def seed_data() -> None:
    store = get_store()
    if store[USERS_COLLECTION]:
        return
    admin_id = str(uuid.uuid4())
    now = datetime.utcnow()
    admin = {
        "id": admin_id,
        "email": "admin@efahospital.com",
        "password_hash": _hash_password("Admin@123"),
        "full_name": "System Administrator",
        "role": "admin",
        "status": "active",
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][admin_id] = admin
    staff1_id = str(uuid.uuid4())
    staff1 = {
        "id": staff1_id,
        "email": "sarah.johnson@efahospital.com",
        "password_hash": _hash_password("Staff@123"),
        "full_name": "Sarah Johnson",
        "role": "registration_staff",
        "status": "active",
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][staff1_id] = staff1
    staff2_id = str(uuid.uuid4())
    staff2 = {
        "id": staff2_id,
        "email": "michael.chen@efahospital.com",
        "password_hash": _hash_password("Staff@123"),
        "full_name": "Michael Chen",
        "role": "registration_staff",
        "status": "active",
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][staff2_id] = staff2
    patients_data = [
        {
            "first_name": "John",
            "middle_name": "Robert",
            "last_name": "Smith",
            "preferred_name": "Johnny",
            "date_of_birth": date(1985, 3, 15),
            "gender": "Male",
            "mobile_phone": "+12025551234",
            "email": "john.smith@email.com",
            "alternate_phone": "+12025555678",
            "address_line1": "123 Main Street",
            "address_line2": "Apt 4B",
            "city": "Washington",
            "state": "DC",
            "postal_code": "20001",
            "emergency_contact_name": "Jane Smith",
            "emergency_contact_phone": "+12025559999",
            "emergency_contact_relationship": "Spouse",
        },
        {
            "first_name": "Emily",
            "middle_name": None,
            "last_name": "Davis",
            "preferred_name": None,
            "date_of_birth": date(1992, 7, 22),
            "gender": "Female",
            "mobile_phone": "+12025552345",
            "email": "emily.davis@email.com",
            "alternate_phone": None,
            "address_line1": "456 Oak Avenue",
            "address_line2": None,
            "city": "Arlington",
            "state": "VA",
            "postal_code": "22201",
            "emergency_contact_name": "Robert Davis",
            "emergency_contact_phone": "+12025558888",
            "emergency_contact_relationship": "Father",
        },
        {
            "first_name": "Maria",
            "middle_name": "Elena",
            "last_name": "Garcia",
            "preferred_name": None,
            "date_of_birth": date(1978, 11, 8),
            "gender": "Female",
            "mobile_phone": "+12025553456",
            "email": "maria.garcia@email.com",
            "alternate_phone": "+12025557777",
            "address_line1": "789 Pine Road",
            "address_line2": "Suite 100",
            "city": "Bethesda",
            "state": "MD",
            "postal_code": "20814",
            "emergency_contact_name": "Carlos Garcia",
            "emergency_contact_phone": "+12025556666",
            "emergency_contact_relationship": "Brother",
        },
        {
            "first_name": "James",
            "middle_name": "William",
            "last_name": "Wilson",
            "preferred_name": "Jim",
            "date_of_birth": date(1955, 1, 30),
            "gender": "Male",
            "mobile_phone": "+12025554567",
            "email": "james.wilson@email.com",
            "alternate_phone": None,
            "address_line1": "321 Elm Street",
            "address_line2": None,
            "city": "Washington",
            "state": "DC",
            "postal_code": "20002",
            "emergency_contact_name": "Patricia Wilson",
            "emergency_contact_phone": "+12025555555",
            "emergency_contact_relationship": "Wife",
        },
    ]
    for i, pdata in enumerate(patients_data):
        patient_id = str(uuid.uuid4())
        patient_seq = f"P{i + 1:06d}"
        created_offset = timedelta(days=i * 3)
        patient = {
            "id": patient_id,
            "patient_id": patient_seq,
            **pdata,
            "status": "active",
            "registered_by_id": staff1_id if i % 2 == 0 else staff2_id,
            "created_at": now - created_offset,
            "updated_at": now - created_offset,
            "deleted_at": None,
        }
        store[PATIENTS_COLLECTION][patient_id] = patient