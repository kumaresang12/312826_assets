import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from difflib import SequenceMatcher
from src.schemas import (
    PatientRequest, PatientUpdate, PatientVerificationRequest,
    AdmissionRequest, AdmissionUpdate,
    ClinicalAssessmentRequest, ClinicalAssessmentUpdate,
    DischargePlanRequest, DischargePlanUpdate
)
from src.database import get_store

# Collection keys
PATIENTS_COLLECTION = "patients"
ADMISSIONS_COLLECTION = "admissions"
CLINICAL_ASSESSMENTS_COLLECTION = "clinical_assessments"
DISCHARGE_PLANS_COLLECTION = "discharge_plans"

def _next_mrn(store: dict[str, Any]) -> str:
    """Generate next sequential MRN"""
    count = len(store[PATIENTS_COLLECTION])
    return f"PAT-{count + 1:05d}"

def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    """Get formatted patient name"""
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return "Unknown Patient"
    return f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip()

def _compute_admission_status(store: dict[str, Any], patient_id: str) -> str:
    """Compute admission status from active admissions"""
    admissions = [a for a in store[ADMISSIONS_COLLECTION].values() if a.get('patient_id') == patient_id]
    active_admissions = [a for a in admissions if a.get('status') == 'active']
    pending_discharge = [a for a in admissions if a.get('status') == 'pending_discharge']
    
    if active_admissions:
        return 'admitted'
    elif pending_discharge:
        return 'pending_discharge'
    else:
        return 'discharged'

# Patient functions
def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    mrn = _next_mrn(store)
    
    record = {
        "id": record_id,
        "mrn": mrn,
        **data.model_dump(),
        "admission_status": "discharged",
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if patient:
        # Compute current admission status
        patient = patient.copy()
        patient["admission_status"] = _compute_admission_status(store, patient_id)
    return patient

def get_patients(store: dict[str, Any], search: str = None, admission_status: str = None, 
                ward: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Add computed admission status to all patients
    for item in items:
        item["admission_status"] = _compute_admission_status(store, item["id"])
    
    # Search by name, MRN, or phone
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("mrn", "")).lower() or
            search_lower in str(i.get("phone", "")).lower()
        )]
    
    # Filter by admission status
    if admission_status:
        items = [i for i in items if i.get("admission_status") == admission_status]
    
    # Filter by ward (check patient's active admission ward)
    if ward:
        ward_patients = set()
        for admission in store[ADMISSIONS_COLLECTION].values():
            if admission.get("status") == "active" and admission.get("ward") == ward:
                ward_patients.add(admission.get("patient_id"))
        items = [i for i in items if i.get("id") in ward_patients]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    elif sort_by == "mrn":
        items.sort(key=lambda i: i.get("mrn", ""), reverse=reverse)
    elif sort_by == "admission_date":
        # Sort by most recent admission date
        def get_admission_date(patient):
            admissions = [a for a in store[ADMISSIONS_COLLECTION].values() 
                         if a.get("patient_id") == patient.get("id")]
            if admissions:
                return max(a.get("admission_date", datetime.min) for a in admissions)
            return datetime.min
        items.sort(key=get_admission_date, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "patients": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recompute admission status
    record["admission_status"] = _compute_admission_status(store, patient_id)
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[PATIENTS_COLLECTION]:
        return False
    
    # Check for active admissions
    active_admissions = [a for a in store[ADMISSIONS_COLLECTION].values()
                        if a.get("patient_id") == patient_id and a.get("status") == "active"]
    if active_admissions:
        return False  # Cannot delete patient with active admissions
    
    del store[PATIENTS_COLLECTION][patient_id]
    return True

def verify_patient_identity(store: dict[str, Any], data: PatientVerificationRequest) -> dict:
    """3-point identity verification using fuzzy matching"""
    patients = list(store[PATIENTS_COLLECTION].values())
    matches = []
    
    for patient in patients:
        score = 0
        checks = 0
        
        # Name matching (first + last)
        patient_name = f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip().lower()
        search_name = f"{data.first_name} {data.last_name}".strip().lower()
        name_similarity = SequenceMatcher(None, patient_name, search_name).ratio()
        if name_similarity > 0.8:
            score += name_similarity
        checks += 1
        
        # DOB exact match
        if patient.get("date_of_birth") == data.date_of_birth:
            score += 1
        checks += 1
        
        # Address fuzzy match
        patient_address = str(patient.get("address", "")).lower()
        search_address = data.address.lower()
        if patient_address and search_address:
            address_similarity = SequenceMatcher(None, patient_address, search_address).ratio()
            if address_similarity > 0.7:
                score += address_similarity
            checks += 1
        
        # Need at least 2 points to be a match
        verification_score = score / checks if checks > 0 else 0
        if verification_score >= 0.67:  # At least 2/3 match confidence
            patient_copy = patient.copy()
            patient_copy["admission_status"] = _compute_admission_status(store, patient["id"])
            matches.append(patient_copy)
    
    overall_score = len(matches) / max(1, len(patients)) if matches else 0
    return {
        "matches": matches,
        "verification_score": min(1.0, overall_score)
    }

# Admission functions
def create_admission(store: dict[str, Any], data: AdmissionRequest) -> dict:
    # Verify patient exists
    if data.patient_id not in store[PATIENTS_COLLECTION]:
        raise ValueError("Patient not found")
    
    # Check bed availability if specified
    if data.ward and data.bed_number:
        existing = [a for a in store[ADMISSIONS_COLLECTION].values()
                   if (a.get("ward") == data.ward and a.get("bed_number") == data.bed_number 
                       and a.get("status") == "active")]
        if existing:
            raise ValueError("Bed is already occupied")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip(),
        "patient_mrn": patient.get("mrn", ""),
        "admission_date": now,
        "status": "active",
        "discharge_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ADMISSIONS_COLLECTION][record_id] = record
    return record

def get_admission(store: dict[str, Any], admission_id: str) -> Optional[dict]:
    admission = store[ADMISSIONS_COLLECTION].get(admission_id)
    if admission:
        # Ensure patient details are current
        patient = store[PATIENTS_COLLECTION].get(admission["patient_id"])
        if patient:
            admission = admission.copy()
            admission["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip()
            admission["patient_mrn"] = patient.get("mrn", "")
    return admission

def get_admissions(store: dict[str, Any], status: str = None, ward: str = None, 
                  patient_id: str = None, sort_by: str = "admission_date", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ADMISSIONS_COLLECTION].values())
    
    # Refresh patient details for all admissions
    for item in items:
        patient = store[PATIENTS_COLLECTION].get(item["patient_id"])
        if patient:
            item["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip()
            item["patient_mrn"] = patient.get("mrn", "")
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by ward
    if ward:
        items = [i for i in items if i.get("ward") == ward]
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "patient_name":
        items.sort(key=lambda i: i.get("patient_name", "").lower(), reverse=reverse)
    elif sort_by == "bed_number":
        items.sort(key=lambda i: i.get("bed_number", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "admissions": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_admission(store: dict[str, Any], admission_id: str, data: AdmissionUpdate) -> Optional[dict]:
    record = store[ADMISSIONS_COLLECTION].get(admission_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    # Check bed conflicts if ward/bed is being updated
    if ("ward" in updates or "bed_number" in updates) and record.get("status") == "active":
        new_ward = updates.get("ward", record.get("ward"))
        new_bed = updates.get("bed_number", record.get("bed_number"))
        if new_ward and new_bed:
            existing = [a for a in store[ADMISSIONS_COLLECTION].values()
                       if (a.get("id") != admission_id and a.get("ward") == new_ward 
                           and a.get("bed_number") == new_bed and a.get("status") == "active")]
            if existing:
                raise ValueError("Bed is already occupied")
    
    for field, value in updates.items():
        if field != "patient_id":  # Don't allow patient_id changes
            record[field] = value
    
    # Auto-set discharge date when status changes to discharged
    if updates.get("status") == "discharged" and record.get("discharge_date") is None:
        record["discharge_date"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Refresh patient details
    patient = store[PATIENTS_COLLECTION].get(record["patient_id"])
    if patient:
        record["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip()
        record["patient_mrn"] = patient.get("mrn", "")
    
    return record

# Clinical Assessment functions
def create_clinical_assessment(store: dict[str, Any], data: ClinicalAssessmentRequest) -> dict:
    # Verify patient exists
    if data.patient_id not in store[PATIENTS_COLLECTION]:
        raise ValueError("Patient not found")
    
    # Verify admission exists if specified
    if data.admission_id and data.admission_id not in store[ADMISSIONS_COLLECTION]:
        raise ValueError("Admission not found")
    
    # Validate vital signs
    if data.temperature is not None and (data.temperature <= 0 or data.temperature > 150):
        raise ValueError("Invalid temperature")
    if data.heart_rate is not None and (data.heart_rate <= 0 or data.heart_rate >= 300):
        raise ValueError("Invalid heart rate")
    if data.oxygen_saturation is not None and (data.oxygen_saturation < 0 or data.oxygen_saturation > 100):
        raise ValueError("Invalid oxygen saturation")
    
    # Validate allergy constraints
    if data.no_known_allergies and data.allergies:
        raise ValueError("Cannot have allergies if no_known_allergies is true")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name = _get_patient_name(store, data.patient_id)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": patient_name,
        "assessment_date": now,
        "assessed_by": "Dr. System User",  # Would come from session in real app
        "created_at": now,
        "updated_at": now,
    }
    store[CLINICAL_ASSESSMENTS_COLLECTION][record_id] = record
    return record

def get_clinical_assessment(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    assessment = store[CLINICAL_ASSESSMENTS_COLLECTION].get(assessment_id)
    if assessment:
        # Refresh patient name
        assessment = assessment.copy()
        assessment["patient_name"] = _get_patient_name(store, assessment["patient_id"])
    return assessment

def get_clinical_assessments(store: dict[str, Any], patient_id: str = None, admission_id: str = None,
                           assessment_type: str = None, sort_by: str = "created_at", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLINICAL_ASSESSMENTS_COLLECTION].values())
    
    # Refresh patient names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by admission_id
    if admission_id:
        items = [i for i in items if i.get("admission_id") == admission_id]
    
    # Filter by assessment_type
    if assessment_type:
        items = [i for i in items if i.get("assessment_type") == assessment_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "assessment_date":
        items.sort(key=lambda i: i.get("assessment_date") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "assessments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_clinical_assessment(store: dict[str, Any], assessment_id: str, data: ClinicalAssessmentUpdate) -> Optional[dict]:
    record = store[CLINICAL_ASSESSMENTS_COLLECTION].get(assessment_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    # Validate vital signs if being updated
    if "temperature" in updates and updates["temperature"] is not None:
        if updates["temperature"] <= 0 or updates["temperature"] > 150:
            raise ValueError("Invalid temperature")
    if "heart_rate" in updates and updates["heart_rate"] is not None:
        if updates["heart_rate"] <= 0 or updates["heart_rate"] >= 300:
            raise ValueError("Invalid heart rate")
    if "oxygen_saturation" in updates and updates["oxygen_saturation"] is not None:
        if updates["oxygen_saturation"] < 0 or updates["oxygen_saturation"] > 100:
            raise ValueError("Invalid oxygen saturation")
    
    # Validate allergy constraints
    no_known_allergies = updates.get("no_known_allergies", record.get("no_known_allergies"))
    allergies = updates.get("allergies", record.get("allergies"))
    if no_known_allergies and allergies:
        raise ValueError("Cannot have allergies if no_known_allergies is true")
    
    for field, value in updates.items():
        if field not in ["assessment_date", "assessed_by"]:  # These are immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Refresh patient name
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    
    return record

# Discharge Plan functions
def create_discharge_plan(store: dict[str, Any], data: DischargePlanRequest) -> dict:
    # Verify patient exists
    if data.patient_id not in store[PATIENTS_COLLECTION]:
        raise ValueError("Patient not found")
    
    # Verify admission exists if specified
    if data.admission_id and data.admission_id not in store[ADMISSIONS_COLLECTION]:
        raise ValueError("Admission not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name = _get_patient_name(store, data.patient_id)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": patient_name,
        "status": "draft",
        "created_by": "Dr. System User",  # Would come from session in real app
        "created_at": now,
        "updated_at": now,
    }
    store[DISCHARGE_PLANS_COLLECTION][record_id] = record
    return record

def get_discharge_plan(store: dict[str, Any], plan_id: str) -> Optional[dict]:
    plan = store[DISCHARGE_PLANS_COLLECTION].get(plan_id)
    if plan:
        # Refresh patient name
        plan = plan.copy()
        plan["patient_name"] = _get_patient_name(store, plan["patient_id"])
    return plan

def get_discharge_plans(store: dict[str, Any], patient_id: str = None, status: str = None,
                       sort_by: str = "created_at", order: str = "desc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DISCHARGE_PLANS_COLLECTION].values())
    
    # Refresh patient names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "target_discharge_date":
        items.sort(key=lambda i: i.get("target_discharge_date") or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "discharge_plans": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_discharge_plan(store: dict[str, Any], plan_id: str, data: DischargePlanUpdate) -> Optional[dict]:
    record = store[DISCHARGE_PLANS_COLLECTION].get(plan_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    # Validate status transitions
    if "status" in updates:
        current_status = record.get("status")
        new_status = updates["status"]
        valid_transitions = {
            "draft": ["in_progress"],
            "in_progress": ["ready"],
            "ready": ["completed"],
            "completed": []
        }
        if new_status not in valid_transitions.get(current_status, []):
            raise ValueError(f"Invalid status transition from {current_status} to {new_status}")
    
    for field, value in updates.items():
        if field != "created_by":  # created_by is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Refresh patient name
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Only seed if patients collection is empty
    if store[PATIENTS_COLLECTION]:
        return
    
    from datetime import date
    
    # Create sample patients
    patients_data = [
        {
            "first_name": "Sarah", "last_name": "Johnson", "date_of_birth": date(1985, 3, 15),
            "gender": "female", "phone": "555-0123", "email": "sarah.johnson@email.com",
            "address": "123 Main St, Springfield, IL 62701",
            "emergency_contact_name": "Michael Johnson", "emergency_contact_phone": "555-0124",
            "insurance_provider": "Blue Cross Blue Shield", "insurance_policy_number": "BC123456789"
        },
        {
            "first_name": "Robert", "last_name": "Martinez", "date_of_birth": date(1972, 8, 22),
            "gender": "male", "phone": "555-0125", "email": "robert.martinez@email.com",
            "address": "456 Oak Ave, Springfield, IL 62702",
            "emergency_contact_name": "Maria Martinez", "emergency_contact_phone": "555-0126",
            "insurance_provider": "Aetna", "insurance_policy_number": "AET987654321"
        },
        {
            "first_name": "Emily", "last_name": "Chen", "date_of_birth": date(1990, 12, 5),
            "gender": "female", "phone": "555-0127", "email": "emily.chen@email.com",
            "address": "789 Pine Dr, Springfield, IL 62703",
            "emergency_contact_name": "David Chen", "emergency_contact_phone": "555-0128",
            "insurance_provider": "UnitedHealth", "insurance_policy_number": "UH555123456"
        },
        {
            "first_name": "James", "last_name": "Wilson", "date_of_birth": date(1958, 6, 10),
            "gender": "male", "phone": "555-0129", "email": "james.wilson@email.com",
            "address": "321 Elm St, Springfield, IL 62704",
            "emergency_contact_name": "Dorothy Wilson", "emergency_contact_phone": "555-0130",
            "insurance_provider": "Medicare", "insurance_policy_number": "MED789456123"
        },
        {
            "first_name": "Lisa", "last_name": "Thompson", "date_of_birth": date(1995, 1, 28),
            "gender": "female", "phone": "555-0131", "email": "lisa.thompson@email.com",
            "address": "654 Maple Ln, Springfield, IL 62705",
            "emergency_contact_name": "John Thompson", "emergency_contact_phone": "555-0132",
            "insurance_provider": "Cigna", "insurance_policy_number": "CIG321654987"
        }
    ]
    
    created_patients = []
    for patient_data in patients_data:
        from src.schemas import PatientRequest
        patient_req = PatientRequest(**patient_data)
        patient = create_patient(store, patient_req)
        created_patients.append(patient)
    
    # Create sample admissions
    admission_data = [
        {
            "patient_id": created_patients[0]["id"], "admission_source": "emergency_room",
            "chief_complaint": "Chest pain and shortness of breath", "attending_physician": "Dr. Anderson",
            "ward": "Cardiology", "bed_number": "C-101", "admission_notes": "Patient presents with acute chest pain"
        },
        {
            "patient_id": created_patients[1]["id"], "admission_source": "physician_referral",
            "chief_complaint": "Abdominal pain", "attending_physician": "Dr. Brown",
            "ward": "General Medicine", "bed_number": "GM-205", "admission_notes": "Referred by primary care physician"
        },
        {
            "patient_id": created_patients[3]["id"], "admission_source": "transfer",
            "chief_complaint": "Hip fracture", "attending_physician": "Dr. Davis",
            "ward": "Orthopedics", "bed_number": "O-303", "admission_notes": "Transfer from regional hospital"
        }
    ]
    
    created_admissions = []
    for admission in admission_data:
        from src.schemas import AdmissionRequest
        admission_req = AdmissionRequest(**admission)
        created_admission = create_admission(store, admission_req)
        created_admissions.append(created_admission)
    
    # Create sample clinical assessments
    assessment_data = [
        {
            "patient_id": created_patients[0]["id"], "admission_id": created_admissions[0]["id"],
            "assessment_type": "initial", "temperature": 98.6, "heart_rate": 85,
            "blood_pressure_systolic": 130, "blood_pressure_diastolic": 80,
            "respiratory_rate": 18, "oxygen_saturation": 98, "allergies": ["Penicillin"],
            "no_known_allergies": False, "current_medications": ["Aspirin 81mg", "Lisinopril 10mg"],
            "medical_history": "History of hypertension", "mobility_status": "independent",
            "fall_risk_score": 2, "assessment_notes": "Patient stable on admission"
        },
        {
            "patient_id": created_patients[1]["id"], "admission_id": created_admissions[1]["id"],
            "assessment_type": "initial", "temperature": 99.2, "heart_rate": 92,
            "blood_pressure_systolic": 140, "blood_pressure_diastolic": 85,
            "respiratory_rate": 20, "oxygen_saturation": 96, "allergies": [],
            "no_known_allergies": True, "current_medications": ["Metformin 500mg"],
            "medical_history": "Type 2 diabetes", "mobility_status": "assistance_needed",
            "fall_risk_score": 4, "assessment_notes": "Patient reports pain level 7/10"
        }
    ]
    
    for assessment in assessment_data:
        from src.schemas import ClinicalAssessmentRequest
        assessment_req = ClinicalAssessmentRequest(**assessment)
        create_clinical_assessment(store, assessment_req)
    
    # Create sample discharge plans
    plan_data = [
        {
            "patient_id": created_patients[2]["id"], "discharge_destination": "home",
            "target_discharge_date": date.today() + timedelta(days=2),
            "discharge_barriers": ["Pain management"], "post_discharge_needs": ["Home health nursing"],
            "discharge_medications": ["Ibuprofen 600mg", "Physical therapy"],
            "follow_up_appointments": ["Orthopedic clinic in 2 weeks"],
            "discharge_instructions": "Rest, ice, elevation. No weight bearing for 6 weeks.",
            "transportation_arranged": True, "equipment_needed": ["Crutches", "Walker"],
            "plan_notes": "Patient doing well, ready for discharge with home support"
        },
        {
            "patient_id": created_patients[4]["id"], "discharge_destination": "skilled_nursing",
            "target_discharge_date": date.today() + timedelta(days=5),
            "discharge_barriers": ["Insurance approval"], "post_discharge_needs": ["Physical therapy"],
            "discharge_medications": ["Warfarin 5mg"], "follow_up_appointments": ["Cardiology in 1 month"],
            "discharge_instructions": "Continue anticoagulation therapy",
            "transportation_arranged": False, "equipment_needed": [],
            "plan_notes": "Awaiting skilled nursing facility placement"
        }
    ]
    
    for plan in plan_data:
        from src.schemas import DischargePlanRequest
        plan_req = DischargePlanRequest(**plan)
        create_discharge_plan(store, plan_req)