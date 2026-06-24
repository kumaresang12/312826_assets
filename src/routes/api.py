from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import datetime

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PaginatedPatientResponse,
    DepartmentCreate, DepartmentUpdate, DepartmentResponse, PaginatedDepartmentResponse,
    StaffCreate, StaffUpdate, StaffResponse, PaginatedStaffResponse,
    ClinicalNoteCreate, ClinicalNoteUpdate, ClinicalNoteResponse, PaginatedClinicalNoteResponse,
    TaskCreate, TaskUpdate, TaskStatusUpdate, TaskResponse, PaginatedTaskResponse,
    MedicationCreate, MedicationUpdate, MedicationResponse, PaginatedMedicationResponse,
    MedicationAdministrationCreate, MedicationAdministrationUpdate, MedicationAdministrationResponse,
    PaginatedMedicationAdministrationResponse, DashboardSummary
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# ========== DEPARTMENT ROUTES ==========
@router.get("/departments", response_model=PaginatedDepartmentResponse)
def get_departments(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_departments(store, search=search, is_active=is_active, page=page, page_size=page_size)


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(body: DepartmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_department(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Department name or code already exists")
    return result


@router.get("/departments/{department_id}", response_model=DepartmentResponse)
def get_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_department(store, department_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.put("/departments/{department_id}", response_model=DepartmentResponse)
def update_department(department_id: str, body: DepartmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_department(store, department_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Department name or code already exists")
    return result


@router.delete("/departments/{department_id}", status_code=204)
def delete_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_department(store, department_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Department not found")
    if result == "has_references":
        raise HTTPException(status_code=400, detail="Cannot delete department with assigned patients or staff")
    return None


# ========== STAFF ROUTES ==========
@router.get("/staff", response_model=PaginatedStaffResponse)
def get_staff(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_staff_list(store, search=search, role=role, department_id=department_id,
                               is_active=is_active, page=page, page_size=page_size)


@router.post("/staff", response_model=StaffResponse, status_code=201)
def create_staff(body: StaffCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_staff(store, body)
    if result == "department_not_found":
        raise HTTPException(status_code=400, detail="Department not found")
    if result == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/staff/{staff_id}", response_model=StaffResponse)
def get_staff_member(staff_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_staff_member(store, staff_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Staff member not found")
    return result


@router.put("/staff/{staff_id}", response_model=StaffResponse)
def update_staff(staff_id: str, body: StaffUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_staff(store, staff_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Staff member not found")
    if result == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    if result == "department_not_found":
        raise HTTPException(status_code=400, detail="Department not found")
    return result


@router.delete("/staff/{staff_id}", status_code=204)
def delete_staff(staff_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_staff(store, staff_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Staff member not found")
    if result == "has_references":
        raise HTTPException(status_code=400, detail="Cannot delete staff with assigned tasks or patients")
    return None


# ========== PATIENT ROUTES ==========
@router.get("/patients", response_model=PaginatedPatientResponse)
def get_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    assigned_doctor_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, status=status, department_id=department_id,
                             assigned_doctor_id=assigned_doctor_id, sort_by=sort_by, order=order,
                             page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_patient(store, body)
    if result == "department_not_found":
        raise HTTPException(status_code=400, detail="Department not found")
    if result == "doctor_not_found":
        raise HTTPException(status_code=400, detail="Assigned doctor not found")
    if result == "doctor_invalid_role":
        raise HTTPException(status_code=400, detail="Assigned staff member is not a doctor")
    return result


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_patient(store, patient_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_patient(store, patient_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    if result == "department_not_found":
        raise HTTPException(status_code=400, detail="Department not found")
    if result == "doctor_not_found":
        raise HTTPException(status_code=400, detail="Assigned doctor not found")
    if result == "doctor_invalid_role":
        raise HTTPException(status_code=400, detail="Assigned staff member is not a doctor")
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# ========== CLINICAL NOTE ROUTES ==========
@router.get("/clinical-notes", response_model=PaginatedClinicalNoteResponse)
def get_clinical_notes(
    patient_id: Optional[str] = Query(default=None),
    author_id: Optional[str] = Query(default=None),
    note_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clinical_notes(store, patient_id=patient_id, author_id=author_id,
                                   note_type=note_type, search=search, sort_by=sort_by,
                                   order=order, page=page, page_size=page_size)


@router.post("/clinical-notes", response_model=ClinicalNoteResponse, status_code=201)
def create_clinical_note(body: ClinicalNoteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_clinical_note(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=400, detail="Patient not found")
    return result


@router.get("/clinical-notes/{note_id}", response_model=ClinicalNoteResponse)
def get_clinical_note(note_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_clinical_note(store, note_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Clinical note not found")
    return result


@router.put("/clinical-notes/{note_id}", response_model=ClinicalNoteResponse)
def update_clinical_note(note_id: str, body: ClinicalNoteUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_clinical_note(store, note_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Clinical note not found")
    return result


@router.delete("/clinical-notes/{note_id}", status_code=204)
def delete_clinical_note(note_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_clinical_note(store, note_id)
    if not result:
        raise HTTPException(status_code=404, detail="Clinical note not found")
    return None


# ========== TASK ROUTES ==========
@router.get("/tasks", response_model=PaginatedTaskResponse)
def get_tasks(
    patient_id: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    created_by_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(store, patient_id=patient_id, assigned_to_id=assigned_to_id,
                          created_by_id=created_by_id, status=status, priority=priority,
                          search=search, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=400, detail="Patient not found")
    if result == "assigned_to_not_found":
        raise HTTPException(status_code=400, detail="Assigned staff member not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "assigned_to_not_found":
        raise HTTPException(status_code=400, detail="Assigned staff member not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def update_task_status(task_id: str, body: TaskStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task_status(store, task_id, body.status)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# ========== MEDICATION ROUTES ==========
@router.get("/medications", response_model=PaginatedMedicationResponse)
def get_medications(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medications(store, patient_id=patient_id, status=status, search=search,
                                page=page, page_size=page_size)


@router.post("/medications", response_model=MedicationResponse, status_code=201)
def create_medication(body: MedicationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_medication(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=400, detail="Patient not found")
    return result


@router.get("/medications/{medication_id}", response_model=MedicationResponse)
def get_medication(medication_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_medication(store, medication_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication not found")
    return result


@router.put("/medications/{medication_id}", response_model=MedicationResponse)
def update_medication(medication_id: str, body: MedicationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_medication(store, medication_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication not found")
    return result


@router.delete("/medications/{medication_id}", status_code=204)
def delete_medication(medication_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_medication(store, medication_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medication not found")
    return None


# ========== MEDICATION ADMINISTRATION ROUTES ==========
@router.get("/medication-administrations", response_model=PaginatedMedicationAdministrationResponse)
def get_medication_administrations(
    medication_id: Optional[str] = Query(default=None),
    patient_id: Optional[str] = Query(default=None),
    administered_by_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    scheduled_from: Optional[datetime] = Query(default=None),
    scheduled_to: Optional[datetime] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medication_administrations(store, medication_id=medication_id, patient_id=patient_id,
                                               administered_by_id=administered_by_id, status=status,
                                               scheduled_from=scheduled_from, scheduled_to=scheduled_to,
                                               page=page, page_size=page_size)


@router.post("/medication-administrations", response_model=MedicationAdministrationResponse, status_code=201)
def create_medication_administration(body: MedicationAdministrationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_medication_administration(store, body)
    if result == "medication_not_found":
        raise HTTPException(status_code=400, detail="Medication not found")
    if result == "medication_not_active":
        raise HTTPException(status_code=400, detail="Medication is not active")
    return result


@router.get("/medication-administrations/{administration_id}", response_model=MedicationAdministrationResponse)
def get_medication_administration(administration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_medication_administration(store, administration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication administration not found")
    return result


@router.put("/medication-administrations/{administration_id}", response_model=MedicationAdministrationResponse)
def update_medication_administration(administration_id: str, body: MedicationAdministrationUpdate,
                                     store: dict[str, Any] = Depends(get_store)):
    result = core.update_medication_administration(store, administration_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication administration not found")
    return result


# ========== DASHBOARD ROUTES ==========
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    department_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store, department_id=department_id)