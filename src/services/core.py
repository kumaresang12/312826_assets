import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    PatientCreate, PatientUpdate,
    AppointmentCreate, AppointmentUpdate,
    StaffCreate, StaffUpdate,
    LabResultCreate, LabResultUpdate
)
from src.database import get_store

# Collection keys
PATIENTS_COLLECTION = "patients"
APPOINTMENTS_COLLECTION = "appointments"
STAFF_COLLECTION = "staff"
LAB_RESULTS_COLLECTION = "lab_results"

# Sequential ID counters
_mrn_counter = 0
_employee_id_counter = 0
_test_id_counter = 0

def _next_mrn(store: dict[str, Any]) -> str:
    global _mrn_counter
    if _mrn_counter == 0:
        _mrn_counter = len(store[PATIENTS_COLLECTION])
    _mrn_counter += 1
    return f"MRN-{_mrn_counter:06d}"

def _next_employee_id(store: dict[str, Any]) -> str:
    global _employee_id_counter
    if _employee_id_counter == 0:
        _employee_id_counter = len(store[STAFF_COLLECTION])
    _employee_id_counter += 1
    return f"EMP-{_employee_id_counter:06d}"

def _next_test_id(store: dict[str, Any]) -> str:
    global _test_id_counter
    if _test_id_counter == 0:
        _test_id_counter = len(store[LAB_RESULTS_COLLECTION])
    _test_id_counter += 1
    return f"LAB-{_test_id_counter:06d}"

# Patient CRUD Operations
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Check email uniqueness
    for patient in store[PATIENTS_COLLECTION].values():
        if patient["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)

def get_patients(store: dict[str, Any], search: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search by name or MRN
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in i.get("first_name", "").lower() 
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("mrn", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "patients": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    # Check email uniqueness if being updated
    if data.email and data.email != record["email"]:
        for pid, patient in store[PATIENTS_COLLECTION].items():
            if pid != patient_id and patient["email"] == data.email:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields (exclude mrn - it's immutable)
    update_data = data.model_dump(exclude_unset=True)
    update_data.pop("mrn", None)  # Remove mrn if present
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Appointment CRUD Operations
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate doctor exists and is a doctor
    doctor = store[STAFF_COLLECTION].get(data.doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    if doctor["role"] != "doctor":
        raise HTTPException(status_code=422, detail="Staff member is not a doctor")
    
    # Check appointment is in future
    if data.appointment_date <= datetime.utcnow() + timedelta(hours=1):
        raise HTTPException(status_code=422, detail="Appointment must be at least 1 hour in the future")
    
    # Check for doctor double-booking
    appointment_end = data.appointment_date + timedelta(minutes=data.duration_minutes)
    for appointment in store[APPOINTMENTS_COLLECTION].values():
        if appointment["doctor_id"] == data.doctor_id and appointment["status"] == "scheduled":
            existing_start = datetime.fromisoformat(appointment["appointment_date"].replace("Z", "+00:00")) if isinstance(appointment["appointment_date"], str) else appointment["appointment_date"]
            existing_end = existing_start + timedelta(minutes=appointment["duration_minutes"])
            
            # Check for overlap
            if not (data.appointment_date >= existing_end or appointment_end <= existing_start):
                raise HTTPException(status_code=422, detail="Doctor is not available at this time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    
    # Add computed fields for response
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    doctor = store[STAFF_COLLECTION][data.doctor_id]
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    record["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return record

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not appointment:
        return None
    
    # Add computed fields
    patient = store[PATIENTS_COLLECTION].get(appointment["patient_id"])
    doctor = store[STAFF_COLLECTION].get(appointment["doctor_id"])
    
    if patient and doctor:
        appointment["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        appointment["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return appointment

def get_appointments(store: dict[str, Any], patient_id: str = None, doctor_id: str = None, status: str = None, 
                    date_from: date = None, date_to: date = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by doctor_id
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from or date_to:
        filtered_items = []
        for item in items:
            appointment_date = item.get("appointment_date")
            if isinstance(appointment_date, str):
                appointment_date = datetime.fromisoformat(appointment_date.replace("Z", "+00:00"))
            appointment_date_only = appointment_date.date()
            
            if date_from and appointment_date_only < date_from:
                continue
            if date_to and appointment_date_only > date_to:
                continue
            filtered_items.append(item)
        items = filtered_items
    
    # Add computed fields
    for item in items:
        patient = store[PATIENTS_COLLECTION].get(item["patient_id"])
        doctor = store[STAFF_COLLECTION].get(item["doctor_id"])
        
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        if doctor:
            item["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    # Sort by appointment_date DESC
    items.sort(key=lambda i: i.get("appointment_date", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "appointments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate patient exists if being updated
    if "patient_id" in update_data:
        if not store[PATIENTS_COLLECTION].get(update_data["patient_id"]):
            raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate doctor exists and is a doctor if being updated
    if "doctor_id" in update_data:
        doctor = store[STAFF_COLLECTION].get(update_data["doctor_id"])
        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")
        if doctor["role"] != "doctor":
            raise HTTPException(status_code=422, detail="Staff member is not a doctor")
    
    # Update fields
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields for response
    patient = store[PATIENTS_COLLECTION].get(record["patient_id"])
    doctor = store[STAFF_COLLECTION].get(record["doctor_id"])
    
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    if doctor:
        record["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return record

# Staff CRUD Operations
def create_staff_member(store: dict[str, Any], data: StaffCreate) -> dict:
    # Check email uniqueness
    for staff in store[STAFF_COLLECTION].values():
        if staff["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check license_number uniqueness if provided
    if data.license_number:
        for staff in store[STAFF_COLLECTION].values():
            if staff.get("license_number") == data.license_number:
                raise HTTPException(status_code=422, detail="License number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_employee_id(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STAFF_COLLECTION][record_id] = record
    return record

def get_staff_member(store: dict[str, Any], staff_id: str) -> Optional[dict]:
    return store[STAFF_COLLECTION].get(staff_id)

def get_staff_members(store: dict[str, Any], role: str = None, department: str = None, status: str = None, 
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STAFF_COLLECTION].values())
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "staff": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_staff_member(store: dict[str, Any], staff_id: str, data: StaffUpdate) -> Optional[dict]:
    record = store[STAFF_COLLECTION].get(staff_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data and update_data["email"] != record["email"]:
        for sid, staff in store[STAFF_COLLECTION].items():
            if sid != staff_id and staff["email"] == update_data["email"]:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check license_number uniqueness if being updated
    if "license_number" in update_data and update_data["license_number"]:
        for sid, staff in store[STAFF_COLLECTION].items():
            if sid != staff_id and staff.get("license_number") == update_data["license_number"]:
                raise HTTPException(status_code=422, detail="License number already exists")
    
    # Update fields (exclude employee_id - it's immutable)
    update_data.pop("employee_id", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Lab Result CRUD Operations
def create_lab_result(store: dict[str, Any], data: LabResultCreate) -> dict:
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate ordered_by exists and has correct role
    staff = store[STAFF_COLLECTION].get(data.ordered_by)
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found")
    if staff["role"] not in ["doctor", "lab_tech"]:
        raise HTTPException(status_code=422, detail="Only doctors and lab technicians can order lab tests")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "test_id": _next_test_id(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[LAB_RESULTS_COLLECTION][record_id] = record
    
    # Add computed fields for response
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    doctor = store[STAFF_COLLECTION][data.ordered_by]
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    record["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return record

def get_lab_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    lab_result = store[LAB_RESULTS_COLLECTION].get(result_id)
    if not lab_result:
        return None
    
    # Add computed fields
    patient = store[PATIENTS_COLLECTION].get(lab_result["patient_id"])
    doctor = store[STAFF_COLLECTION].get(lab_result["ordered_by"])
    
    if patient:
        lab_result["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    if doctor:
        lab_result["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return lab_result

def get_lab_results(store: dict[str, Any], patient_id: str = None, test_type: str = None, status: str = None,
                   date_from: date = None, date_to: date = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LAB_RESULTS_COLLECTION].values())
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if test_type.lower() in i.get("test_type", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from or date_to:
        filtered_items = []
        for item in items:
            created_at = item.get("created_at")
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
            created_date = created_at.date()
            
            if date_from and created_date < date_from:
                continue
            if date_to and created_date > date_to:
                continue
            filtered_items.append(item)
        items = filtered_items
    
    # Add computed fields
    for item in items:
        patient = store[PATIENTS_COLLECTION].get(item["patient_id"])
        doctor = store[STAFF_COLLECTION].get(item["ordered_by"])
        
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        if doctor:
            item["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "results": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_lab_result(store: dict[str, Any], result_id: str, data: LabResultUpdate) -> Optional[dict]:
    record = store[LAB_RESULTS_COLLECTION].get(result_id)
    if not record:
        return None
    
    # Update fields (exclude test_id, patient_id, ordered_by - they're immutable after creation)
    update_data = data.model_dump(exclude_unset=True)
    update_data.pop("test_id", None)
    update_data.pop("patient_id", None)
    update_data.pop("ordered_by", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields for response
    patient = store[PATIENTS_COLLECTION].get(record["patient_id"])
    doctor = store[STAFF_COLLECTION].get(record["ordered_by"])
    
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    if doctor:
        record["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Only seed if collections are empty
    if any(store[collection] for collection in [PATIENTS_COLLECTION, STAFF_COLLECTION, APPOINTMENTS_COLLECTION, LAB_RESULTS_COLLECTION]):
        return
    
    # Create sample patients
    patients = [
        PatientCreate(
            first_name="John",
            last_name="Doe",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            phone="555-0101",
            email="john.doe@email.com",
            address="123 Main St, Anytown, USA",
            emergency_contact_name="Jane Doe",
            emergency_contact_phone="555-0102",
            insurance_id="INS-123456",
            status="active"
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Smith",
            date_of_birth=date(1990, 7, 22),
            gender="female", 
            phone="555-0201",
            email="sarah.smith@email.com",
            address="456 Oak Ave, Somewhere, USA",
            emergency_contact_name="Bob Smith",
            emergency_contact_phone="555-0202",
            insurance_id="INS-789012",
            status="active"
        ),
        PatientCreate(
            first_name="Michael",
            last_name="Johnson",
            date_of_birth=date(1978, 12, 8),
            gender="male",
            phone="555-0301",
            email="michael.johnson@email.com",
            address="789 Pine Rd, Elsewhere, USA",
            emergency_contact_name="Lisa Johnson",
            emergency_contact_phone="555-0302",
            insurance_id="INS-345678",
            status="active"
        )
    ]
    
    created_patients = []
    for patient_data in patients:
        patient = create_patient(store, patient_data)
        created_patients.append(patient)
    
    # Create sample staff
    staff_members = [
        StaffCreate(
            first_name="Dr. Emily",
            last_name="Wilson",
            role="doctor",
            department="Internal Medicine",
            specialization="General Practice",
            license_number="MD-12345",
            email="emily.wilson@hospital.com",
            phone="555-1001",
            hire_date=date(2020, 1, 15),
            status="active"
        ),
        StaffCreate(
            first_name="Dr. David",
            last_name="Brown",
            role="doctor",
            department="Cardiology",
            specialization="Cardiology",
            license_number="MD-67890",
            email="david.brown@hospital.com",
            phone="555-1002",
            hire_date=date(2018, 6, 1),
            status="active"
        ),
        StaffCreate(
            first_name="Nancy",
            last_name="Miller",
            role="nurse",
            department="Emergency",
            email="nancy.miller@hospital.com",
            phone="555-1003",
            hire_date=date(2021, 3, 10),
            status="active"
        ),
        StaffCreate(
            first_name="Robert",
            last_name="Garcia",
            role="lab_tech",
            department="Laboratory",
            license_number="LT-11111",
            email="robert.garcia@hospital.com",
            phone="555-1004",
            hire_date=date(2019, 9, 20),
            status="active"
        )
    ]
    
    created_staff = []
    for staff_data in staff_members:
        staff = create_staff_member(store, staff_data)
        created_staff.append(staff)
    
    # Find doctors for appointments
    doctors = [s for s in created_staff if s["role"] == "doctor"]
    
    # Create sample appointments
    if doctors:
        appointments = [
            AppointmentCreate(
                patient_id=created_patients[0]["id"],
                doctor_id=doctors[0]["id"],
                appointment_date=datetime.utcnow() + timedelta(days=3),
                appointment_type="Annual Checkup",
                duration_minutes=30,
                notes="Regular annual physical examination",
                status="scheduled"
            ),
            AppointmentCreate(
                patient_id=created_patients[1]["id"],
                doctor_id=doctors[1]["id"] if len(doctors) > 1 else doctors[0]["id"],
                appointment_date=datetime.utcnow() + timedelta(days=5),
                appointment_type="Cardiology Consultation",
                duration_minutes=45,
                notes="Follow-up for chest pain",
                status="scheduled"
            ),
            AppointmentCreate(
                patient_id=created_patients[2]["id"],
                doctor_id=doctors[0]["id"],
                appointment_date=datetime.utcnow() + timedelta(days=1),
                appointment_type="Follow-up",
                duration_minutes=20,
                notes="Post-treatment follow-up",
                status="scheduled"
            )
        ]
        
        created_appointments = []
        for appointment_data in appointments:
            appointment = create_appointment(store, appointment_data)
            created_appointments.append(appointment)
    
    # Create sample lab results
    lab_tech = next((s for s in created_staff if s["role"] == "lab_tech"), None)
    if lab_tech:
        lab_results = [
            LabResultCreate(
                patient_id=created_patients[0]["id"],
                ordered_by=lab_tech["id"],
                test_type="Complete Blood Count",
                test_description="CBC with differential",
                specimen_type="Blood",
                collection_date=datetime.utcnow() - timedelta(days=1),
                results="WBC: 7.2, RBC: 4.5, Hemoglobin: 14.2",
                reference_range="WBC: 4.0-11.0, RBC: 4.0-5.5, Hemoglobin: 12.0-16.0",
                abnormal_flag=False,
                notes="Normal results",
                status="completed"
            ),
            LabResultCreate(
                patient_id=created_patients[1]["id"],
                ordered_by=lab_tech["id"],
                test_type="Lipid Panel",
                test_description="Comprehensive lipid panel",
                specimen_type="Blood",
                collection_date=datetime.utcnow() - timedelta(hours=12),
                results="Total Cholesterol: 220, HDL: 45, LDL: 150, Triglycerides: 180",
                reference_range="Total: <200, HDL: >40, LDL: <100, Triglycerides: <150",
                abnormal_flag=True,
                notes="Elevated cholesterol and triglycerides",
                status="completed"
            ),
            LabResultCreate(
                patient_id=created_patients[2]["id"],
                ordered_by=lab_tech["id"],
                test_type="Urinalysis",
                test_description="Complete urinalysis",
                specimen_type="Urine",
                status="pending"
            )
        ]
        
        for lab_result_data in lab_results:
            create_lab_result(store, lab_result_data)