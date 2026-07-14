import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate, IdentityVerification,
    AdmissionCreate, AdmissionUpdate,
    AssessmentCreate, AssessmentUpdate,
    DischargePlanCreate, DischargePlanUpdate
)
from src.database import get_store

# Patient functions
_PATIENTS_COLLECTION = "patients"

def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store[_PATIENTS_COLLECTION])
    return f"MRN-{count + 1:04d}"

def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS_COLLECTION].get(patient_id)

def get_patients(store: dict[str, Any], search: str = None, status: str = None, ward: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS_COLLECTION].values())

    # Search by name, MRN, or phone
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("legal_name", "")).lower() or
            search_lower in str(i.get("mrn", "")).lower() or
            search_lower in str(i.get("phone", "")).lower()
        )]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by ward (requires admission lookup)
    if ward:
        admission_patients = []
        for admission in store["admissions"].values():
            if admission.get("ward") == ward:
                admission_patients.append(admission.get("patient_id"))
        items = [i for i in items if i.get("id") in admission_patients]

    # Sort by created_at DESC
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

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def verify_patient_identity(store: dict[str, Any], patient_id: str, verification_data: IdentityVerification) -> Optional[dict]:
    patient = store[_PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return None
    
    verification_id = str(uuid.uuid4())
    score = 0
    matched_fields = []
    
    # Check name match
    if patient.get("legal_name", "").lower() == verification_data.legal_name.lower():
        score += 1
        matched_fields.append("legal_name")
    
    # Check date of birth match
    patient_dob = patient.get("date_of_birth")
    if isinstance(patient_dob, str):
        patient_dob = datetime.fromisoformat(patient_dob).date()
    if patient_dob == verification_data.date_of_birth:
        score += 1
        matched_fields.append("date_of_birth")
    
    # Check address match
    if patient.get("address_line1", "").lower() == verification_data.address_line1.lower():
        score += 1
        matched_fields.append("address_line1")
    
    return {
        "verified": score >= 2,
        "verification_score": score,
        "matched_fields": matched_fields,
        "verification_id": verification_id
    }

# Admission functions
_ADMISSIONS_COLLECTION = "admissions"

def _next_admission_number(store: dict[str, Any]) -> str:
    count = len(store[_ADMISSIONS_COLLECTION])
    return f"ADM-{count + 1:04d}"

def create_admission(store: dict[str, Any], data: AdmissionCreate) -> dict:
    # Validate patient exists
    if not store[_PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "admission_number": _next_admission_number(store),
        **data.model_dump(),
        "status": "pending_assessment",
        "admitted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_ADMISSIONS_COLLECTION][record_id] = record
    return record

def get_admission(store: dict[str, Any], admission_id: str) -> Optional[dict]:
    return store[_ADMISSIONS_COLLECTION].get(admission_id)

def get_admissions(store: dict[str, Any], status: str = None, ward: str = None, assigned_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ADMISSIONS_COLLECTION].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by ward
    if ward:
        items = [i for i in items if i.get("ward") == ward]

    # Filter by assigned nurse
    if assigned_to:
        items = [i for i in items if i.get("assigned_nurse_id") == assigned_to]

    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "admissions": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_admission(store: dict[str, Any], admission_id: str, data: AdmissionUpdate) -> Optional[dict]:
    record = store[_ADMISSIONS_COLLECTION].get(admission_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set admitted_at when status changes to in_progress
    if "status" in update_data and update_data["status"] == "in_progress" and not record.get("admitted_at"):
        update_data["admitted_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Assessment functions
_ASSESSMENTS_COLLECTION = "assessments"

def create_assessment(store: dict[str, Any], data: AssessmentCreate) -> dict:
    # Validate admission exists
    admission = store[_ADMISSIONS_COLLECTION].get(data.admission_id)
    if not admission:
        raise ValueError("Admission not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "assessment_completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_ASSESSMENTS_COLLECTION][record_id] = record
    return record

def get_assessment(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    return store[_ASSESSMENTS_COLLECTION].get(assessment_id)

def get_assessments(store: dict[str, Any], admission_id: str = None, status: str = None, assessed_by: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ASSESSMENTS_COLLECTION].values())

    # Filter by admission
    if admission_id:
        items = [i for i in items if i.get("admission_id") == admission_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by assessed_by
    if assessed_by:
        items = [i for i in items if i.get("assessed_by") == assessed_by]

    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "assessments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_assessment(store: dict[str, Any], assessment_id: str, data: AssessmentUpdate) -> Optional[dict]:
    record = store[_ASSESSMENTS_COLLECTION].get(assessment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set assessment_completed_at when status changes to completed
    if "status" in update_data and update_data["status"] == "completed" and not record.get("assessment_completed_at"):
        update_data["assessment_completed_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Discharge Plan functions
_DISCHARGE_PLANS_COLLECTION = "discharge_plans"

def create_discharge_plan(store: dict[str, Any], data: DischargePlanCreate) -> dict:
    # Validate admission exists
    admission = store[_ADMISSIONS_COLLECTION].get(data.admission_id)
    if not admission:
        raise ValueError("Admission not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "discharge_summary": None,
        "actual_discharge_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DISCHARGE_PLANS_COLLECTION][record_id] = record
    return record

def get_discharge_plan(store: dict[str, Any], plan_id: str) -> Optional[dict]:
    return store[_DISCHARGE_PLANS_COLLECTION].get(plan_id)

def get_discharge_plans(store: dict[str, Any], admission_id: str = None, status: str = None, coordinator_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DISCHARGE_PLANS_COLLECTION].values())

    # Filter by admission
    if admission_id:
        items = [i for i in items if i.get("admission_id") == admission_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by coordinator
    if coordinator_id:
        items = [i for i in items if i.get("coordinator_id") == coordinator_id]

    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "discharge_plans": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_discharge_plan(store: dict[str, Any], plan_id: str, data: DischargePlanUpdate) -> Optional[dict]:
    record = store[_DISCHARGE_PLANS_COLLECTION].get(plan_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set actual_discharge_date when status changes to executed and update admission status
    if "status" in update_data and update_data["status"] == "executed":
        if not record.get("actual_discharge_date"):
            update_data["actual_discharge_date"] = datetime.utcnow()
        
        # Update related admission status to discharged
        admission_id = record.get("admission_id")
        if admission_id and admission_id in store[_ADMISSIONS_COLLECTION]:
            admission = store[_ADMISSIONS_COLLECTION][admission_id]
            admission["status"] = "discharged"
            admission["updated_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed patients
    if store[_PATIENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample patients
    today = date.today()
    
    patient1_data = PatientCreate(
        legal_name="Sarah Johnson",
        date_of_birth=today - timedelta(days=45*365),
        gender="female",
        phone="555-0123",
        email="sarah.johnson@email.com",
        address_line1="123 Main Street",
        city="Springfield",
        state="IL",
        zip_code="62701",
        insurance_provider="Blue Cross Blue Shield",
        insurance_id="BC123456789",
        emergency_contact_name="Michael Johnson",
        emergency_contact_phone="555-0124"
    )
    patient1 = create_patient(store, patient1_data)
    
    patient2_data = PatientCreate(
        legal_name="Robert Martinez",
        date_of_birth=today - timedelta(days=67*365),
        gender="male",
        phone="555-0567",
        email="robert.martinez@email.com",
        address_line1="456 Oak Avenue",
        city="Springfield",
        state="IL",
        zip_code="62702",
        insurance_provider="Aetna",
        insurance_id="AE987654321",
        emergency_contact_name="Maria Martinez",
        emergency_contact_phone="555-0568"
    )
    patient2 = create_patient(store, patient2_data)
    
    patient3_data = PatientCreate(
        legal_name="Emily Chen",
        date_of_birth=today - timedelta(days=32*365),
        gender="female",
        phone="555-0789",
        email="emily.chen@email.com",
        address_line1="789 Pine Street",
        city="Springfield",
        state="IL",
        zip_code="62703",
        insurance_provider="UnitedHealth",
        insurance_id="UH456789123",
        emergency_contact_name="David Chen",
        emergency_contact_phone="555-0790"
    )
    patient3 = create_patient(store, patient3_data)
    
    # Create sample admissions
    admission1_data = AdmissionCreate(
        patient_id=patient1["id"],
        triage_level="urgent",
        chief_complaint="Chest pain and shortness of breath",
        ward="Cardiology",
        bed_number="C-201",
        assigned_nurse_id=str(uuid.uuid4()),
        admission_notes="Patient presented with acute chest pain. EKG shows abnormalities.",
        estimated_los_days=3
    )
    admission1 = create_admission(store, admission1_data)
    
    admission2_data = AdmissionCreate(
        patient_id=patient2["id"],
        triage_level="semi_urgent",
        chief_complaint="Severe abdominal pain",
        ward="General Surgery",
        bed_number="GS-105",
        assigned_nurse_id=str(uuid.uuid4()),
        admission_notes="Patient reports severe abdominal pain for 6 hours.",
        estimated_los_days=2
    )
    admission2 = create_admission(store, admission2_data)
    
    admission3_data = AdmissionCreate(
        patient_id=patient3["id"],
        triage_level="elective",
        chief_complaint="Scheduled knee replacement surgery",
        ward="Orthopedics",
        bed_number="OR-301",
        assigned_nurse_id=str(uuid.uuid4()),
        admission_notes="Elective total knee replacement surgery scheduled.",
        estimated_los_days=5
    )
    admission3 = create_admission(store, admission3_data)
    
    # Create sample assessments
    assessment1_data = AssessmentCreate(
        admission_id=admission1["id"],
        assessed_by=str(uuid.uuid4()),
        chief_complaint="Chest pain with radiation to left arm",
        vital_signs={
            "blood_pressure": "150/95",
            "heart_rate": 98,
            "temperature": 98.6,
            "oxygen_saturation": 96,
            "respiratory_rate": 22
        },
        allergies=["Penicillin"],
        current_medications=["Lisinopril 10mg", "Metformin 500mg"],
        medical_history="History of hypertension and diabetes",
        physical_exam_findings="Chest wall tenderness, no obvious distress",
        assessment_notes="Possible cardiac event, requires further testing",
        care_plan="Order troponins, chest X-ray, cardiology consult"
    )
    assessment1 = create_assessment(store, assessment1_data)
    
    assessment2_data = AssessmentCreate(
        admission_id=admission2["id"],
        assessed_by=str(uuid.uuid4()),
        chief_complaint="Right lower quadrant abdominal pain",
        vital_signs={
            "blood_pressure": "140/80",
            "heart_rate": 105,
            "temperature": 101.2,
            "oxygen_saturation": 98,
            "respiratory_rate": 20
        },
        allergies=[],
        current_medications=[],
        medical_history="No significant past medical history",
        physical_exam_findings="McBurney's point tenderness, guarding",
        assessment_notes="Clinical presentation consistent with appendicitis",
        care_plan="NPO, IV fluids, surgery consult"
    )
    assessment2 = create_assessment(store, assessment2_data)
    
    # Create sample discharge plans
    discharge1_data = DischargePlanCreate(
        admission_id=admission3["id"],
        coordinator_id=str(uuid.uuid4()),
        discharge_destination="home",
        post_discharge_needs=["Physical therapy", "Home health aide"],
        medications_prescribed=["Oxycodone 5mg PRN pain", "Celecoxib 200mg daily"],
        follow_up_appointments="Orthopedic surgery follow-up in 2 weeks, Physical therapy evaluation in 1 week",
        discharge_instructions="Keep incision dry, ice for 20 minutes every 2 hours, elevate leg when sitting",
        planned_discharge_date=datetime.utcnow() + timedelta(days=3)
    )
    discharge1 = create_discharge_plan(store, discharge1_data)