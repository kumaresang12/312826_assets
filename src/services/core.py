import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    PatientRequest, PatientUpdate,
    AppointmentRequest, AppointmentUpdate,
    MedicalRecordRequest, MedicalRecordUpdate
)
from src.database import get_store

_PATIENTS_COLLECTION = "patients"
_DOCTORS_COLLECTION = "doctors"
_APPOINTMENTS_COLLECTION = "appointments"
_MEDICAL_RECORDS_COLLECTION = "medical_records"

# Patient functions
def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    # Check for duplicate microchip_id if provided
    if data.microchip_id:
        for patient in store[_PATIENTS_COLLECTION].values():
            if patient.get("microchip_id") == data.microchip_id:
                raise HTTPException(status_code=422, detail="Microchip ID already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS_COLLECTION][record_id] = record
    return record

def get_patients(store: dict[str, Any], search: str = None, species: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS_COLLECTION].values())
    
    # Search by name or owner
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("owner_name", "")).lower()
        )]
    
    # Filter by species
    if species:
        items = [i for i in items if i.get("species") == species]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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
    return store[_PATIENTS_COLLECTION].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Check microchip_id uniqueness if being changed
    if "microchip_id" in update_dict and update_dict["microchip_id"]:
        for pid, patient in store[_PATIENTS_COLLECTION].items():
            if pid != patient_id and patient.get("microchip_id") == update_dict["microchip_id"]:
                raise HTTPException(status_code=422, detail="Microchip ID already exists")
    
    for field, value in update_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Doctor functions
def get_doctors(store: dict[str, Any]) -> list[dict]:
    return [doc for doc in store[_DOCTORS_COLLECTION].values() if doc.get("status") == "active"]

def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[_DOCTORS_COLLECTION].get(doctor_id)

# Appointment functions
def create_appointment(store: dict[str, Any], data: AppointmentRequest) -> dict:
    # Validate patient exists
    if not store[_PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate doctor exists
    if not store[_DOCTORS_COLLECTION].get(data.doctor_id):
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Check for scheduling conflicts (same doctor, same date, overlapping time)
    appointment_datetime = _parse_datetime(data.appointment_date, data.appointment_time)
    end_datetime = appointment_datetime + timedelta(minutes=data.duration_minutes)
    
    for appt in store[_APPOINTMENTS_COLLECTION].values():
        if (appt.get("doctor_id") == data.doctor_id and 
            appt.get("appointment_date") == data.appointment_date.isoformat() and
            appt.get("status") in ["scheduled", "confirmed", "in_progress"]):
            
            existing_start = _parse_datetime(
                date.fromisoformat(appt["appointment_date"]), 
                appt["appointment_time"]
            )
            existing_end = existing_start + timedelta(minutes=appt.get("duration_minutes", 30))
            
            # Check for overlap
            if appointment_datetime < existing_end and end_datetime > existing_start:
                raise HTTPException(status_code=422, detail="Doctor is not available at this time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "appointment_date": data.appointment_date.isoformat(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    patient = store[_PATIENTS_COLLECTION][data.patient_id]
    doctor = store[_DOCTORS_COLLECTION][data.doctor_id]
    record["patient_name"] = patient["name"]
    record["doctor_name"] = doctor["name"]
    
    store[_APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointments(store: dict[str, Any], date_from: str = None, date_to: str = None, 
                    doctor_id: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPOINTMENTS_COLLECTION].values())
    
    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("appointment_date", "") >= date_from]
    if date_to:
        items = [i for i in items if i.get("appointment_date", "") <= date_to]
    
    # Filter by doctor
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add computed fields and sort
    for item in items:
        if "patient_name" not in item:
            patient = store[_PATIENTS_COLLECTION].get(item["patient_id"])
            doctor = store[_DOCTORS_COLLECTION].get(item["doctor_id"])
            item["patient_name"] = patient["name"] if patient else "Unknown"
            item["doctor_name"] = doctor["name"] if doctor else "Unknown"
    
    # Sort by appointment_date and time desc
    items.sort(key=lambda i: (i.get("appointment_date", ""), i.get("appointment_time", "")), reverse=True)
    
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
    record = store[_APPOINTMENTS_COLLECTION].get(appointment_id)
    if record:
        # Ensure computed fields are present
        if "patient_name" not in record:
            patient = store[_PATIENTS_COLLECTION].get(record["patient_id"])
            doctor = store[_DOCTORS_COLLECTION].get(record["doctor_id"])
            record["patient_name"] = patient["name"] if patient else "Unknown"
            record["doctor_name"] = doctor["name"] if doctor else "Unknown"
    return record

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[_APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Validate new patient_id if changed
    if "patient_id" in update_dict and not store[_PATIENTS_COLLECTION].get(update_dict["patient_id"]):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate new doctor_id if changed
    if "doctor_id" in update_dict and not store[_DOCTORS_COLLECTION].get(update_dict["doctor_id"]):
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Check for scheduling conflicts if time/date/doctor changed
    if any(k in update_dict for k in ["appointment_date", "appointment_time", "duration_minutes", "doctor_id"]):
        new_doctor_id = update_dict.get("doctor_id", record["doctor_id"])
        new_date = update_dict.get("appointment_date", date.fromisoformat(record["appointment_date"]))
        new_time = update_dict.get("appointment_time", record["appointment_time"])
        new_duration = update_dict.get("duration_minutes", record["duration_minutes"])
        
        appointment_datetime = _parse_datetime(new_date, new_time)
        end_datetime = appointment_datetime + timedelta(minutes=new_duration)
        
        for appt_id, appt in store[_APPOINTMENTS_COLLECTION].items():
            if (appt_id != appointment_id and 
                appt.get("doctor_id") == new_doctor_id and 
                appt.get("appointment_date") == new_date.isoformat() and
                appt.get("status") in ["scheduled", "confirmed", "in_progress"]):
                
                existing_start = _parse_datetime(
                    date.fromisoformat(appt["appointment_date"]), 
                    appt["appointment_time"]
                )
                existing_end = existing_start + timedelta(minutes=appt.get("duration_minutes", 30))
                
                if appointment_datetime < existing_end and end_datetime > existing_start:
                    raise HTTPException(status_code=422, detail="Doctor is not available at this time")
    
    # Apply updates
    for field, value in update_dict.items():
        if field == "appointment_date" and isinstance(value, date):
            record[field] = value.isoformat()
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields if patient or doctor changed
    if "patient_id" in update_dict or "doctor_id" in update_dict:
        patient = store[_PATIENTS_COLLECTION].get(record["patient_id"])
        doctor = store[_DOCTORS_COLLECTION].get(record["doctor_id"])
        record["patient_name"] = patient["name"] if patient else "Unknown"
        record["doctor_name"] = doctor["name"] if doctor else "Unknown"
    
    return record

# Medical record functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordRequest) -> dict:
    # Validate patient exists
    if not store[_PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate doctor exists
    if not store[_DOCTORS_COLLECTION].get(data.doctor_id):
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Validate follow-up date if follow-up required
    if data.follow_up_required and data.follow_up_date and data.follow_up_date <= data.record_date:
        raise HTTPException(status_code=422, detail="Follow-up date must be after record date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "record_date": data.record_date.isoformat(),
        "follow_up_date": data.follow_up_date.isoformat() if data.follow_up_date else None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    patient = store[_PATIENTS_COLLECTION][data.patient_id]
    doctor = store[_DOCTORS_COLLECTION][data.doctor_id]
    record["patient_name"] = patient["name"]
    record["doctor_name"] = doctor["name"]
    
    store[_MEDICAL_RECORDS_COLLECTION][record_id] = record
    return record

def get_medical_records(store: dict[str, Any], patient_id: str = None, record_type: str = None,
                       date_from: str = None, date_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MEDICAL_RECORDS_COLLECTION].values())
    
    # Filter by patient
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by record type
    if record_type:
        items = [i for i in items if i.get("record_type") == record_type]
    
    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("record_date", "") >= date_from]
    if date_to:
        items = [i for i in items if i.get("record_date", "") <= date_to]
    
    # Add computed fields
    for item in items:
        if "patient_name" not in item:
            patient = store[_PATIENTS_COLLECTION].get(item["patient_id"])
            doctor = store[_DOCTORS_COLLECTION].get(item["doctor_id"])
            item["patient_name"] = patient["name"] if patient else "Unknown"
            item["doctor_name"] = doctor["name"] if doctor else "Unknown"
    
    # Sort by record_date desc
    items.sort(key=lambda i: i.get("record_date", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "records": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[_MEDICAL_RECORDS_COLLECTION].get(record_id)
    if record:
        # Ensure computed fields are present
        if "patient_name" not in record:
            patient = store[_PATIENTS_COLLECTION].get(record["patient_id"])
            doctor = store[_DOCTORS_COLLECTION].get(record["doctor_id"])
            record["patient_name"] = patient["name"] if patient else "Unknown"
            record["doctor_name"] = doctor["name"] if doctor else "Unknown"
    return record

def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdate) -> Optional[dict]:
    record = store[_MEDICAL_RECORDS_COLLECTION].get(record_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Validate new patient_id if changed
    if "patient_id" in update_dict and not store[_PATIENTS_COLLECTION].get(update_dict["patient_id"]):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate new doctor_id if changed
    if "doctor_id" in update_dict and not store[_DOCTORS_COLLECTION].get(update_dict["doctor_id"]):
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Validate follow-up date
    record_date = update_dict.get("record_date")
    if not record_date:
        record_date = date.fromisoformat(record["record_date"])
    follow_up_required = update_dict.get("follow_up_required", record.get("follow_up_required", False))
    follow_up_date = update_dict.get("follow_up_date")
    
    if follow_up_required and follow_up_date and follow_up_date <= record_date:
        raise HTTPException(status_code=422, detail="Follow-up date must be after record date")
    
    # Apply updates
    for field, value in update_dict.items():
        if field == "record_date" and isinstance(value, date):
            record[field] = value.isoformat()
        elif field == "follow_up_date" and isinstance(value, date):
            record[field] = value.isoformat()
        elif field == "follow_up_date" and value is None:
            record[field] = None
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields if patient or doctor changed
    if "patient_id" in update_dict or "doctor_id" in update_dict:
        patient = store[_PATIENTS_COLLECTION].get(record["patient_id"])
        doctor = store[_DOCTORS_COLLECTION].get(record["doctor_id"])
        record["patient_name"] = patient["name"] if patient else "Unknown"
        record["doctor_name"] = doctor["name"] if doctor else "Unknown"
    
    return record

# Helper functions
def _parse_datetime(appointment_date: date, appointment_time: str) -> datetime:
    """Parse appointment date and time into datetime object"""
    hour, minute = map(int, appointment_time.split(':'))
    return datetime.combine(appointment_date, datetime.min.time().replace(hour=hour, minute=minute))

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed doctors first
    if not store[_DOCTORS_COLLECTION]:
        doctors_data = [
            {"name": "Dr. Sarah Mitchell", "specialization": "Small Animal Surgery", "phone": "555-0101", "email": "s.mitchell@kittyhospital.com", "status": "active"},
            {"name": "Dr. James Rodriguez", "specialization": "Internal Medicine", "phone": "555-0102", "email": "j.rodriguez@kittyhospital.com", "status": "active"},
            {"name": "Dr. Emily Chen", "specialization": "Emergency Medicine", "phone": "555-0103", "email": "e.chen@kittyhospital.com", "status": "active"},
            {"name": "Dr. Michael Brown", "specialization": "Exotic Animals", "phone": "555-0104", "email": "m.brown@kittyhospital.com", "status": "active"},
        ]
        
        for doctor_data in doctors_data:
            doctor_id = str(uuid.uuid4())
            now = datetime.utcnow()
            doctor = {
                "id": doctor_id,
                **doctor_data,
                "created_at": now,
                "updated_at": now
            }
            store[_DOCTORS_COLLECTION][doctor_id] = doctor
    
    # Seed patients
    if not store[_PATIENTS_COLLECTION]:
        today = date.today()
        patients_data = [
            {
                "name": "Whiskers", "species": "cat", "breed": "Persian", 
                "date_of_birth": today - timedelta(days=365*3),
                "gender": "male", "color": "Orange", "weight": 4.2,
                "microchip_id": "123456789012345", "owner_name": "Alice Johnson",
                "owner_phone": "555-1001", "owner_email": "alice@example.com",
                "owner_address": "123 Oak Street", "status": "active"
            },
            {
                "name": "Buddy", "species": "dog", "breed": "Golden Retriever",
                "date_of_birth": today - timedelta(days=365*5),
                "gender": "male", "color": "Golden", "weight": 28.5,
                "microchip_id": "987654321098765", "owner_name": "Bob Smith",
                "owner_phone": "555-1002", "owner_email": "bob@example.com",
                "status": "active"
            },
            {
                "name": "Luna", "species": "cat", "breed": "Siamese",
                "date_of_birth": today - timedelta(days=365*2),
                "gender": "female", "color": "Seal Point", "weight": 3.8,
                "owner_name": "Carol Davis", "owner_phone": "555-1003",
                "status": "active"
            },
            {
                "name": "Charlie", "species": "bird", "breed": "Cockatiel",
                "date_of_birth": today - timedelta(days=365*1),
                "gender": "unknown", "color": "Yellow", "weight": 0.09,
                "owner_name": "David Wilson", "owner_phone": "555-1004",
                "status": "active"
            }
        ]
        
        for patient_data in patients_data:
            patient_id = str(uuid.uuid4())
            now = datetime.utcnow()
            patient = {
                "id": patient_id,
                **patient_data,
                "date_of_birth": patient_data["date_of_birth"].isoformat(),
                "created_at": now,
                "updated_at": now
            }
            store[_PATIENTS_COLLECTION][patient_id] = patient
    
    # Seed appointments
    if not store[_APPOINTMENTS_COLLECTION]:
        patient_ids = list(store[_PATIENTS_COLLECTION].keys())
        doctor_ids = list(store[_DOCTORS_COLLECTION].keys())
        
        if patient_ids and doctor_ids:
            today = date.today()
            appointments_data = [
                {
                    "patient_id": patient_ids[0], "doctor_id": doctor_ids[0],
                    "appointment_date": today + timedelta(days=1),
                    "appointment_time": "09:00", "appointment_type": "consultation",
                    "duration_minutes": 30, "status": "scheduled",
                    "reason": "Annual checkup", "notes": "Regular wellness exam"
                },
                {
                    "patient_id": patient_ids[1], "doctor_id": doctor_ids[1],
                    "appointment_date": today + timedelta(days=2),
                    "appointment_time": "14:30", "appointment_type": "follow_up",
                    "duration_minutes": 20, "status": "confirmed",
                    "reason": "Follow-up for medication", "notes": "Check response to treatment"
                },
                {
                    "patient_id": patient_ids[2], "doctor_id": doctor_ids[0],
                    "appointment_date": today + timedelta(days=3),
                    "appointment_time": "11:15", "appointment_type": "vaccination",
                    "duration_minutes": 15, "status": "scheduled",
                    "reason": "Annual vaccinations"
                }
            ]
            
            for appt_data in appointments_data:
                appt_id = str(uuid.uuid4())
                now = datetime.utcnow()
                patient = store[_PATIENTS_COLLECTION][appt_data["patient_id"]]
                doctor = store[_DOCTORS_COLLECTION][appt_data["doctor_id"]]
                appointment = {
                    "id": appt_id,
                    **appt_data,
                    "appointment_date": appt_data["appointment_date"].isoformat(),
                    "patient_name": patient["name"],
                    "doctor_name": doctor["name"],
                    "created_at": now,
                    "updated_at": now
                }
                store[_APPOINTMENTS_COLLECTION][appt_id] = appointment
    
    # Seed medical records
    if not store[_MEDICAL_RECORDS_COLLECTION]:
        patient_ids = list(store[_PATIENTS_COLLECTION].keys())
        doctor_ids = list(store[_DOCTORS_COLLECTION].keys())
        
        if patient_ids and doctor_ids:
            today = date.today()
            records_data = [
                {
                    "patient_id": patient_ids[0], "doctor_id": doctor_ids[0],
                    "record_type": "examination", "record_date": today - timedelta(days=7),
                    "chief_complaint": "Lethargy and decreased appetite",
                    "examination_notes": "Patient appears alert but less active than normal. Weight stable.",
                    "diagnosis": "Mild upper respiratory infection",
                    "treatment": "Antibiotic course prescribed",
                    "medications": "Amoxicillin 62.5mg twice daily for 7 days",
                    "weight": 4.2, "temperature": 101.5, "heart_rate": 180,
                    "follow_up_required": True, "follow_up_date": today + timedelta(days=7)
                },
                {
                    "patient_id": patient_ids[1], "doctor_id": doctor_ids[1],
                    "record_type": "vaccination", "record_date": today - timedelta(days=30),
                    "examination_notes": "Annual vaccination visit. Patient in good health.",
                    "treatment": "DHPP and Rabies vaccinations administered",
                    "weight": 28.5, "temperature": 101.2, "heart_rate": 90,
                    "follow_up_required": False
                }
            ]
            
            for record_data in records_data:
                record_id = str(uuid.uuid4())
                now = datetime.utcnow()
                patient = store[_PATIENTS_COLLECTION][record_data["patient_id"]]
                doctor = store[_DOCTORS_COLLECTION][record_data["doctor_id"]]
                record = {
                    "id": record_id,
                    **record_data,
                    "record_date": record_data["record_date"].isoformat(),
                    "follow_up_date": record_data.get("follow_up_date").isoformat() if record_data.get("follow_up_date") else None,
                    "patient_name": patient["name"],
                    "doctor_name": doctor["name"],
                    "created_at": now,
                    "updated_at": now
                }
                store[_MEDICAL_RECORDS_COLLECTION][record_id] = record