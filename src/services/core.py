import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProviderCreate, ProviderUpdate,
    PatientCreate, PatientUpdate,
    AppointmentCreate, AppointmentUpdate
)
from src.database import get_store

_PROVIDERS = "providers"
_PATIENTS = "patients"
_APPOINTMENTS = "appointments"


def _add_provider_full_name(provider: dict) -> dict:
    provider["full_name"] = f"{provider['first_name']} {provider['last_name']}"
    return provider


def _add_patient_full_name(patient: dict) -> dict:
    patient["full_name"] = f"{patient['first_name']} {patient['last_name']}"
    return patient


def _add_appointment_names(store: dict[str, Any], appointment: dict) -> dict:
    patient = store[_PATIENTS].get(appointment["patient_id"])
    provider = store[_PROVIDERS].get(appointment["provider_id"])
    appointment["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else "Unknown"
    appointment["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else "Unknown"
    return appointment


# Provider Functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> dict:
    for p in store[_PROVIDERS].values():
        if p["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    if data.license_number:
        for p in store[_PROVIDERS].values():
            if p.get("license_number") and p["license_number"] == data.license_number:
                return {"error": "License number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PROVIDERS][record_id] = record
    return _add_provider_full_name(record.copy())


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    record = store[_PROVIDERS].get(provider_id)
    if record:
        return _add_provider_full_name(record.copy())
    return None


def get_providers(
    store: dict[str, Any],
    search: str = None,
    specialization: str = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_add_provider_full_name(p.copy()) for p in store[_PROVIDERS].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("full_name", "").lower() or
            search_lower in i.get("specialization", "").lower()
        )]
    
    if specialization:
        items = [i for i in items if i.get("specialization", "").lower() == specialization.lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    sort_key = "full_name" if sort_by == "name" else sort_by
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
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
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        for p in store[_PROVIDERS].values():
            if p["id"] != provider_id and p["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    if "license_number" in update_data and update_data["license_number"]:
        for p in store[_PROVIDERS].values():
            if p["id"] != provider_id and p.get("license_number") == update_data["license_number"]:
                return {"error": "License number already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _add_provider_full_name(record.copy())


def delete_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    if provider_id not in store[_PROVIDERS]:
        return None
    
    for appt in store[_APPOINTMENTS].values():
        if appt["provider_id"] == provider_id:
            return {"error": "Cannot delete provider with existing appointments"}
    
    del store[_PROVIDERS][provider_id]
    return {"success": True}


def get_provider_availability(
    store: dict[str, Any],
    provider_id: str,
    start_date: date,
    end_date: date
) -> Optional[dict]:
    provider = store[_PROVIDERS].get(provider_id)
    if not provider:
        return None
    
    slots = []
    current_date = start_date
    
    while current_date <= end_date:
        start_hour, start_min = map(int, provider["working_hours_start"].split(":"))
        end_hour, end_min = map(int, provider["working_hours_end"].split(":"))
        duration = provider["consultation_duration_minutes"]
        
        current_time = datetime.combine(current_date, datetime.min.time().replace(hour=start_hour, minute=start_min))
        end_time = datetime.combine(current_date, datetime.min.time().replace(hour=end_hour, minute=end_min))
        
        while current_time + timedelta(minutes=duration) <= end_time:
            slot_start = current_time.strftime("%H:%M")
            slot_end = (current_time + timedelta(minutes=duration)).strftime("%H:%M")
            
            is_available = True
            for appt in store[_APPOINTMENTS].values():
                if (appt["provider_id"] == provider_id and 
                    appt["appointment_date"] == current_date and
                    appt["status"] not in ["CANCELLED", "NO_SHOW"]):
                    if not (slot_end <= appt["start_time"] or slot_start >= appt["end_time"]):
                        is_available = False
                        break
            
            slots.append({
                "date": current_date,
                "start_time": slot_start,
                "end_time": slot_end,
                "is_available": is_available
            })
            
            current_time += timedelta(minutes=duration)
        
        current_date += timedelta(days=1)
    
    return {
        "provider_id": provider_id,
        "slots": slots
    }


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    for p in store[_PATIENTS].values():
        if p["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS][record_id] = record
    return _add_patient_full_name(record.copy())


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if record:
        return _add_patient_full_name(record.copy())
    return None


def get_patients(
    store: dict[str, Any],
    search: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_add_patient_full_name(p.copy()) for p in store[_PATIENTS].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("full_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in (i.get("phone") or "").lower()
        )]
    
    sort_key = "full_name" if sort_by == "name" else sort_by
    reverse = (order == "desc")
    items.sort(key=lambda i: str(i.get(sort_key) or ""), reverse=reverse)
    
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
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        for p in store[_PATIENTS].values():
            if p["id"] != patient_id and p["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _add_patient_full_name(record.copy())


def delete_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    if patient_id not in store[_PATIENTS]:
        return None
    
    for appt in store[_APPOINTMENTS].values():
        if appt["patient_id"] == patient_id:
            return {"error": "Cannot delete patient with existing appointments"}
    
    del store[_PATIENTS][patient_id]
    return {"success": True}


# Appointment Functions
def _check_time_slot_availability(
    store: dict[str, Any],
    provider_id: str,
    appointment_date: date,
    start_time: str,
    end_time: str,
    exclude_appointment_id: str = None
) -> bool:
    for appt in store[_APPOINTMENTS].values():
        if exclude_appointment_id and appt["id"] == exclude_appointment_id:
            continue
        if (appt["provider_id"] == provider_id and 
            appt["appointment_date"] == appointment_date and
            appt["status"] not in ["CANCELLED", "NO_SHOW"]):
            if not (end_time <= appt["start_time"] or start_time >= appt["end_time"]):
                return False
    return True


def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    patient = store[_PATIENTS].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    provider = store[_PROVIDERS].get(data.provider_id)
    if not provider:
        return {"error": "Provider not found"}
    
    if provider["status"] != "ACTIVE":
        return {"error": "Cannot book appointment with inactive provider"}
    
    if data.end_time <= data.start_time:
        return {"error": "End time must be after start time"}
    
    today = date.today()
    if data.appointment_date < today:
        return {"error": "Appointment date must be today or in the future"}
    
    if not _check_time_slot_availability(store, data.provider_id, data.appointment_date, data.start_time, data.end_time):
        return {"error": "Time slot is not available"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "SCHEDULED",
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPOINTMENTS][record_id] = record
    return _add_appointment_names(store, record.copy())


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store[_APPOINTMENTS].get(appointment_id)
    if record:
        return _add_appointment_names(store, record.copy())
    return None


def get_appointments(
    store: dict[str, Any],
    provider_id: str = None,
    patient_id: str = None,
    status: str = None,
    appointment_type: str = None,
    start_date: date = None,
    end_date: date = None,
    sort_by: str = "appointment_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_add_appointment_names(store, a.copy()) for a in store[_APPOINTMENTS].values()]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]
    
    if start_date:
        items = [i for i in items if i.get("appointment_date") and i["appointment_date"] >= start_date]
    
    if end_date:
        items = [i for i in items if i.get("appointment_date") and i["appointment_date"] <= end_date]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (date, datetime)):
            return val.isoformat()
        return str(val)
    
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


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_date = update_data.get("appointment_date", record["appointment_date"])
    new_start = update_data.get("start_time", record["start_time"])
    new_end = update_data.get("end_time", record["end_time"])
    
    if new_end <= new_start:
        return {"error": "End time must be after start time"}
    
    if ("appointment_date" in update_data or "start_time" in update_data or "end_time" in update_data):
        if not _check_time_slot_availability(store, record["provider_id"], new_date, new_start, new_end, appointment_id):
            return {"error": "Time slot is not available"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _add_appointment_names(store, record.copy())


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[_APPOINTMENTS]:
        return False
    del store[_APPOINTMENTS][appointment_id]
    return True


def cancel_appointment(store: dict[str, Any], appointment_id: str, cancellation_reason: str) -> Optional[dict]:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    if record["status"] in ["CANCELLED", "COMPLETED"]:
        return {"error": f"Cannot cancel appointment with status {record['status']}"}
    
    record["status"] = "CANCELLED"
    record["cancellation_reason"] = cancellation_reason
    record["updated_at"] = datetime.utcnow()
    
    return _add_appointment_names(store, record.copy())


def reschedule_appointment(
    store: dict[str, Any],
    appointment_id: str,
    new_date: date,
    new_start_time: str,
    new_end_time: str
) -> Optional[dict]:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    if record["status"] in ["CANCELLED", "COMPLETED"]:
        return {"error": f"Cannot reschedule appointment with status {record['status']}"}
    
    if new_end_time <= new_start_time:
        return {"error": "End time must be after start time"}
    
    today = date.today()
    if new_date < today:
        return {"error": "Appointment date must be today or in the future"}
    
    if not _check_time_slot_availability(store, record["provider_id"], new_date, new_start_time, new_end_time, appointment_id):
        return {"error": "Time slot is not available"}
    
    record["appointment_date"] = new_date
    record["start_time"] = new_start_time
    record["end_time"] = new_end_time
    record["updated_at"] = datetime.utcnow()
    
    return _add_appointment_names(store, record.copy())


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], start_date: date = None, end_date: date = None) -> dict:
    today = date.today()
    appointments = list(store[_APPOINTMENTS].values())
    
    todays_appointments = [a for a in appointments if a["appointment_date"] == today]
    
    total_appointments_today = len(todays_appointments)
    completed_appointments_today = len([a for a in todays_appointments if a["status"] == "COMPLETED"])
    cancelled_appointments_today = len([a for a in todays_appointments if a["status"] == "CANCELLED"])
    no_show_today = len([a for a in todays_appointments if a["status"] == "NO_SHOW"])
    
    total_patients = len(store[_PATIENTS])
    total_providers = len(store[_PROVIDERS])
    active_providers = len([p for p in store[_PROVIDERS].values() if p["status"] == "ACTIVE"])
    
    upcoming_appointments = len([
        a for a in appointments 
        if a["appointment_date"] >= today and a["status"] in ["SCHEDULED", "CONFIRMED"]
    ])
    
    return {
        "total_appointments_today": total_appointments_today,
        "completed_appointments_today": completed_appointments_today,
        "cancelled_appointments_today": cancelled_appointments_today,
        "no_show_today": no_show_today,
        "total_patients": total_patients,
        "total_providers": total_providers,
        "active_providers": active_providers,
        "upcoming_appointments": upcoming_appointments
    }


def get_todays_appointments(store: dict[str, Any]) -> dict:
    today = date.today()
    appointments = [
        _add_appointment_names(store, a.copy()) 
        for a in store[_APPOINTMENTS].values() 
        if a["appointment_date"] == today
    ]
    appointments.sort(key=lambda x: x["start_time"])
    
    return {
        "items": appointments,
        "total": len(appointments)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_PROVIDERS]:
        return
    
    today = date.today()
    
    # Create providers
    provider1_id = str(uuid.uuid4())
    provider2_id = str(uuid.uuid4())
    provider3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_PROVIDERS][provider1_id] = {
        "id": provider1_id,
        "first_name": "Sarah",
        "last_name": "Johnson",
        "specialization": "Cardiology",
        "email": "sarah.johnson@hospital.com",
        "phone": "+1-555-0101",
        "license_number": "MD-2024-001",
        "status": "ACTIVE",
        "consultation_duration_minutes": 30,
        "working_hours_start": "09:00",
        "working_hours_end": "17:00",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PROVIDERS][provider2_id] = {
        "id": provider2_id,
        "first_name": "Michael",
        "last_name": "Chen",
        "specialization": "Orthopedics",
        "email": "michael.chen@hospital.com",
        "phone": "+1-555-0102",
        "license_number": "MD-2024-002",
        "status": "ACTIVE",
        "consultation_duration_minutes": 45,
        "working_hours_start": "08:00",
        "working_hours_end": "16:00",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PROVIDERS][provider3_id] = {
        "id": provider3_id,
        "first_name": "Emily",
        "last_name": "Williams",
        "specialization": "Pediatrics",
        "email": "emily.williams@hospital.com",
        "phone": "+1-555-0103",
        "license_number": "MD-2024-003",
        "status": "ON_LEAVE",
        "consultation_duration_minutes": 20,
        "working_hours_start": "10:00",
        "working_hours_end": "18:00",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create patients
    patient1_id = str(uuid.uuid4())
    patient2_id = str(uuid.uuid4())
    patient3_id = str(uuid.uuid4())
    patient4_id = str(uuid.uuid4())
    
    store[_PATIENTS][patient1_id] = {
        "id": patient1_id,
        "first_name": "John",
        "last_name": "Smith",
        "date_of_birth": date(1985, 3, 15),
        "email": "john.smith@email.com",
        "phone": "+1-555-1001",
        "address": "123 Main Street, New York, NY 10001",
        "emergency_contact_name": "Jane Smith",
        "emergency_contact_phone": "+1-555-1002",
        "insurance_provider": "Blue Cross",
        "insurance_policy_number": "BC-123456",
        "notes": "Allergic to penicillin",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PATIENTS][patient2_id] = {
        "id": patient2_id,
        "first_name": "Maria",
        "last_name": "Garcia",
        "date_of_birth": date(1990, 7, 22),
        "email": "maria.garcia@email.com",
        "phone": "+1-555-1003",
        "address": "456 Oak Avenue, Los Angeles, CA 90001",
        "emergency_contact_name": "Carlos Garcia",
        "emergency_contact_phone": "+1-555-1004",
        "insurance_provider": "Aetna",
        "insurance_policy_number": "AE-789012",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PATIENTS][patient3_id] = {
        "id": patient3_id,
        "first_name": "Robert",
        "last_name": "Davis",
        "date_of_birth": date(1978, 11, 8),
        "email": "robert.davis@email.com",
        "phone": "+1-555-1005",
        "address": "789 Pine Road, Chicago, IL 60601",
        "emergency_contact_name": "Susan Davis",
        "emergency_contact_phone": "+1-555-1006",
        "insurance_provider": "United Health",
        "insurance_policy_number": "UH-345678",
        "notes": "Diabetes Type 2",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PATIENTS][patient4_id] = {
        "id": patient4_id,
        "first_name": "Lisa",
        "last_name": "Anderson",
        "date_of_birth": date(1995, 5, 30),
        "email": "lisa.anderson@email.com",
        "phone": "+1-555-1007",
        "address": "321 Elm Street, Houston, TX 77001",
        "emergency_contact_name": "Tom Anderson",
        "emergency_contact_phone": "+1-555-1008",
        "insurance_provider": "Cigna",
        "insurance_policy_number": "CG-901234",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create appointments
    appointment1_id = str(uuid.uuid4())
    appointment2_id = str(uuid.uuid4())
    appointment3_id = str(uuid.uuid4())
    appointment4_id = str(uuid.uuid4())
    appointment5_id = str(uuid.uuid4())
    
    store[_APPOINTMENTS][appointment1_id] = {
        "id": appointment1_id,
        "patient_id": patient1_id,
        "provider_id": provider1_id,
        "appointment_date": today,
        "start_time": "09:00",
        "end_time": "09:30",
        "appointment_type": "CONSULTATION",
        "status": "SCHEDULED",
        "reason": "Annual heart checkup",
        "notes": "Patient requested morning appointment",
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_APPOINTMENTS][appointment2_id] = {
        "id": appointment2_id,
        "patient_id": patient2_id,
        "provider_id": provider1_id,
        "appointment_date": today,
        "start_time": "10:00",
        "end_time": "10:30",
        "appointment_type": "FOLLOW_UP",
        "status": "CONFIRMED",
        "reason": "Follow-up after ECG",
        "notes": None,
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_APPOINTMENTS][appointment3_id] = {
        "id": appointment3_id,
        "patient_id": patient3_id,
        "provider_id": provider2_id,
        "appointment_date": today + timedelta(days=1),
        "start_time": "08:00",
        "end_time": "08:45",
        "appointment_type": "CONSULTATION",
        "status": "SCHEDULED",
        "reason": "Knee pain evaluation",
        "notes": "Patient has been experiencing pain for 2 weeks",
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_APPOINTMENTS][appointment4_id] = {
        "id": appointment4_id,
        "patient_id": patient4_id,
        "provider_id": provider2_id,
        "appointment_date": today + timedelta(days=2),
        "start_time": "14:00",
        "end_time": "14:45",
        "appointment_type": "PROCEDURE",
        "status": "SCHEDULED",
        "reason": "X-ray for wrist",
        "notes": "Possible fracture",
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_APPOINTMENTS][appointment5_id] = {
        "id": appointment5_id,
        "patient_id": patient1_id,
        "provider_id": provider2_id,
        "appointment_date": today - timedelta(days=7),
        "start_time": "11:00",
        "end_time": "11:45",
        "appointment_type": "CONSULTATION",
        "status": "COMPLETED",
        "reason": "Back pain consultation",
        "notes": "Recommended physical therapy",
        "cancellation_reason": None,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=7),
    }