import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    PatientRequest, PatientUpdateRequest,
    AppointmentRequest, AppointmentUpdateRequest,
    AdmissionRequest, AdmissionUpdateRequest,
    PrescriptionRequest, PrescriptionUpdateRequest
)
from src.database import get_store

# Patient functions
def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"PAT-{count + 1:06d}"

def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    # Check email uniqueness
    for patient in store["patients"].values():
        if patient["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record

def get_patients(store: dict[str, Any], search: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in i.get('email', '').lower() or
                search_lower in i.get('patient_number', '').lower())
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdateRequest) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for pid, patient in store["patients"].items():
            if pid != patient_id and patient["email"] == update_data["email"]:
                raise HTTPException(status_code=400, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

# Doctor functions
def get_doctors(store: dict[str, Any], specialization: str = None, available: bool = None) -> list:
    items = list(store["doctors"].values())
    
    if specialization:
        items = [i for i in items if specialization.lower() in i.get("specialization", "").lower()]
    
    # Simple availability check - doctors are available if not specified otherwise
    if available is not None:
        # For simplicity, all doctors are considered available
        pass
    
    return items

# Appointment functions
def create_appointment(store: dict[str, Any], data: AppointmentRequest) -> dict:
    # Validate patient exists
    if data.patient_id not in store["patients"]:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate doctor exists
    if data.doctor_id not in store["doctors"]:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Check doctor availability (no overlapping appointments)
    for appointment in store["appointments"].values():
        if (appointment["doctor_id"] == data.doctor_id and
            appointment["appointment_datetime"] == data.appointment_datetime.isoformat() and
            appointment["status"] in ["scheduled", "confirmed"]):
            raise HTTPException(status_code=400, detail="Doctor not available at this time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient = store["patients"][data.patient_id]
    doctor = store["doctors"][data.doctor_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "appointment_datetime": data.appointment_datetime.isoformat(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "doctor_name": f"{doctor['first_name']} {doctor['last_name']}",
        "status": "scheduled",
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
    }
    store["appointments"][record_id] = record
    return record

def get_appointments(store: dict[str, Any], patient_id: str = None, doctor_id: str = None, 
                    status: str = None, date_from: date = None, date_to: date = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["appointments"].values())
    
    # Filters
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from or date_to:
        filtered_items = []
        for item in items:
            appt_date = datetime.fromisoformat(item["appointment_datetime"]).date()
            if date_from and appt_date < date_from:
                continue
            if date_to and appt_date > date_to:
                continue
            filtered_items.append(item)
        items = filtered_items
    
    # Sort by appointment_datetime
    items.sort(key=lambda i: i.get("appointment_datetime") or "", reverse=False)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    return store["appointments"].get(appointment_id)

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdateRequest) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check datetime conflicts for doctor if datetime is being updated
    if "appointment_datetime" in update_data:
        new_datetime = update_data["appointment_datetime"].isoformat()
        for aid, appointment in store["appointments"].items():
            if (aid != appointment_id and 
                appointment["doctor_id"] == record["doctor_id"] and
                appointment["appointment_datetime"] == new_datetime and
                appointment["status"] in ["scheduled", "confirmed"]):
                raise HTTPException(status_code=400, detail="Doctor not available at this time")
        update_data["appointment_datetime"] = new_datetime
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow().isoformat()
    
    return record

# Bed functions
def get_beds(store: dict[str, Any], ward: str = None, status: str = None) -> list:
    items = list(store["beds"].values())
    
    if ward:
        items = [i for i in items if i.get("ward") == ward]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add patient name for occupied beds
    for item in items:
        if item["status"] == "occupied":
            # Find active admission for this bed
            for admission in store["admissions"].values():
                if admission["bed_id"] == item["id"] and admission["status"] == "admitted":
                    patient = store["patients"].get(admission["patient_id"])
                    if patient:
                        item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
                    break
    
    return items

# Admission functions
def create_admission(store: dict[str, Any], data: AdmissionRequest) -> dict:
    # Validate patient exists
    if data.patient_id not in store["patients"]:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate bed exists and is available
    bed = store["beds"].get(data.bed_id)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")
    
    if bed["status"] != "available":
        raise HTTPException(status_code=400, detail="Bed is not available")
    
    # Validate doctor exists
    if data.admitting_doctor_id not in store["doctors"]:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient = store["patients"][data.patient_id]
    doctor = store["doctors"][data.admitting_doctor_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "admission_date": now.isoformat(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "bed_number": bed["bed_number"],
        "ward": bed["ward"],
        "admitting_doctor_name": f"{doctor['first_name']} {doctor['last_name']}",
        "status": "admitted",
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
    }
    
    # Update bed status to occupied
    bed["status"] = "occupied"
    bed["updated_at"] = now.isoformat()
    
    store["admissions"][record_id] = record
    return record

def get_admissions(store: dict[str, Any], patient_id: str = None, status: str = None,
                  ward: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["admissions"].values())
    
    # Filters
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if ward:
        items = [i for i in items if i.get("ward") == ward]
    
    # Sort by admission_date desc
    items.sort(key=lambda i: i.get("admission_date") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_admission(store: dict[str, Any], admission_id: str) -> Optional[dict]:
    return store["admissions"].get(admission_id)

def update_admission(store: dict[str, Any], admission_id: str, data: AdmissionUpdateRequest) -> Optional[dict]:
    record = store["admissions"].get(admission_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle bed transfer
    if "bed_id" in update_data:
        new_bed = store["beds"].get(update_data["bed_id"])
        if not new_bed:
            raise HTTPException(status_code=404, detail="New bed not found")
        
        if new_bed["status"] != "available":
            raise HTTPException(status_code=400, detail="New bed is not available")
        
        # Update old bed to available
        old_bed = store["beds"].get(record["bed_id"])
        if old_bed:
            old_bed["status"] = "available"
            old_bed["updated_at"] = datetime.utcnow().isoformat()
        
        # Update new bed to occupied
        new_bed["status"] = "occupied"
        new_bed["updated_at"] = datetime.utcnow().isoformat()
        
        # Update admission with new bed info
        record["bed_number"] = new_bed["bed_number"]
        record["ward"] = new_bed["ward"]
    
    # Handle discharge
    if "status" in update_data and update_data["status"] == "discharged":
        if "actual_discharge_date" not in update_data:
            update_data["actual_discharge_date"] = date.today().isoformat()
        
        # Make bed available
        bed = store["beds"].get(record["bed_id"])
        if bed:
            bed["status"] = "available"
            bed["updated_at"] = datetime.utcnow().isoformat()
    
    for field, value in update_data.items():
        if field == "actual_discharge_date" and value:
            record[field] = value if isinstance(value, str) else value.isoformat()
        elif field == "expected_discharge_date" and value:
            record[field] = value if isinstance(value, str) else value.isoformat()
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow().isoformat()
    
    return record

# Prescription functions
def _next_prescription_number(store: dict[str, Any]) -> str:
    count = len(store["prescriptions"])
    return f"RX-{count + 1:06d}"

def create_prescription(store: dict[str, Any], data: PrescriptionRequest) -> dict:
    # Validate patient exists
    if data.patient_id not in store["patients"]:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate doctor exists
    if data.doctor_id not in store["doctors"]:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    patient = store["patients"][data.patient_id]
    doctor = store["doctors"][data.doctor_id]
    
    record = {
        "id": record_id,
        "prescription_number": _next_prescription_number(store),
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "doctor_name": f"{doctor['first_name']} {doctor['last_name']}",
        "status": "active",
        "prescribed_date": today.isoformat(),
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
    }
    store["prescriptions"][record_id] = record
    return record

def get_prescriptions(store: dict[str, Any], patient_id: str = None, status: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["prescriptions"].values())
    
    # Filters
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by prescribed_date desc
    items.sort(key=lambda i: i.get("prescribed_date") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_prescription(store: dict[str, Any], prescription_id: str) -> Optional[dict]:
    return store["prescriptions"].get(prescription_id)

def update_prescription(store: dict[str, Any], prescription_id: str, data: PrescriptionUpdateRequest) -> Optional[dict]:
    record = store["prescriptions"].get(prescription_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow().isoformat()
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed doctors first
    if not store["doctors"]:
        doctors_data = [
            {
                "first_name": "Sarah", "last_name": "Johnson", "specialization": "Cardiology",
                "phone": "+1-555-0101", "email": "sarah.johnson@hospital.com", 
                "license_number": "MD123456"
            },
            {
                "first_name": "Michael", "last_name": "Chen", "specialization": "Neurology",
                "phone": "+1-555-0102", "email": "michael.chen@hospital.com",
                "license_number": "MD123457"
            },
            {
                "first_name": "Emily", "last_name": "Rodriguez", "specialization": "Pediatrics",
                "phone": "+1-555-0103", "email": "emily.rodriguez@hospital.com",
                "license_number": "MD123458"
            },
            {
                "first_name": "David", "last_name": "Thompson", "specialization": "Orthopedics",
                "phone": "+1-555-0104", "email": "david.thompson@hospital.com",
                "license_number": "MD123459"
            }
        ]
        
        for doc_data in doctors_data:
            doc_id = str(uuid.uuid4())
            now = datetime.utcnow()
            doctor = {
                "id": doc_id,
                **doc_data,
                "created_at": now.isoformat(),
                "updated_at": now.isoformat()
            }
            store["doctors"][doc_id] = doctor
    
    # Seed beds
    if not store["beds"]:
        wards = ["ICU", "General", "Pediatrics", "Maternity"]
        bed_types = ["icu", "general", "private", "semi_private"]
        
        for i in range(20):
            bed_id = str(uuid.uuid4())
            ward = wards[i % len(wards)]
            bed_type = bed_types[i % len(bed_types)]
            now = datetime.utcnow()
            
            bed = {
                "id": bed_id,
                "bed_number": f"B{i+1:03d}",
                "ward": ward,
                "room_number": f"{100 + i // 4}",
                "bed_type": bed_type,
                "status": "available" if i < 15 else "occupied" if i < 18 else "maintenance",
                "created_at": now.isoformat(),
                "updated_at": now.isoformat()
            }
            store["beds"][bed_id] = bed
    
    # Seed patients
    if not store["patients"]:
        from src.schemas import PatientRequest
        
        patients_data = [
            {
                "first_name": "John", "last_name": "Smith", "date_of_birth": "1980-05-15",
                "gender": "male", "phone": "+1-555-1001", "email": "john.smith@email.com",
                "address": "123 Main St, Anytown, ST 12345", 
                "emergency_contact_name": "Jane Smith", "emergency_contact_phone": "+1-555-1002",
                "insurance_provider": "HealthCare Plus", "insurance_policy_number": "HC123456",
                "medical_history": "Hypertension, Type 2 Diabetes"
            },
            {
                "first_name": "Maria", "last_name": "Garcia", "date_of_birth": "1992-08-22",
                "gender": "female", "phone": "+1-555-1003", "email": "maria.garcia@email.com",
                "address": "456 Oak Ave, Somewhere, ST 67890",
                "emergency_contact_name": "Carlos Garcia", "emergency_contact_phone": "+1-555-1004",
                "insurance_provider": "MediCare Pro", "insurance_policy_number": "MP789012"
            },
            {
                "first_name": "Robert", "last_name": "Wilson", "date_of_birth": "1975-12-03",
                "gender": "male", "phone": "+1-555-1005", "email": "robert.wilson@email.com",
                "address": "789 Pine Rd, Elsewhere, ST 54321",
                "emergency_contact_name": "Linda Wilson", "emergency_contact_phone": "+1-555-1006",
                "insurance_provider": "Universal Health", "insurance_policy_number": "UH345678",
                "medical_history": "Asthma, Allergies to penicillin"
            },
            {
                "first_name": "Lisa", "last_name": "Anderson", "date_of_birth": "1988-03-17",
                "gender": "female", "phone": "+1-555-1007", "email": "lisa.anderson@email.com",
                "address": "321 Elm St, Nowhere, ST 98765",
                "emergency_contact_name": "Mark Anderson", "emergency_contact_phone": "+1-555-1008",
                "insurance_provider": "HealthCare Plus", "insurance_policy_number": "HC567890"
            }
        ]
        
        for patient_data in patients_data:
            patient_req = PatientRequest(**patient_data)
            create_patient(store, patient_req)
    
    # Seed appointments
    if not store["appointments"]:
        patients = list(store["patients"].keys())
        doctors = list(store["doctors"].keys())
        
        if patients and doctors:
            from src.schemas import AppointmentRequest
            today = datetime.now()
            
            appointments_data = [
                {
                    "patient_id": patients[0], "doctor_id": doctors[0],
                    "appointment_datetime": today + timedelta(days=1, hours=9),
                    "reason": "Annual checkup", "status": "scheduled"
                },
                {
                    "patient_id": patients[1], "doctor_id": doctors[1],
                    "appointment_datetime": today + timedelta(days=2, hours=14),
                    "reason": "Follow-up consultation", "status": "confirmed"
                },
                {
                    "patient_id": patients[2], "doctor_id": doctors[2],
                    "appointment_datetime": today + timedelta(days=3, hours=10),
                    "reason": "Vaccination", "status": "scheduled"
                }
            ]
            
            for appt_data in appointments_data:
                appt_req = AppointmentRequest(**appt_data)
                create_appointment(store, appt_req)
    
    # Seed prescriptions
    if not store["prescriptions"]:
        patients = list(store["patients"].keys())
        doctors = list(store["doctors"].keys())
        
        if patients and doctors:
            from src.schemas import PrescriptionRequest
            
            prescriptions_data = [
                {
                    "patient_id": patients[0], "doctor_id": doctors[0],
                    "medication_name": "Lisinopril", "dosage": "10mg",
                    "frequency": "Once daily", "duration_days": 90,
                    "instructions": "Take with food"
                },
                {
                    "patient_id": patients[1], "doctor_id": doctors[1],
                    "medication_name": "Ibuprofen", "dosage": "400mg",
                    "frequency": "Twice daily", "duration_days": 7,
                    "instructions": "Take with meals"
                },
                {
                    "patient_id": patients[2], "doctor_id": doctors[2],
                    "medication_name": "Albuterol Inhaler", "dosage": "90mcg",
                    "frequency": "As needed", "duration_days": 30,
                    "instructions": "Use as rescue inhaler"
                }
            ]
            
            for rx_data in prescriptions_data:
                rx_req = PrescriptionRequest(**rx_data)
                create_prescription(store, rx_req)