import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    PatientRequest, MedicationRequest, AdministrationRequest, LabResultRequest
)
from src.database import get_store

PATIENTS_COLLECTION = "patients"
MEDICATIONS_COLLECTION = "medications"
ADMINISTRATIONS_COLLECTION = "administrations"
LAB_RESULTS_COLLECTION = "lab_results"
AUDIT_LOGS_COLLECTION = "audit_logs"

# Patient functions
def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    # Check MRN uniqueness
    for patient in store[PATIENTS_COLLECTION].values():
        if patient.get("mrn") == data.mrn:
            raise ValueError("MRN already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    
    # Create audit log
    create_audit_log(store, "create", "patient", record_id, record)
    
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if patient:
        create_audit_log(store, "read", "patient", patient_id, None)
    return patient

def get_patients(store: dict[str, Any], search: str = None, status: str = None, 
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search filter - check first_name, last_name, and mrn
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in i.get("first_name", "").lower() or
               search_lower in i.get("last_name", "").lower() or
               search_lower in i.get("mrn", "").lower()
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
        "patients": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_patient(store: dict[str, Any], patient_id: str, data: PatientRequest) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    # Check MRN uniqueness if changing
    if data.mrn != record.get("mrn"):
        for other_patient in store[PATIENTS_COLLECTION].values():
            if other_patient.get("id") != patient_id and other_patient.get("mrn") == data.mrn:
                raise ValueError("MRN already exists")
    
    # Update record
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, "update", "patient", patient_id, data.model_dump())
    
    return record

# Medication functions
def create_medication(store: dict[str, Any], data: MedicationRequest) -> dict:
    # Check barcode uniqueness if provided
    if data.barcode:
        for med in store[MEDICATIONS_COLLECTION].values():
            if med.get("barcode") == data.barcode:
                raise ValueError("Barcode already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    # Convert Decimal to float for JSON serialization
    record["dosage"] = float(record["dosage"])
    store[MEDICATIONS_COLLECTION][record_id] = record
    
    create_audit_log(store, "create", "medication", record_id, record)
    
    return record

def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    medication = store[MEDICATIONS_COLLECTION].get(medication_id)
    if medication:
        create_audit_log(store, "read", "medication", medication_id, None)
    return medication

def get_medications(store: dict[str, Any], search: str = None, category: str = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MEDICATIONS_COLLECTION].values())
    
    # Search filter - check name and generic_name
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() or
               search_lower in i.get("generic_name", "").lower()
        ]
    
    # Category filter
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "medications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_medication(store: dict[str, Any], medication_id: str, data: MedicationRequest) -> Optional[dict]:
    record = store[MEDICATIONS_COLLECTION].get(medication_id)
    if not record:
        return None
    
    # Check barcode uniqueness if changing
    if data.barcode and data.barcode != record.get("barcode"):
        for other_med in store[MEDICATIONS_COLLECTION].values():
            if other_med.get("id") != medication_id and other_med.get("barcode") == data.barcode:
                raise ValueError("Barcode already exists")
    
    # Update record
    update_data = data.model_dump()
    update_data["dosage"] = float(update_data["dosage"])  # Convert Decimal to float
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, "update", "medication", medication_id, update_data)
    
    return record

# Administration functions
def create_administration(store: dict[str, Any], data: AdministrationRequest) -> dict:
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    # Validate medication exists
    if not store[MEDICATIONS_COLLECTION].get(data.medication_id):
        raise ValueError("Medication not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "administered_time": None,
        "administered_by": None,
        "created_at": now,
        "updated_at": now,
    }
    # Convert Decimal to float
    record["dosage"] = float(record["dosage"])
    store[ADMINISTRATIONS_COLLECTION][record_id] = record
    
    # Add computed fields
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    medication = store[MEDICATIONS_COLLECTION][data.medication_id]
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    record["medication_name"] = medication["name"]
    
    create_audit_log(store, "create", "administration", record_id, record)
    
    return record

def get_administration(store: dict[str, Any], administration_id: str) -> Optional[dict]:
    admin = store[ADMINISTRATIONS_COLLECTION].get(administration_id)
    if not admin:
        return None
    
    # Add computed fields
    patient = store[PATIENTS_COLLECTION].get(admin["patient_id"])
    medication = store[MEDICATIONS_COLLECTION].get(admin["medication_id"])
    
    if patient:
        admin["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    if medication:
        admin["medication_name"] = medication["name"]
    
    create_audit_log(store, "read", "administration", administration_id, None)
    
    return admin

def get_administrations(store: dict[str, Any], patient_id: str = None, status: str = None,
                       date_from: date = None, date_to: date = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ADMINISTRATIONS_COLLECTION].values())
    
    # Add computed fields to all items
    for item in items:
        patient = store[PATIENTS_COLLECTION].get(item["patient_id"])
        medication = store[MEDICATIONS_COLLECTION].get(item["medication_id"])
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        if medication:
            item["medication_name"] = medication["name"]
    
    # Patient filter
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Date range filter
    if date_from:
        items = [i for i in items if i.get("scheduled_time") and 
                datetime.fromisoformat(i["scheduled_time"].replace("Z", "+00:00")).date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_time") and 
                datetime.fromisoformat(i["scheduled_time"].replace("Z", "+00:00")).date() <= date_to]
    
    # Sort by scheduled_time desc
    items.sort(key=lambda i: i.get("scheduled_time") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "administrations": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_administration(store: dict[str, Any], administration_id: str, data: AdministrationRequest) -> Optional[dict]:
    record = store[ADMINISTRATIONS_COLLECTION].get(administration_id)
    if not record:
        return None
    
    # Validate patient exists if changing
    if data.patient_id != record.get("patient_id") and not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    # Validate medication exists if changing
    if data.medication_id != record.get("medication_id") and not store[MEDICATIONS_COLLECTION].get(data.medication_id):
        raise ValueError("Medication not found")
    
    # Update record
    update_data = data.model_dump()
    update_data["dosage"] = float(update_data["dosage"])
    
    for field, value in update_data.items():
        record[field] = value
    
    # Set administered_time when status changes to administered
    if data.status == "administered" and record.get("status") != "administered":
        record["administered_time"] = datetime.utcnow()
        record["administered_by"] = "System User"  # Would normally come from auth context
    
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    patient = store[PATIENTS_COLLECTION].get(data.patient_id)
    medication = store[MEDICATIONS_COLLECTION].get(data.medication_id)
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    if medication:
        record["medication_name"] = medication["name"]
    
    create_audit_log(store, "update", "administration", administration_id, update_data)
    
    return record

# Lab Result functions
def create_lab_result(store: dict[str, Any], data: LabResultRequest) -> dict:
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "ordered_by": "Dr. System",  # Would normally come from auth context
        "completed_at": now if data.status in ["completed", "critical"] else None,
        "created_at": now,
        "updated_at": now,
    }
    store[LAB_RESULTS_COLLECTION][record_id] = record
    
    # Add computed field
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    create_audit_log(store, "create", "lab_result", record_id, record)
    
    return record

def get_lab_result(store: dict[str, Any], lab_result_id: str) -> Optional[dict]:
    result = store[LAB_RESULTS_COLLECTION].get(lab_result_id)
    if not result:
        return None
    
    # Add computed field
    patient = store[PATIENTS_COLLECTION].get(result["patient_id"])
    if patient:
        result["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    create_audit_log(store, "read", "lab_result", lab_result_id, None)
    
    return result

def get_lab_results(store: dict[str, Any], patient_id: str = None, test_type: str = None,
                   status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LAB_RESULTS_COLLECTION].values())
    
    # Add computed fields to all items
    for item in items:
        patient = store[PATIENTS_COLLECTION].get(item["patient_id"])
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    # Patient filter
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Test type filter
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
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
        "lab_results": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_lab_result(store: dict[str, Any], lab_result_id: str, data: LabResultRequest) -> Optional[dict]:
    record = store[LAB_RESULTS_COLLECTION].get(lab_result_id)
    if not record:
        return None
    
    # Validate patient exists if changing
    if data.patient_id != record.get("patient_id") and not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    # Update record
    for field, value in data.model_dump().items():
        record[field] = value
    
    # Set completed_at when status changes to completed or critical
    if data.status in ["completed", "critical"] and record.get("status") not in ["completed", "critical"]:
        record["completed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Update computed field
    patient = store[PATIENTS_COLLECTION].get(data.patient_id)
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    create_audit_log(store, "update", "lab_result", lab_result_id, data.model_dump())
    
    return record

# Audit Log functions
def create_audit_log(store: dict[str, Any], action_type: str, resource_type: str, 
                    resource_id: str = None, details: dict = None) -> dict:
    """Create an audit log entry."""
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": "system",  # Would normally come from auth context
        "user_name": "System User",
        "action_type": action_type,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "ip_address": "127.0.0.1",
        "user_agent": "Hospital Management System",
        "details": details,
        "timestamp": datetime.utcnow(),
    }
    store[AUDIT_LOGS_COLLECTION][record_id] = record
    return record

def get_audit_logs(store: dict[str, Any], action_type: str = None, resource_type: str = None,
                  user_id: str = None, date_from: date = None, date_to: date = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    
    # Action type filter
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    
    # Resource type filter
    if resource_type:
        items = [i for i in items if i.get("resource_type") == resource_type]
    
    # User ID filter
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    # Date range filter
    if date_from:
        items = [i for i in items if i.get("timestamp") and 
                i["timestamp"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("timestamp") and 
                i["timestamp"].date() <= date_to]
    
    # Sort by timestamp desc
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "audit_logs": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[PATIENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample patients
    from src.schemas import PatientRequest
    
    patients_data = [
        PatientRequest(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1980, 5, 15),
            mrn="MRN-001",
            phone="555-0123",
            email="john.smith@email.com",
            address="123 Main St, Springfield, IL",
            emergency_contact="Jane Smith (spouse) - 555-0124",
            insurance_info="Blue Cross Blue Shield - Policy #12345",
            status="active"
        ),
        PatientRequest(
            first_name="Sarah",
            last_name="Johnson",
            date_of_birth=date(1975, 8, 22),
            mrn="MRN-002",
            phone="555-0234",
            email="sarah.johnson@email.com",
            address="456 Oak Ave, Springfield, IL",
            emergency_contact="Mike Johnson (husband) - 555-0235",
            insurance_info="Aetna - Policy #67890",
            status="active"
        ),
        PatientRequest(
            first_name="Robert",
            last_name="Davis",
            date_of_birth=date(1965, 12, 3),
            mrn="MRN-003",
            phone="555-0345",
            email="robert.davis@email.com",
            address="789 Pine St, Springfield, IL",
            emergency_contact="Mary Davis (wife) - 555-0346",
            insurance_info="Medicare - ID #98765",
            status="discharged"
        )
    ]
    
    for patient_data in patients_data:
        create_patient(store, patient_data)
    
    # Create sample medications
    from src.schemas import MedicationRequest
    
    medications_data = [
        MedicationRequest(
            name="Tylenol",
            generic_name="Acetaminophen",
            dosage=Decimal("500"),
            unit="mg",
            category="Analgesic",
            contraindications="Liver disease, alcohol use",
            side_effects="Nausea, liver toxicity (rare)",
            barcode="BAR-001"
        ),
        MedicationRequest(
            name="Lisinopril",
            generic_name="Lisinopril",
            dosage=Decimal("10"),
            unit="mg",
            category="ACE Inhibitor",
            contraindications="Pregnancy, angioedema history",
            side_effects="Dry cough, hyperkalemia, hypotension",
            barcode="BAR-002"
        ),
        MedicationRequest(
            name="Metformin",
            generic_name="Metformin HCl",
            dosage=Decimal("500"),
            unit="mg",
            category="Antidiabetic",
            contraindications="Kidney disease, metabolic acidosis",
            side_effects="GI upset, lactic acidosis (rare)",
            barcode="BAR-003"
        )
    ]
    
    for med_data in medications_data:
        create_medication(store, med_data)
    
    # Create sample administrations
    from src.schemas import AdministrationRequest
    
    patient_ids = list(store[PATIENTS_COLLECTION].keys())
    medication_ids = list(store[MEDICATIONS_COLLECTION].keys())
    
    if patient_ids and medication_ids:
        administrations_data = [
            AdministrationRequest(
                patient_id=patient_ids[0],
                medication_id=medication_ids[0],
                dosage=Decimal("500"),
                scheduled_time=datetime.utcnow() + timedelta(hours=2),
                route="Oral",
                notes="Take with food",
                status="scheduled"
            ),
            AdministrationRequest(
                patient_id=patient_ids[1],
                medication_id=medication_ids[1],
                dosage=Decimal("10"),
                scheduled_time=datetime.utcnow() + timedelta(hours=6),
                route="Oral",
                notes="Monitor blood pressure",
                status="scheduled"
            ),
            AdministrationRequest(
                patient_id=patient_ids[0],
                medication_id=medication_ids[0],
                dosage=Decimal("500"),
                scheduled_time=datetime.utcnow() - timedelta(hours=4),
                route="Oral",
                notes="Administered with breakfast",
                status="administered"
            )
        ]
        
        for admin_data in administrations_data:
            create_administration(store, admin_data)
    
    # Create sample lab results
    from src.schemas import LabResultRequest
    
    if patient_ids:
        lab_results_data = [
            LabResultRequest(
                patient_id=patient_ids[0],
                test_type="Blood Chemistry",
                test_name="Complete Metabolic Panel",
                result_value="Normal",
                reference_range="Various",
                unit="mg/dL",
                status="completed",
                notes="All values within normal limits",
                specimen_id="SPEC-001"
            ),
            LabResultRequest(
                patient_id=patient_ids[1],
                test_type="Hematology",
                test_name="Complete Blood Count",
                result_value="WBC: 7.5, RBC: 4.2, Hgb: 12.5",
                reference_range="WBC: 4.5-11.0, RBC: 3.5-5.0, Hgb: 12-16",
                unit="K/uL, M/uL, g/dL",
                status="completed",
                notes="Normal blood count",
                specimen_id="SPEC-002"
            ),
            LabResultRequest(
                patient_id=patient_ids[2],
                test_type="Blood Chemistry",
                test_name="Glucose",
                result_value="95",
                reference_range="70-100",
                unit="mg/dL",
                status="critical",
                notes="Borderline high glucose",
                specimen_id="SPEC-003"
            )
        ]
        
        for lab_data in lab_results_data:
            create_lab_result(store, lab_data)