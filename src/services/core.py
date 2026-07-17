import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    PatientRequest, PatientUpdate,
    DoctorRequest, DoctorUpdate,
    AppointmentRequest, AppointmentUpdate
)

PATIENTS_COLLECTION = "patients"
DOCTORS_COLLECTION = "doctors"
APPOINTMENTS_COLLECTION = "appointments"

# Patient CRUD operations
def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    # Check email uniqueness
    for patient in store[PATIENTS_COLLECTION].values():
        if patient["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patients(
    store: dict[str, Any], 
    search: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1, 
    page_size: int = 20
) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in str(i.get('email', '')).lower())
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get('created_at') or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "patients": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientRequest) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    # Check email uniqueness if email is being changed
    if data.email and data.email.lower() != record["email"].lower():
        for pid, patient in store[PATIENTS_COLLECTION].items():
            if pid != patient_id and patient["email"].lower() == data.email.lower():
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    for field, value in data.model_dump().items():
        if field != "created_at":  # Don't allow created_at to be changed
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return False
    # Soft delete by setting status to inactive
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True

# Doctor CRUD operations
def create_doctor(store: dict[str, Any], data: DoctorRequest) -> dict:
    # Check email uniqueness
    for doctor in store[DOCTORS_COLLECTION].values():
        if doctor["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check license number uniqueness
    for doctor in store[DOCTORS_COLLECTION].values():
        if doctor["license_number"] == data.license_number:
            raise HTTPException(status_code=422, detail="License number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[DOCTORS_COLLECTION][record_id] = record
    return record

def get_doctors(
    store: dict[str, Any],
    search: Optional[str] = None,
    specialization: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DOCTORS_COLLECTION].values())
    
    # Search by name or specialization
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in str(i.get('specialization', '')).lower())
        ]
    
    # Filter by specialization
    if specialization:
        items = [i for i in items if i.get('specialization') == specialization]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get('created_at') or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "doctors": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[DOCTORS_COLLECTION].get(doctor_id)

def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorRequest) -> Optional[dict]:
    record = store[DOCTORS_COLLECTION].get(doctor_id)
    if not record:
        return None
    
    # Check email uniqueness if email is being changed
    if data.email and data.email.lower() != record["email"].lower():
        for did, doctor in store[DOCTORS_COLLECTION].items():
            if did != doctor_id and doctor["email"].lower() == data.email.lower():
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check license number uniqueness if license number is being changed
    if data.license_number and data.license_number != record["license_number"]:
        for did, doctor in store[DOCTORS_COLLECTION].items():
            if did != doctor_id and doctor["license_number"] == data.license_number:
                raise HTTPException(status_code=422, detail="License number already exists")
    
    # Update fields
    for field, value in data.model_dump().items():
        if field != "created_at":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_doctor(store: dict[str, Any], doctor_id: str) -> bool:
    record = store[DOCTORS_COLLECTION].get(doctor_id)
    if not record:
        return False
    # Soft delete by setting status to inactive
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True

# Appointment CRUD operations
def create_appointment(store: dict[str, Any], data: AppointmentRequest) -> dict:
    # Validate patient exists
    patient = store[PATIENTS_COLLECTION].get(data.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate doctor exists
    doctor = store[DOCTORS_COLLECTION].get(data.doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Check for scheduling conflicts
    appointment_end = data.appointment_datetime + timedelta(minutes=data.duration_minutes)
    for appointment in store[APPOINTMENTS_COLLECTION].values():
        if (appointment["doctor_id"] == data.doctor_id and 
            appointment["status"] == "scheduled"):
            existing_start = appointment["appointment_datetime"]
            existing_end = existing_start + timedelta(minutes=appointment["duration_minutes"])
            
            # Check for overlap
            if not (appointment_end <= existing_start or data.appointment_datetime >= existing_end):
                raise HTTPException(status_code=422, detail="Doctor has a scheduling conflict")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "doctor_name": f"{doctor['first_name']} {doctor['last_name']}",
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointments(
    store: dict[str, Any],
    doctor_id: Optional[str] = None,
    patient_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())
    
    # Filter by doctor_id
    if doctor_id:
        items = [i for i in items if i.get('doctor_id') == doctor_id]
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get('patient_id') == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]
    
    # Filter by date range
    if date_from:
        from_date = datetime.fromisoformat(date_from.replace('Z', '+00:00')).replace(tzinfo=None)
        items = [i for i in items if i.get('appointment_datetime') >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to.replace('Z', '+00:00')).replace(tzinfo=None)
        items = [i for i in items if i.get('appointment_datetime') <= to_date]
    
    # Sort by appointment_datetime desc
    items.sort(key=lambda i: i.get('appointment_datetime') or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "appointments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not appointment:
        return None
    
    # Ensure patient_name and doctor_name are included
    patient = store[PATIENTS_COLLECTION].get(appointment["patient_id"])
    doctor = store[DOCTORS_COLLECTION].get(appointment["doctor_id"])
    
    if patient:
        appointment["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    if doctor:
        appointment["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return appointment

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentRequest) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    # Validate patient exists if patient_id is being changed
    if data.patient_id != record["patient_id"]:
        patient = store[PATIENTS_COLLECTION].get(data.patient_id)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate doctor exists if doctor_id is being changed
    if data.doctor_id != record["doctor_id"]:
        doctor = store[DOCTORS_COLLECTION].get(data.doctor_id)
        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Check for scheduling conflicts on datetime changes
    if (data.appointment_datetime != record["appointment_datetime"] or
        data.duration_minutes != record["duration_minutes"] or
        data.doctor_id != record["doctor_id"]):
        
        appointment_end = data.appointment_datetime + timedelta(minutes=data.duration_minutes)
        for aid, appointment in store[APPOINTMENTS_COLLECTION].items():
            if (aid != appointment_id and 
                appointment["doctor_id"] == data.doctor_id and 
                appointment["status"] == "scheduled"):
                existing_start = appointment["appointment_datetime"]
                existing_end = existing_start + timedelta(minutes=appointment["duration_minutes"])
                
                # Check for overlap
                if not (appointment_end <= existing_start or data.appointment_datetime >= existing_end):
                    raise HTTPException(status_code=422, detail="Doctor has a scheduling conflict")
    
    # Update fields
    for field, value in data.model_dump().items():
        if field != "created_at":
            record[field] = value
    
    # Update computed names
    patient = store[PATIENTS_COLLECTION].get(data.patient_id)
    doctor = store[DOCTORS_COLLECTION].get(data.doctor_id)
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    if doctor:
        record["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[APPOINTMENTS_COLLECTION]:
        return False
    del store[APPOINTMENTS_COLLECTION][appointment_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed patients
    if not store[PATIENTS_COLLECTION]:
        patients_data = [
            {
                "first_name": "John",
                "last_name": "Smith", 
                "email": "john.smith@email.com",
                "phone": "+1-555-0101",
                "date_of_birth": date(1985, 3, 15),
                "address": "123 Main Street, Boston, MA 02101",
                "emergency_contact_name": "Jane Smith",
                "emergency_contact_phone": "+1-555-0102",
                "insurance_number": "INS-12345",
                "status": "active"
            },
            {
                "first_name": "Sarah",
                "last_name": "Johnson",
                "email": "sarah.johnson@email.com", 
                "phone": "+1-555-0201",
                "date_of_birth": date(1992, 7, 22),
                "address": "456 Oak Avenue, Cambridge, MA 02139",
                "emergency_contact_name": "Mike Johnson",
                "emergency_contact_phone": "+1-555-0202", 
                "insurance_number": "INS-67890",
                "status": "active"
            },
            {
                "first_name": "Robert",
                "last_name": "Davis",
                "email": "robert.davis@email.com",
                "phone": "+1-555-0301",
                "date_of_birth": date(1978, 11, 8),
                "address": "789 Pine Road, Somerville, MA 02144",
                "status": "active"
            }
        ]
        
        for patient_data in patients_data:
            patient_req = PatientRequest(**patient_data)
            create_patient(store, patient_req)
    
    # Seed doctors
    if not store[DOCTORS_COLLECTION]:
        doctors_data = [
            {
                "first_name": "Dr. Emily",
                "last_name": "Chen",
                "email": "emily.chen@hospital.com",
                "phone": "+1-555-1001", 
                "specialization": "Cardiology",
                "license_number": "MD-001-2024",
                "years_of_experience": 12,
                "consultation_fee": 250.00,
                "status": "active"
            },
            {
                "first_name": "Dr. Michael",
                "last_name": "Rodriguez",
                "email": "michael.rodriguez@hospital.com",
                "phone": "+1-555-1002",
                "specialization": "Pediatrics", 
                "license_number": "MD-002-2024",
                "years_of_experience": 8,
                "consultation_fee": 180.00,
                "status": "active"
            },
            {
                "first_name": "Dr. Lisa",
                "last_name": "Thompson",
                "email": "lisa.thompson@hospital.com",
                "phone": "+1-555-1003",
                "specialization": "Orthopedics",
                "license_number": "MD-003-2024", 
                "years_of_experience": 15,
                "consultation_fee": 300.00,
                "status": "active"
            }
        ]
        
        for doctor_data in doctors_data:
            doctor_req = DoctorRequest(**doctor_data)
            create_doctor(store, doctor_req)
    
    # Seed appointments
    if not store[APPOINTMENTS_COLLECTION]:
        # Get patient and doctor IDs for appointments
        patient_ids = list(store[PATIENTS_COLLECTION].keys())
        doctor_ids = list(store[DOCTORS_COLLECTION].keys())
        
        if patient_ids and doctor_ids:
            base_date = datetime.now() + timedelta(days=1)
            appointments_data = [
                {
                    "patient_id": patient_ids[0],
                    "doctor_id": doctor_ids[0],
                    "appointment_datetime": base_date + timedelta(hours=9),
                    "duration_minutes": 30,
                    "appointment_type": "consultation", 
                    "notes": "Annual cardiology checkup",
                    "status": "scheduled"
                },
                {
                    "patient_id": patient_ids[1],
                    "doctor_id": doctor_ids[1],
                    "appointment_datetime": base_date + timedelta(hours=10),
                    "duration_minutes": 45,
                    "appointment_type": "follow_up",
                    "notes": "Follow-up after vaccination",
                    "status": "scheduled"
                },
                {
                    "patient_id": patient_ids[2],
                    "doctor_id": doctor_ids[2],
                    "appointment_datetime": base_date + timedelta(hours=14),
                    "duration_minutes": 60,
                    "appointment_type": "procedure",
                    "notes": "Knee evaluation and treatment plan",
                    "status": "scheduled"
                }
            ]
            
            for appointment_data in appointments_data:
                appointment_req = AppointmentRequest(**appointment_data)
                create_appointment(store, appointment_req)