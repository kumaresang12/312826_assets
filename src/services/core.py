import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    ProviderCreate, ProviderUpdate,
    AppointmentCreate, AppointmentUpdate
)
from src.database import get_store

_PATIENTS = "patients"
_PROVIDERS = "providers"
_APPOINTMENTS = "appointments"


def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store[_PATIENTS])
    return f"PAT-{count + 1:04d}"


def _compute_end_time(start_time: str) -> str:
    hours, minutes = map(int, start_time.split(":"))
    total_minutes = hours * 60 + minutes + 30
    end_hours = total_minutes // 60
    end_minutes = total_minutes % 60
    return f"{end_hours:02d}:{end_minutes:02d}"


def _is_weekday(d: date) -> bool:
    return d.weekday() < 5


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store[_PATIENTS].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return ""


def _get_provider_name(store: dict[str, Any], provider_id: str) -> str:
    provider = store[_PROVIDERS].get(provider_id)
    if provider:
        return f"{provider['first_name']} {provider['last_name']}"
    return ""


def _enrich_appointment(store: dict[str, Any], appointment: dict) -> dict:
    enriched = appointment.copy()
    enriched["patient_name"] = _get_patient_name(store, appointment["patient_id"])
    enriched["provider_name"] = _get_provider_name(store, appointment["provider_id"])
    return enriched


# Patient functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS].get(patient_id)


def list_patients(
    store: dict[str, Any],
    search: Optional[str] = None,
    gender: Optional[str] = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PATIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("phone", "").lower()
            or search_lower in (i.get("email") or "").lower()
        ]
    
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    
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


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> str:
    if patient_id not in store[_PATIENTS]:
        return "not_found"
    
    for appt in store[_APPOINTMENTS].values():
        if appt.get("patient_id") == patient_id:
            return "has_appointments"
    
    del store[_PATIENTS][patient_id]
    return "deleted"


# Provider functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PROVIDERS][record_id] = record
    return record


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store[_PROVIDERS].get(provider_id)


def list_providers(
    store: dict[str, Any],
    specialty: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PROVIDERS].values())
    
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    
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


def update_provider(store: dict[str, Any], provider_id: str, data: ProviderUpdate) -> Optional[dict]:
    record = store[_PROVIDERS].get(provider_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def get_provider_availability(
    store: dict[str, Any],
    provider_id: str,
    start_date: date,
    end_date: date
) -> Optional[dict]:
    provider = store[_PROVIDERS].get(provider_id)
    if not provider:
        return None
    
    provider_name = f"{provider['first_name']} {provider['last_name']}"
    
    booked_slots = set()
    for appt in store[_APPOINTMENTS].values():
        if appt.get("provider_id") == provider_id and appt.get("status") != "cancelled":
            appt_date = appt.get("appointment_date")
            if isinstance(appt_date, str):
                appt_date = date.fromisoformat(appt_date)
            booked_slots.add((appt_date, appt.get("start_time")))
    
    slots = []
    current_date = start_date
    while current_date <= end_date:
        if _is_weekday(current_date):
            for hour in range(9, 17):
                for minute in [0, 30]:
                    start_time = f"{hour:02d}:{minute:02d}"
                    end_time = _compute_end_time(start_time)
                    is_available = (current_date, start_time) not in booked_slots
                    slots.append({
                        "date": current_date,
                        "start_time": start_time,
                        "end_time": end_time,
                        "is_available": is_available
                    })
        current_date = current_date + timedelta(days=1)
    
    return {
        "provider_id": provider_id,
        "provider_name": provider_name,
        "slots": slots
    }


# Appointment functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    if data.patient_id not in store[_PATIENTS]:
        return {"error": "patient_not_found"}
    
    if data.provider_id not in store[_PROVIDERS]:
        return {"error": "provider_not_found"}
    
    appt_date = data.appointment_date
    if isinstance(appt_date, str):
        appt_date = date.fromisoformat(appt_date)
    
    if not _is_weekday(appt_date):
        return {"error": "weekend"}
    
    patient_appts_count = sum(
        1 for appt in store[_APPOINTMENTS].values()
        if appt.get("patient_id") == data.patient_id
        and appt.get("appointment_date") == appt_date
        and appt.get("status") == "scheduled"
    )
    if patient_appts_count >= 3:
        return {"error": "max_appointments"}
    
    for appt in store[_APPOINTMENTS].values():
        if (appt.get("provider_id") == data.provider_id
            and appt.get("appointment_date") == appt_date
            and appt.get("start_time") == data.start_time
            and appt.get("status") != "cancelled"):
            return {"error": "double_booking"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "appointment_date": appt_date,
        "end_time": _compute_end_time(data.start_time),
        "status": "scheduled",
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPOINTMENTS][record_id] = record
    return _enrich_appointment(store, record)


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[_APPOINTMENTS].get(appointment_id)
    if not appointment:
        return None
    return _enrich_appointment(store, appointment)


def list_appointments(
    store: dict[str, Any],
    patient_id: Optional[str] = None,
    provider_id: Optional[str] = None,
    status: Optional[str] = None,
    appointment_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "appointment_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPOINTMENTS].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]
    
    if date_from:
        items = [i for i in items if i.get("appointment_date") >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("appointment_date") <= date_to]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched_items = [_enrich_appointment(store, item) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> dict:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return {"error": "not_found"}
    
    if record.get("status") == "cancelled":
        return {"error": "cancelled"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_date = update_data.get("appointment_date", record.get("appointment_date"))
    new_time = update_data.get("start_time", record.get("start_time"))
    
    if isinstance(new_date, str):
        new_date = date.fromisoformat(new_date)
    
    if "appointment_date" in update_data or "start_time" in update_data:
        if not _is_weekday(new_date):
            return {"error": "weekend"}
        
        for appt_id, appt in store[_APPOINTMENTS].items():
            if appt_id == appointment_id:
                continue
            if (appt.get("provider_id") == record.get("provider_id")
                and appt.get("appointment_date") == new_date
                and appt.get("start_time") == new_time
                and appt.get("status") != "cancelled"):
                return {"error": "double_booking"}
    
    for field, value in update_data.items():
        record[field] = value
    
    if "start_time" in update_data:
        record["end_time"] = _compute_end_time(update_data["start_time"])
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def cancel_appointment(store: dict[str, Any], appointment_id: str, cancellation_reason: str) -> dict:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return {"error": "not_found"}
    
    if record.get("status") == "cancelled":
        return {"error": "already_cancelled"}
    
    record["status"] = "cancelled"
    record["cancellation_reason"] = cancellation_reason
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_PATIENTS]:
        return
    
    today = date.today()
    while not _is_weekday(today):
        today = today + timedelta(days=1)
    
    next_weekday = today + timedelta(days=1)
    while not _is_weekday(next_weekday):
        next_weekday = next_weekday + timedelta(days=1)
    
    patient1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        phone="555-123-4567",
        email="john.smith@email.com",
        address_street="123 Main Street",
        address_city="Springfield",
        address_state="IL",
        address_zip="62701"
    ))
    
    patient2 = create_patient(store, PatientCreate(
        first_name="Sarah",
        last_name="Johnson",
        date_of_birth=date(1992, 7, 22),
        gender="female",
        phone="555-234-5678",
        email="sarah.j@email.com",
        address_street="456 Oak Avenue",
        address_city="Springfield",
        address_state="IL",
        address_zip="62702"
    ))
    
    patient3 = create_patient(store, PatientCreate(
        first_name="Michael",
        last_name="Williams",
        date_of_birth=date(1978, 11, 8),
        gender="male",
        phone="555-345-6789",
        email="m.williams@email.com",
        address_street="789 Elm Road",
        address_city="Chicago",
        address_state="IL",
        address_zip="60601"
    ))
    
    patient4 = create_patient(store, PatientCreate(
        first_name="Emily",
        last_name="Brown",
        date_of_birth=date(2010, 5, 30),
        gender="female",
        phone="555-456-7890",
        email="emily.parent@email.com",
        address_street="321 Pine Lane",
        address_city="Springfield",
        address_state="IL",
        address_zip="62703"
    ))
    
    provider1 = create_provider(store, ProviderCreate(
        first_name="Dr. Robert",
        last_name="Anderson",
        specialty="general_practice",
        phone="555-111-2222",
        email="dr.anderson@hospital.com",
        is_active=True
    ))
    
    provider2 = create_provider(store, ProviderCreate(
        first_name="Dr. Lisa",
        last_name="Chen",
        specialty="cardiology",
        phone="555-222-3333",
        email="dr.chen@hospital.com",
        is_active=True
    ))
    
    provider3 = create_provider(store, ProviderCreate(
        first_name="Dr. James",
        last_name="Martinez",
        specialty="pediatrics",
        phone="555-333-4444",
        email="dr.martinez@hospital.com",
        is_active=True
    ))
    
    provider4 = create_provider(store, ProviderCreate(
        first_name="Dr. Karen",
        last_name="Wilson",
        specialty="dermatology",
        phone="555-444-5555",
        email="dr.wilson@hospital.com",
        is_active=False
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        appointment_date=today,
        start_time="09:00",
        appointment_type="checkup",
        reason="Annual physical examination"
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=patient2["id"],
        provider_id=provider2["id"],
        appointment_date=today,
        start_time="10:30",
        appointment_type="consultation",
        reason="Heart palpitations and shortness of breath"
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=patient4["id"],
        provider_id=provider3["id"],
        appointment_date=next_weekday,
        start_time="14:00",
        appointment_type="follow_up",
        reason="Follow-up for vaccination"
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=patient3["id"],
        provider_id=provider1["id"],
        appointment_date=next_weekday,
        start_time="11:00",
        appointment_type="consultation",
        reason="Persistent back pain"
    ))