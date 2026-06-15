import uuid
import json
import base64
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    TenantCreate, TenantUpdate,
    UserCreate, UserUpdate,
    StudentCreate, StudentUpdate,
    DocumentCreate,
    ProgramCreate, ProgramUpdate,
    CohortCreate, CohortUpdate,
    CourseCreate, CourseUpdate,
    SessionCreate, SessionUpdate,
    AttendanceCreate, AttendanceUpdate,
    LeaveRequestCreate, LeaveRequestUpdate,
    BiometricDeviceCreate, BiometricDeviceUpdate,
    LocationCreate, LocationUpdate,
    DashboardWidgetCreate, DashboardWidgetUpdate,
    ReportCreate,
    ReportScheduleCreate, ReportScheduleUpdate,
    SystemSettingsUpdate,
    QRCheckInRequest, BiometricCheckInRequest, BulkAttendanceRequest,
    DuplicateCheckRequest,
)


# ==================== TENANT SERVICES ====================
def create_tenant(store: dict[str, Any], data: TenantCreate) -> dict:
    # Check unique code
    for t in store["tenants"].values():
        if t["code"] == data.code:
            raise HTTPException(status_code=400, detail="Tenant code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["tenants"][record_id] = record
    
    # Initialize default system settings for this tenant
    settings_id = str(uuid.uuid4())
    store["system_settings"][settings_id] = {
        "id": settings_id,
        "tenant_id": record_id,
        "late_threshold_minutes": 15,
        "absence_alert_threshold": 3,
        "qr_code_expiry_minutes": 5,
        "allow_manual_attendance": True,
        "require_location_verification": False,
        "default_session_duration_minutes": 60,
        "attendance_reminder_enabled": True,
        "attendance_reminder_minutes_before": 15,
        "created_at": now,
        "updated_at": now,
    }
    
    return record


def get_tenant(store: dict[str, Any], tenant_id: str) -> Optional[dict]:
    return store["tenants"].get(tenant_id)


def get_tenants(store: dict[str, Any], search: str = None, status: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["tenants"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or 
                 search_lower in i.get("code", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def update_tenant(store: dict[str, Any], tenant_id: str, data: TenantUpdate) -> Optional[dict]:
    record = store["tenants"].get(tenant_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "code":  # code is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_tenant(store: dict[str, Any], tenant_id: str) -> bool:
    if tenant_id not in store["tenants"]:
        return False
    del store["tenants"][tenant_id]
    return True


# ==================== USER SERVICES ====================
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Validate tenant exists
    if data.tenant_id not in store["tenants"]:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Check unique email
    for u in store["users"].values():
        if u["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return _enrich_user(store, record)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    return _enrich_user(store, record)


def _enrich_user(store: dict[str, Any], user: dict) -> dict:
    tenant = store["tenants"].get(user.get("tenant_id"), {})
    return {
        **user,
        "full_name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip(),
        "tenant_name": tenant.get("name", ""),
    }


def get_users(store: dict[str, Any], search: str = None, role: str = None, status: str = None,
              tenant_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("email", "").lower() or
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_user(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_user(store, record)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    store["users"][user_id]["status"] = "inactive"
    store["users"][user_id]["updated_at"] = datetime.utcnow()
    return True


# ==================== STUDENT SERVICES ====================
def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:06d}"


def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Validate user exists
    if data.user_id not in store["users"]:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate program exists
    if data.program_id not in store["programs"]:
        raise HTTPException(status_code=404, detail="Program not found")
    
    # Validate cohort if provided
    if data.cohort_id and data.cohort_id not in store["cohorts"]:
        raise HTTPException(status_code=404, detail="Cohort not found")
    
    user = store["users"][data.user_id]
    program = store["programs"][data.program_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
        "tenant_id": user.get("tenant_id"),
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return _enrich_student(store, record)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    return _enrich_student(store, record)


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    user = store["users"].get(student.get("user_id"), {})
    program = store["programs"].get(student.get("program_id"), {})
    cohort = store["cohorts"].get(student.get("cohort_id"), {}) if student.get("cohort_id") else {}
    
    # Calculate attendance rate
    attendance_rate = _calculate_student_attendance_rate(store, student["id"])
    
    return {
        **student,
        "user": _enrich_user(store, user) if user else None,
        "program_name": program.get("name", ""),
        "cohort_name": cohort.get("name") if cohort else None,
        "attendance_rate": attendance_rate,
    }


def _calculate_student_attendance_rate(store: dict[str, Any], student_id: str) -> Optional[float]:
    attendance_records = [a for a in store["attendance"].values() if a.get("student_id") == student_id]
    if not attendance_records:
        return None
    
    present_late = sum(1 for a in attendance_records if a.get("status") in ["present", "late"])
    return round((present_late / len(attendance_records)) * 100, 2)


def get_students(store: dict[str, Any], search: str = None, program_id: str = None,
                 cohort_id: str = None, status: str = None, enrollment_year: int = None,
                 tenant_id: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items_filtered = []
        for i in items:
            user = store["users"].get(i.get("user_id"), {})
            if (search_lower in i.get("student_number", "").lower() or
                search_lower in user.get("first_name", "").lower() or
                search_lower in user.get("last_name", "").lower()):
                items_filtered.append(i)
        items = items_filtered
    
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    
    if cohort_id:
        items = [i for i in items if i.get("cohort_id") == cohort_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if enrollment_year:
        items = [i for i in items if i.get("enrollment_date") and 
                 i["enrollment_date"].year == enrollment_year]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "last_name":
        items.sort(key=lambda i: store["users"].get(i.get("user_id"), {}).get("last_name", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_student(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate program if provided
    if "program_id" in update_data and update_data["program_id"] not in store["programs"]:
        raise HTTPException(status_code=404, detail="Program not found")
    
    # Validate cohort if provided
    if "cohort_id" in update_data and update_data["cohort_id"] and update_data["cohort_id"] not in store["cohorts"]:
        raise HTTPException(status_code=404, detail="Cohort not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_student(store, record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    store["students"][student_id]["status"] = "withdrawn"
    store["students"][student_id]["updated_at"] = datetime.utcnow()
    return True


def check_student_duplicate(store: dict[str, Any], data: DuplicateCheckRequest) -> dict:
    matches = []
    max_confidence = 0.0
    
    for student in store["students"].values():
        user = store["users"].get(student.get("user_id"), {})
        confidence = 0.0
        
        # Email exact match
        if user.get("email", "").lower() == data.email.lower():
            confidence = 1.0
        else:
            # Name similarity
            if data.first_name and user.get("first_name", "").lower() == data.first_name.lower():
                confidence += 0.3
            if data.last_name and user.get("last_name", "").lower() == data.last_name.lower():
                confidence += 0.3
            if data.date_of_birth and student.get("date_of_birth") == data.date_of_birth:
                confidence += 0.4
        
        if confidence > 0.5:
            matches.append(_enrich_student(store, student))
            max_confidence = max(max_confidence, confidence)
    
    return {
        "is_duplicate": len(matches) > 0,
        "matches": matches,
        "confidence_score": max_confidence
    }


# ==================== DOCUMENT SERVICES ====================
def upload_student_document(store: dict[str, Any], student_id: str, data: DocumentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "uploaded_by": student_id,  # Default to student
        "created_at": now,
    }
    store["documents"][record_id] = record
    return record


def get_student_documents(store: dict[str, Any], student_id: str, document_type: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    items = [d for d in store["documents"].values() if d.get("student_id") == student_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def delete_student_document(store: dict[str, Any], student_id: str, document_id: str) -> bool:
    doc = store["documents"].get(document_id)
    if not doc or doc.get("student_id") != student_id:
        return False
    del store["documents"][document_id]
    return True


# ==================== PROGRAM SERVICES ====================
def create_program(store: dict[str, Any], data: ProgramCreate) -> dict:
    # Validate tenant exists
    if data.tenant_id not in store["tenants"]:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Check unique code per tenant
    for p in store["programs"].values():
        if p["code"] == data.code and p["tenant_id"] == data.tenant_id:
            raise HTTPException(status_code=400, detail="Program code already exists for this tenant")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["programs"][record_id] = record
    return _enrich_program(store, record)


def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    record = store["programs"].get(program_id)
    if not record:
        return None
    return _enrich_program(store, record)


def _enrich_program(store: dict[str, Any], program: dict) -> dict:
    student_count = sum(1 for s in store["students"].values() 
                        if s.get("program_id") == program["id"] and s.get("status") == "active")
    return {
        **program,
        "student_count": student_count,
    }


def get_programs(store: dict[str, Any], search: str = None, status: str = None,
                 tenant_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["programs"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("code", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_program(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_program(store: dict[str, Any], program_id: str, data: ProgramUpdate) -> Optional[dict]:
    record = store["programs"].get(program_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_program(store, record)


def delete_program(store: dict[str, Any], program_id: str) -> bool:
    if program_id not in store["programs"]:
        return False
    store["programs"][program_id]["status"] = "archived"
    store["programs"][program_id]["updated_at"] = datetime.utcnow()
    return True


# ==================== COHORT SERVICES ====================
def create_cohort(store: dict[str, Any], data: CohortCreate) -> dict:
    # Validate program exists
    if data.program_id not in store["programs"]:
        raise HTTPException(status_code=404, detail="Program not found")
    
    if data.end_date < data.start_date:
        raise HTTPException(status_code=422, detail="end_date must be after start_date")
    
    program = store["programs"][data.program_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "tenant_id": program.get("tenant_id"),
        "created_at": now,
        "updated_at": now,
    }
    store["cohorts"][record_id] = record
    return _enrich_cohort(store, record)


def get_cohort(store: dict[str, Any], cohort_id: str) -> Optional[dict]:
    record = store["cohorts"].get(cohort_id)
    if not record:
        return None
    return _enrich_cohort(store, record)


def _enrich_cohort(store: dict[str, Any], cohort: dict) -> dict:
    program = store["programs"].get(cohort.get("program_id"), {})
    current_enrollment = sum(1 for s in store["students"].values()
                             if s.get("cohort_id") == cohort["id"] and s.get("status") == "active")
    return {
        **cohort,
        "program_name": program.get("name", ""),
        "current_enrollment": current_enrollment,
    }


def get_cohorts(store: dict[str, Any], search: str = None, program_id: str = None,
                status: str = None, tenant_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["cohorts"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_cohort(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_cohort(store: dict[str, Any], cohort_id: str, data: CohortUpdate) -> Optional[dict]:
    record = store["cohorts"].get(cohort_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "program_id":  # program_id is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_cohort(store, record)


def delete_cohort(store: dict[str, Any], cohort_id: str) -> bool:
    if cohort_id not in store["cohorts"]:
        return False
    store["cohorts"][cohort_id]["status"] = "completed"
    store["cohorts"][cohort_id]["updated_at"] = datetime.utcnow()
    return True


# ==================== COURSE SERVICES ====================
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    # Validate program exists
    if data.program_id not in store["programs"]:
        raise HTTPException(status_code=404, detail="Program not found")
    
    # Validate instructor if provided
    if data.instructor_id:
        instructor = store["users"].get(data.instructor_id)
        if not instructor:
            raise HTTPException(status_code=404, detail="Instructor not found")
        if instructor.get("role") != "instructor":
            raise HTTPException(status_code=422, detail="User is not an instructor")
    
    program = store["programs"][data.program_id]
    
    # Check unique code per tenant
    for c in store["courses"].values():
        if c["code"] == data.code and c["tenant_id"] == program.get("tenant_id"):
            raise HTTPException(status_code=400, detail="Course code already exists for this tenant")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "tenant_id": program.get("tenant_id"),
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    return _enrich_course(store, record)


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    return _enrich_course(store, record)


def _enrich_course(store: dict[str, Any], course: dict) -> dict:
    program = store["programs"].get(course.get("program_id"), {})
    instructor = store["users"].get(course.get("instructor_id"), {}) if course.get("instructor_id") else {}
    
    session_count = sum(1 for s in store["sessions"].values() if s.get("course_id") == course["id"])
    
    # Count enrolled students (students in the program)
    enrolled_count = sum(1 for s in store["students"].values()
                         if s.get("program_id") == course.get("program_id") and s.get("status") == "active")
    
    return {
        **course,
        "program_name": program.get("name", ""),
        "instructor_name": f"{instructor.get('first_name', '')} {instructor.get('last_name', '')}".strip() if instructor else None,
        "session_count": session_count,
        "enrolled_count": enrolled_count,
    }


def get_courses(store: dict[str, Any], search: str = None, program_id: str = None,
                instructor_id: str = None, status: str = None, tenant_id: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["courses"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("code", "").lower()]
    
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_course(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate instructor if provided
    if "instructor_id" in update_data and update_data["instructor_id"]:
        instructor = store["users"].get(update_data["instructor_id"])
        if not instructor:
            raise HTTPException(status_code=404, detail="Instructor not found")
        if instructor.get("role") != "instructor":
            raise HTTPException(status_code=422, detail="User is not an instructor")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_course(store, record)


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    store["courses"][course_id]["status"] = "cancelled"
    store["courses"][course_id]["updated_at"] = datetime.utcnow()
    return True


# ==================== SESSION SERVICES ====================
def create_session(store: dict[str, Any], data: SessionCreate) -> dict:
    # Validate course exists
    if data.course_id not in store["courses"]:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Validate location if provided
    if data.location_id and data.location_id not in store["locations"]:
        raise HTTPException(status_code=404, detail="Location not found")
    
    # Validate instructor if provided
    if data.instructor_id and data.instructor_id not in store["users"]:
        raise HTTPException(status_code=404, detail="Instructor not found")
    
    course = store["courses"][data.course_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "tenant_id": course.get("tenant_id"),
        "created_at": now,
        "updated_at": now,
    }
    store["sessions"][record_id] = record
    return _enrich_session(store, record)


def get_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store["sessions"].get(session_id)
    if not record:
        return None
    return _enrich_session(store, record)


def _enrich_session(store: dict[str, Any], session: dict) -> dict:
    course = store["courses"].get(session.get("course_id"), {})
    location = store["locations"].get(session.get("location_id"), {}) if session.get("location_id") else {}
    instructor = store["users"].get(session.get("instructor_id"), {}) if session.get("instructor_id") else {}
    
    # Count attendance
    attendance_records = [a for a in store["attendance"].values() if a.get("session_id") == session["id"]]
    attendance_count = sum(1 for a in attendance_records if a.get("status") in ["present", "late"])
    
    # Expected count (students in the course's program)
    expected_count = sum(1 for s in store["students"].values()
                         if s.get("program_id") == course.get("program_id") and s.get("status") == "active")
    
    attendance_rate = round((attendance_count / expected_count) * 100, 2) if expected_count > 0 else None
    
    return {
        **session,
        "course_name": course.get("name", ""),
        "location_name": location.get("name") if location else None,
        "instructor_name": f"{instructor.get('first_name', '')} {instructor.get('last_name', '')}".strip() if instructor else None,
        "attendance_count": attendance_count,
        "expected_count": expected_count,
        "attendance_rate": attendance_rate,
    }


def get_sessions(store: dict[str, Any], course_id: str = None, instructor_id: str = None,
                 date_from: date = None, date_to: date = None, status: str = None,
                 tenant_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["sessions"].values())
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]
    
    if date_from:
        items = [i for i in items if i.get("session_date") and i["session_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("session_date") and i["session_date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: (i.get("session_date") or date.min, i.get("start_time") or ""), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_session(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_session(store: dict[str, Any], session_id: str, data: SessionUpdate) -> Optional[dict]:
    record = store["sessions"].get(session_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate location if provided
    if "location_id" in update_data and update_data["location_id"]:
        if update_data["location_id"] not in store["locations"]:
            raise HTTPException(status_code=404, detail="Location not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_session(store, record)


def delete_session(store: dict[str, Any], session_id: str) -> bool:
    if session_id not in store["sessions"]:
        return False
    del store["sessions"][session_id]
    return True


def generate_session_qrcode(store: dict[str, Any], session_id: str, expiry_minutes: int = 5) -> dict:
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=expiry_minutes)
    
    qr_data = {
        "session_id": session_id,
        "expires_at": expires_at.isoformat() + "Z",
        "generated_at": now.isoformat() + "Z",
    }
    
    qr_code_data = base64.b64encode(json.dumps(qr_data).encode()).decode()
    
    # Store QR code
    qr_id = str(uuid.uuid4())
    store["qr_codes"][qr_id] = {
        "id": qr_id,
        "session_id": session_id,
        "qr_code_data": qr_code_data,
        "expires_at": expires_at,
        "created_at": now,
    }
    
    return {
        "qr_code_data": qr_code_data,
        "qr_code_image_url": f"/api/v1/qr-codes/{qr_id}/image",
        "expires_at": expires_at,
        "session_id": session_id,
    }


# ==================== ATTENDANCE SERVICES ====================
def record_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    # Validate student exists
    if data.student_id not in store["students"]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate session exists
    if data.session_id not in store["sessions"]:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Check unique constraint
    for a in store["attendance"].values():
        if a.get("student_id") == data.student_id and a.get("session_id") == data.session_id:
            raise HTTPException(status_code=400, detail="Attendance already recorded for this student and session")
    
    session = store["sessions"][data.session_id]
    student = store["students"][data.student_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "tenant_id": session.get("tenant_id"),
        "recorded_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    return _enrich_attendance(store, record)


def get_attendance(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    return _enrich_attendance(store, record)


def _enrich_attendance(store: dict[str, Any], attendance: dict) -> dict:
    student = store["students"].get(attendance.get("student_id"), {})
    user = store["users"].get(student.get("user_id"), {}) if student else {}
    session = store["sessions"].get(attendance.get("session_id"), {})
    course = store["courses"].get(session.get("course_id"), {}) if session else {}
    
    return {
        **attendance,
        "student_name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip(),
        "student_number": student.get("student_number", ""),
        "session_date": session.get("session_date"),
        "course_name": course.get("name", ""),
    }


def get_attendance_records(store: dict[str, Any], student_id: str = None, session_id: str = None,
                           course_id: str = None, status: str = None, check_in_method: str = None,
                           date_from: date = None, date_to: date = None, tenant_id: str = None,
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if session_id:
        items = [i for i in items if i.get("session_id") == session_id]
    
    if course_id:
        session_ids = [s["id"] for s in store["sessions"].values() if s.get("course_id") == course_id]
        items = [i for i in items if i.get("session_id") in session_ids]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if check_in_method:
        items = [i for i in items if i.get("check_in_method") == check_in_method]
    
    if date_from or date_to:
        filtered = []
        for i in items:
            session = store["sessions"].get(i.get("session_id"), {})
            session_date = session.get("session_date")
            if session_date:
                if date_from and session_date < date_from:
                    continue
                if date_to and session_date > date_to:
                    continue
                filtered.append(i)
        items = filtered
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_attendance(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_attendance(store, record)


def delete_attendance(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


def check_in_qr(store: dict[str, Any], data: QRCheckInRequest) -> dict:
    # Decode QR data
    try:
        qr_data = json.loads(base64.b64decode(data.qr_code_data).decode())
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid QR code data")
    
    session_id = qr_data.get("session_id")
    expires_at_str = qr_data.get("expires_at")
    
    if not session_id or not expires_at_str:
        raise HTTPException(status_code=400, detail="Invalid QR code format")
    
    # Check expiry
    expires_at = datetime.fromisoformat(expires_at_str.replace("Z", "+00:00"))
    if datetime.utcnow().replace(tzinfo=expires_at.tzinfo) > expires_at:
        raise HTTPException(status_code=422, detail="QR code has expired")
    
    # Validate session
    if session_id not in store["sessions"]:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Validate student
    if data.student_id not in store["students"]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check if already recorded
    for a in store["attendance"].values():
        if a.get("student_id") == data.student_id and a.get("session_id") == session_id:
            raise HTTPException(status_code=400, detail="Attendance already recorded")
    
    session = store["sessions"][session_id]
    now = datetime.utcnow()
    
    # Determine status based on time
    status = "present"
    session_start = datetime.combine(session["session_date"], datetime.strptime(session["start_time"], "%H:%M").time())
    
    # Get late threshold from settings
    settings = next((s for s in store["system_settings"].values() 
                     if s.get("tenant_id") == session.get("tenant_id")), {})
    late_threshold = settings.get("late_threshold_minutes", 15)
    
    if now > session_start + timedelta(minutes=late_threshold):
        status = "late"
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "session_id": session_id,
        "status": status,
        "check_in_method": "qr_code",
        "check_in_time": now,
        "check_out_time": None,
        "notes": None,
        "recorded_by": None,
        "tenant_id": session.get("tenant_id"),
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    return _enrich_attendance(store, record)


def check_in_biometric(store: dict[str, Any], data: BiometricCheckInRequest) -> dict:
    # Validate device
    device = store["biometric_devices"].get(data.device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Biometric device not found")
    
    if device.get("status") != "online":
        raise HTTPException(status_code=422, detail="Biometric device is offline")
    
    # For demo purposes, decode biometric data as student_id
    # In production, this would match against stored biometric templates
    try:
        student_id = base64.b64decode(data.biometric_data).decode()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid biometric data")
    
    if student_id not in store["students"]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Find active session for the device's location
    session_id = data.session_id
    if not session_id:
        location_id = device.get("location_id")
        today = date.today()
        for s in store["sessions"].values():
            if (s.get("location_id") == location_id and 
                s.get("session_date") == today and
                s.get("status") in ["scheduled", "in_progress"]):
                session_id = s["id"]
                break
    
    if not session_id:
        raise HTTPException(status_code=422, detail="No active session found")
    
    # Check if already recorded
    for a in store["attendance"].values():
        if a.get("student_id") == student_id and a.get("session_id") == session_id:
            raise HTTPException(status_code=400, detail="Attendance already recorded")
    
    session = store["sessions"][session_id]
    now = datetime.utcnow()
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "student_id": student_id,
        "session_id": session_id,
        "status": "present",
        "check_in_method": "biometric",
        "check_in_time": now,
        "check_out_time": None,
        "notes": None,
        "recorded_by": None,
        "tenant_id": session.get("tenant_id"),
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    return _enrich_attendance(store, record)


def bulk_record_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    # Validate session
    if data.session_id not in store["sessions"]:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session = store["sessions"][data.session_id]
    now = datetime.utcnow()
    
    success_records = []
    errors = []
    
    for record_data in data.records:
        try:
            # Validate student
            if record_data.student_id not in store["students"]:
                errors.append({"student_id": record_data.student_id, "error": "Student not found"})
                continue
            
            # Check if already recorded
            existing = None
            for a in store["attendance"].values():
                if a.get("student_id") == record_data.student_id and a.get("session_id") == data.session_id:
                    existing = a
                    break
            
            if existing:
                errors.append({"student_id": record_data.student_id, "error": "Attendance already recorded"})
                continue
            
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                "student_id": record_data.student_id,
                "session_id": data.session_id,
                "status": record_data.status,
                "check_in_method": "manual",
                "check_in_time": now if record_data.status in ["present", "late"] else None,
                "check_out_time": None,
                "notes": record_data.notes,
                "recorded_by": None,
                "tenant_id": session.get("tenant_id"),
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][record_id] = record
            success_records.append(_enrich_attendance(store, record))
        except Exception as e:
            errors.append({"student_id": record_data.student_id, "error": str(e)})
    
    return {
        "success_count": len(success_records),
        "failed_count": len(errors),
        "records": success_records,
        "errors": errors,
    }


# ==================== LEAVE REQUEST SERVICES ====================
def _next_leave_request_number(store: dict[str, Any]) -> str:
    count = len(store["leave_requests"])
    return f"LR-{count + 1:06d}"


def create_leave_request(store: dict[str, Any], data: LeaveRequestCreate) -> dict:
    # Validate student exists
    if data.student_id not in store["students"]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    if data.end_date < data.start_date:
        raise HTTPException(status_code=422, detail="end_date must be >= start_date")
    
    student = store["students"][data.student_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "request_number": _next_leave_request_number(store),
        **data.model_dump(),
        "status": "pending",
        "reviewed_by": None,
        "reviewed_at": None,
        "approver_notes": None,
        "rejection_reason": None,
        "tenant_id": student.get("tenant_id"),
        "created_at": now,
        "updated_at": now,
    }
    store["leave_requests"][record_id] = record
    return _enrich_leave_request(store, record)


def get_leave_request(store: dict[str, Any], leave_request_id: str) -> Optional[dict]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    return _enrich_leave_request(store, record)


def _enrich_leave_request(store: dict[str, Any], leave_request: dict) -> dict:
    student = store["students"].get(leave_request.get("student_id"), {})
    user = store["users"].get(student.get("user_id"), {}) if student else {}
    reviewer = store["users"].get(leave_request.get("reviewed_by"), {}) if leave_request.get("reviewed_by") else {}
    
    total_days = (leave_request["end_date"] - leave_request["start_date"]).days + 1
    
    return {
        **leave_request,
        "student_name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip(),
        "student_number": student.get("student_number", ""),
        "reviewer_name": f"{reviewer.get('first_name', '')} {reviewer.get('last_name', '')}".strip() if reviewer else None,
        "total_days": total_days,
    }


def get_leave_requests(store: dict[str, Any], student_id: str = None, status: str = None,
                       leave_type: str = None, date_from: date = None, date_to: date = None,
                       tenant_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["leave_requests"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if leave_type:
        items = [i for i in items if i.get("leave_type") == leave_type]
    
    if date_from:
        items = [i for i in items if i.get("start_date") and i["start_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("end_date") and i["end_date"] <= date_to]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_leave_request(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_leave_request(store: dict[str, Any], leave_request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        raise HTTPException(status_code=422, detail="Can only update pending leave requests")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_leave_request(store, record)


def delete_leave_request(store: dict[str, Any], leave_request_id: str) -> bool:
    if leave_request_id not in store["leave_requests"]:
        return False
    store["leave_requests"][leave_request_id]["status"] = "cancelled"
    store["leave_requests"][leave_request_id]["updated_at"] = datetime.utcnow()
    return True


def approve_leave_request(store: dict[str, Any], leave_request_id: str, approver_notes: str = None) -> Optional[dict]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        raise HTTPException(status_code=422, detail="Can only approve pending leave requests")
    
    now = datetime.utcnow()
    record["status"] = "approved"
    record["reviewed_at"] = now
    record["approver_notes"] = approver_notes
    record["updated_at"] = now
    
    return _enrich_leave_request(store, record)


def reject_leave_request(store: dict[str, Any], leave_request_id: str, rejection_reason: str) -> Optional[dict]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        raise HTTPException(status_code=422, detail="Can only reject pending leave requests")
    
    now = datetime.utcnow()
    record["status"] = "rejected"
    record["reviewed_at"] = now
    record["rejection_reason"] = rejection_reason
    record["updated_at"] = now
    
    return _enrich_leave_request(store, record)


# ==================== BIOMETRIC DEVICE SERVICES ====================
def register_biometric_device(store: dict[str, Any], data: BiometricDeviceCreate) -> dict:
    # Validate location exists
    if data.location_id not in store["locations"]:
        raise HTTPException(status_code=404, detail="Location not found")
    
    # Validate tenant exists
    if data.tenant_id not in store["tenants"]:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Check unique serial
    for d in store["biometric_devices"].values():
        if d["device_serial"] == data.device_serial:
            raise HTTPException(status_code=400, detail="Device serial already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_heartbeat": None,
        "created_at": now,
        "updated_at": now,
    }
    store["biometric_devices"][record_id] = record
    return _enrich_biometric_device(store, record)


def get_biometric_device(store: dict[str, Any], device_id: str) -> Optional[dict]:
    record = store["biometric_devices"].get(device_id)
    if not record:
        return None
    return _enrich_biometric_device(store, record)


def _enrich_biometric_device(store: dict[str, Any], device: dict) -> dict:
    location = store["locations"].get(device.get("location_id"), {})
    return {
        **device,
        "location_name": location.get("name", ""),
    }


def get_biometric_devices(store: dict[str, Any], search: str = None, status: str = None,
                          location_id: str = None, tenant_id: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["biometric_devices"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if location_id:
        items = [i for i in items if i.get("location_id") == location_id]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_biometric_device(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_biometric_device(store: dict[str, Any], device_id: str, data: BiometricDeviceUpdate) -> Optional[dict]:
    record = store["biometric_devices"].get(device_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate location if provided
    if "location_id" in update_data and update_data["location_id"]:
        if update_data["location_id"] not in store["locations"]:
            raise HTTPException(status_code=404, detail="Location not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_biometric_device(store, record)


def delete_biometric_device(store: dict[str, Any], device_id: str) -> bool:
    if device_id not in store["biometric_devices"]:
        return False
    del store["biometric_devices"][device_id]
    return True


# ==================== LOCATION SERVICES ====================
def create_location(store: dict[str, Any], data: LocationCreate) -> dict:
    # Validate tenant exists
    if data.tenant_id not in store["tenants"]:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    # Validate parent location if provided
    if data.parent_location_id:
        parent = store["locations"].get(data.parent_location_id)
        if not parent:
            raise HTTPException(status_code=404, detail="Parent location not found")
        if parent.get("location_type") != "building":
            raise HTTPException(status_code=422, detail="Parent location must be a building")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["locations"][record_id] = record
    return _enrich_location(store, record)


def get_location(store: dict[str, Any], location_id: str) -> Optional[dict]:
    record = store["locations"].get(location_id)
    if not record:
        return None
    return _enrich_location(store, record)


def _enrich_location(store: dict[str, Any], location: dict) -> dict:
    parent = store["locations"].get(location.get("parent_location_id"), {}) if location.get("parent_location_id") else {}
    device_count = sum(1 for d in store["biometric_devices"].values() if d.get("location_id") == location["id"])
    return {
        **location,
        "parent_location_name": parent.get("name") if parent else None,
        "device_count": device_count,
    }


def get_locations(store: dict[str, Any], search: str = None, location_type: str = None,
                  tenant_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["locations"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if location_type:
        items = [i for i in items if i.get("location_type") == location_type]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_location(store, i) for i in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_location(store: dict[str, Any], location_id: str, data: LocationUpdate) -> Optional[dict]:
    record = store["locations"].get(location_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate parent location if provided
    if "parent_location_id" in update_data and update_data["parent_location_id"]:
        parent = store["locations"].get(update_data["parent_location_id"])
        if not parent:
            raise HTTPException(status_code=404, detail="Parent location not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_location(store, record)


def delete_location(store: dict[str, Any], location_id: str) -> bool:
    if location_id not in store["locations"]:
        return False
    del store["locations"][location_id]
    return True


# ==================== DASHBOARD SERVICES ====================
def get_dashboard_overview(store: dict[str, Any], tenant_id: str = None,
                           date_from: date = None, date_to: date = None) -> dict:
    students = list(store["students"].values())
    courses = list(store["courses"].values())
    sessions = list(store["sessions"].values())
    leave_requests = list(store["leave_requests"].values())
    devices = list(store["biometric_devices"].values())
    attendance = list(store["attendance"].values())
    
    if tenant_id:
        students = [s for s in students if s.get("tenant_id") == tenant_id]
        courses = [c for c in courses if c.get("tenant_id") == tenant_id]
        sessions = [s for s in sessions if s.get("tenant_id") == tenant_id]
        leave_requests = [l for l in leave_requests if l.get("tenant_id") == tenant_id]
        devices = [d for d in devices if d.get("tenant_id") == tenant_id]
        attendance = [a for a in attendance if a.get("tenant_id") == tenant_id]
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") in ["scheduled", "in_progress"])
    
    today = date.today()
    today_sessions = sum(1 for s in sessions if s.get("session_date") == today)
    
    # Today's attendance rate
    today_session_ids = [s["id"] for s in sessions if s.get("session_date") == today]
    today_attendance = [a for a in attendance if a.get("session_id") in today_session_ids]
    today_present_late = sum(1 for a in today_attendance if a.get("status") in ["present", "late"])
    today_attendance_rate = round((today_present_late / len(today_attendance) * 100), 2) if today_attendance else 0.0
    
    pending_leave_requests = sum(1 for l in leave_requests if l.get("status") == "pending")
    devices_online = sum(1 for d in devices if d.get("status") == "online")
    devices_offline = sum(1 for d in devices if d.get("status") != "online")
    
    # Weekly attendance summary
    weekly_summary = []
    for i in range(7):
        day = today - timedelta(days=6-i)
        day_session_ids = [s["id"] for s in sessions if s.get("session_date") == day]
        day_attendance = [a for a in attendance if a.get("session_id") in day_session_ids]
        
        weekly_summary.append({
            "day": day.strftime("%a"),
            "present": sum(1 for a in day_attendance if a.get("status") == "present"),
            "absent": sum(1 for a in day_attendance if a.get("status") == "absent"),
            "late": sum(1 for a in day_attendance if a.get("status") == "late"),
        })
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "today_sessions": today_sessions,
        "today_attendance_rate": today_attendance_rate,
        "pending_leave_requests": pending_leave_requests,
        "devices_online": devices_online,
        "devices_offline": devices_offline,
        "weekly_attendance_summary": weekly_summary,
        "recent_alerts": [],
    }


def get_attendance_trends(store: dict[str, Any], tenant_id: str = None, program_id: str = None,
                          cohort_id: str = None, period: str = "daily",
                          date_from: date = None, date_to: date = None) -> dict:
    if not date_to:
        date_to = date.today()
    if not date_from:
        date_from = date_to - timedelta(days=30)
    
    sessions = list(store["sessions"].values())
    attendance = list(store["attendance"].values())
    
    if tenant_id:
        sessions = [s for s in sessions if s.get("tenant_id") == tenant_id]
        attendance = [a for a in attendance if a.get("tenant_id") == tenant_id]
    
    if program_id:
        course_ids = [c["id"] for c in store["courses"].values() if c.get("program_id") == program_id]
        sessions = [s for s in sessions if s.get("course_id") in course_ids]
    
    # Build trend data
    data = []
    current = date_from
    while current <= date_to:
        day_session_ids = [s["id"] for s in sessions 
                          if s.get("session_date") and s["session_date"] == current]
        day_attendance = [a for a in attendance if a.get("session_id") in day_session_ids]
        
        present_count = sum(1 for a in day_attendance if a.get("status") == "present")
        absent_count = sum(1 for a in day_attendance if a.get("status") == "absent")
        late_count = sum(1 for a in day_attendance if a.get("status") == "late")
        excused_count = sum(1 for a in day_attendance if a.get("status") == "excused")
        
        total = present_count + absent_count + late_count + excused_count
        attendance_rate = round(((present_count + late_count) / total * 100), 2) if total > 0 else 0.0
        
        data.append({
            "date": current.isoformat(),
            "present_count": present_count,
            "absent_count": absent_count,
            "late_count": late_count,
            "excused_count": excused_count,
            "attendance_rate": attendance_rate,
        })
        
        current += timedelta(days=1)
    
    return {
        "period": period,
        "data": data,
    }


def list_dashboard_widgets(store: dict[str, Any], user_id: str = None) -> dict:
    items = list(store["dashboard_widgets"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    items.sort(key=lambda i: (i.get("position_y", 0), i.get("position_x", 0)))
    
    return {"items": items}


def create_dashboard_widget(store: dict[str, Any], data: DashboardWidgetCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["dashboard_widgets"][record_id] = record
    return record


def update_dashboard_widget(store: dict[str, Any], widget_id: str, data: DashboardWidgetUpdate) -> Optional[dict]:
    record = store["dashboard_widgets"].get(widget_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_dashboard_widget(store: dict[str, Any], widget_id: str) -> bool:
    if widget_id not in store["dashboard_widgets"]:
        return False
    del store["dashboard_widgets"][widget_id]
    return True


# ==================== REPORT SERVICES ====================
def _next_report_number(store: dict[str, Any]) -> str:
    count = len(store["reports"])
    return f"RPT-{count + 1:06d}"


def generate_report(store: dict[str, Any], data: ReportCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "report_number": _next_report_number(store),
        **data.model_dump(),
        "status": "completed",  # For demo, mark as completed immediately
        "file_url": f"/api/v1/reports/{record_id}/download",
        "file_size": 1024,
        "error_message": None,
        "generated_by": str(uuid.uuid4()),  # Demo user
        "generated_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["reports"][record_id] = record
    return record


def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    return store["reports"].get(report_id)


def get_reports(store: dict[str, Any], report_type: str = None, status: str = None,
                tenant_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reports"].values())
    
    if report_type:
        items = [i for i in items if i.get("report_type") == report_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def delete_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store["reports"]:
        return False
    del store["reports"][report_id]
    return True


# ==================== REPORT SCHEDULE SERVICES ====================
def create_report_schedule(store: dict[str, Any], data: ReportScheduleCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_run_at": None,
        "next_run_at": now + timedelta(days=1),  # Demo: next day
        "created_at": now,
        "updated_at": now,
    }
    store["report_schedules"][record_id] = record
    return record


def get_report_schedule(store: dict[str, Any], schedule_id: str) -> Optional[dict]:
    return store["report_schedules"].get(schedule_id)


def get_report_schedules(store: dict[str, Any], is_active: bool = None, tenant_id: str = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store["report_schedules"].values())
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def update_report_schedule(store: dict[str, Any], schedule_id: str, data: ReportScheduleUpdate) -> Optional[dict]:
    record = store["report_schedules"].get(schedule_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_report_schedule(store: dict[str, Any], schedule_id: str) -> bool:
    if schedule_id not in store["report_schedules"]:
        return False
    del store["report_schedules"][schedule_id]
    return True


# ==================== AUDIT LOG SERVICES ====================
def list_audit_logs(store: dict[str, Any], user_id: str = None, entity_type: str = None,
                    entity_id: str = None, action: str = None, date_from: str = None,
                    date_to: str = None, tenant_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if tenant_id:
        items = [i for i in items if i.get("tenant_id") == tenant_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


# ==================== NOTIFICATION SERVICES ====================
def list_notifications(store: dict[str, Any], user_id: str = None, is_read: bool = None,
                       notification_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    if notification_type:
        items = [i for i in items if i.get("notification_type") == notification_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    unread_count = sum(1 for i in items if not i.get("is_read"))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "unread_count": unread_count,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    record["read_at"] = datetime.utcnow()
    return record


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    updated_count = 0
    now = datetime.utcnow()
    for n in store["notifications"].values():
        if n.get("user_id") == user_id and not n.get("is_read"):
            n["is_read"] = True
            n["read_at"] = now
            updated_count += 1
    return {"updated_count": updated_count}


# ==================== SYSTEM SETTINGS SERVICES ====================
def get_system_settings(store: dict[str, Any], tenant_id: str = None) -> dict:
    for settings in store["system_settings"].values():
        if tenant_id is None or settings.get("tenant_id") == tenant_id:
            return settings
    
    # Create default settings if not found
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    default_settings = {
        "id": record_id,
        "tenant_id": tenant_id or str(uuid.uuid4()),
        "late_threshold_minutes": 15,
        "absence_alert_threshold": 3,
        "qr_code_expiry_minutes": 5,
        "allow_manual_attendance": True,
        "require_location_verification": False,
        "default_session_duration_minutes": 60,
        "attendance_reminder_enabled": True,
        "attendance_reminder_minutes_before": 15,
        "created_at": now,
        "updated_at": now,
    }
    store["system_settings"][record_id] = default_settings
    return default_settings


def update_system_settings(store: dict[str, Any], data: SystemSettingsUpdate) -> dict:
    tenant_id = data.tenant_id
    settings = None
    
    for s in store["system_settings"].values():
        if tenant_id is None or s.get("tenant_id") == tenant_id:
            settings = s
            break
    
    if not settings:
        settings = get_system_settings(store, tenant_id)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "tenant_id":
            settings[field] = value
    settings["updated_at"] = datetime.utcnow()
    
    return settings


# ==================== SEED DATA ====================
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["tenants"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create tenants
    tenant1 = create_tenant(store, TenantCreate(
        name="Springfield University",
        code="SPU",
        address="123 University Ave, Springfield",
        phone="+1-555-0100",
        email="admin@springfield.edu",
        timezone="America/New_York",
        status="active"
    ))
    
    tenant2 = create_tenant(store, TenantCreate(
        name="Shelbyville Technical Institute",
        code="STI",
        address="456 Tech Blvd, Shelbyville",
        phone="+1-555-0200",
        email="admin@shelbyville-tech.edu",
        timezone="America/Chicago",
        status="active"
    ))
    
    # Create locations
    building1 = create_location(store, LocationCreate(
        name="Science Building",
        code="SCI",
        location_type="building",
        address="100 Science Way",
        tenant_id=tenant1["id"]
    ))
    
    room1 = create_location(store, LocationCreate(
        name="Room 101",
        code="SCI-101",
        location_type="room",
        parent_location_id=building1["id"],
        capacity=50,
        floor="1",
        building="Science Building",
        tenant_id=tenant1["id"]
    ))
    
    room2 = create_location(store, LocationCreate(
        name="Computer Lab A",
        code="SCI-LAB-A",
        location_type="lab",
        parent_location_id=building1["id"],
        capacity=30,
        floor="2",
        building="Science Building",
        tenant_id=tenant1["id"]
    ))
    
    # Create users
    admin_user = create_user(store, UserCreate(
        email="john.admin@springfield.edu",
        first_name="John",
        last_name="Administrator",
        phone="+1-555-0101",
        role="admin",
        tenant_id=tenant1["id"],
        status="active"
    ))
    
    instructor1 = create_user(store, UserCreate(
        email="sarah.johnson@springfield.edu",
        first_name="Sarah",
        last_name="Johnson",
        phone="+1-555-0102",
        role="instructor",
        tenant_id=tenant1["id"],
        status="active"
    ))
    
    instructor2 = create_user(store, UserCreate(
        email="michael.chen@springfield.edu",
        first_name="Michael",
        last_name="Chen",
        phone="+1-555-0103",
        role="instructor",
        tenant_id=tenant1["id"],
        status="active"
    ))
    
    student_user1 = create_user(store, UserCreate(
        email="alice.smith@student.springfield.edu",
        first_name="Alice",
        last_name="Smith",
        phone="+1-555-0201",
        role="student",
        tenant_id=tenant1["id"],
        status="active"
    ))
    
    student_user2 = create_user(store, UserCreate(
        email="bob.williams@student.springfield.edu",
        first_name="Bob",
        last_name="Williams",
        phone="+1-555-0202",
        role="student",
        tenant_id=tenant1["id"],
        status="active"
    ))
    
    student_user3 = create_user(store, UserCreate(
        email="carol.davis@student.springfield.edu",
        first_name="Carol",
        last_name="Davis",
        phone="+1-555-0203",
        role="student",
        tenant_id=tenant1["id"],
        status="active"
    ))
    
    # Create programs
    program1 = create_program(store, ProgramCreate(
        name="Computer Science",
        code="CS",
        description="Bachelor's degree in Computer Science",
        duration_months=48,
        total_credits=120,
        tenant_id=tenant1["id"],
        status="active"
    ))
    
    program2 = create_program(store, ProgramCreate(
        name="Data Science",
        code="DS",
        description="Master's degree in Data Science",
        duration_months=24,
        total_credits=60,
        tenant_id=tenant1["id"],
        status="active"
    ))
    
    # Create cohorts
    cohort1 = create_cohort(store, CohortCreate(
        name="CS Fall 2024",
        program_id=program1["id"],
        start_date=date(2024, 9, 1),
        end_date=date(2028, 5, 31),
        max_capacity=40,
        description="Computer Science cohort starting Fall 2024",
        status="active"
    ))
    
    cohort2 = create_cohort(store, CohortCreate(
        name="DS Spring 2024",
        program_id=program2["id"],
        start_date=date(2024, 1, 15),
        end_date=date(2026, 1, 14),
        max_capacity=25,
        description="Data Science cohort starting Spring 2024",
        status="active"
    ))
    
    # Create students
    student1 = create_student(store, StudentCreate(
        user_id=student_user1["id"],
        program_id=program1["id"],
        cohort_id=cohort1["id"],
        enrollment_date=date(2024, 9, 1),
        expected_graduation_date=date(2028, 5, 31),
        date_of_birth=date(2002, 5, 15),
        gender="female",
        nationality="American",
        status="active"
    ))
    
    student2 = create_student(store, StudentCreate(
        user_id=student_user2["id"],
        program_id=program1["id"],
        cohort_id=cohort1["id"],
        enrollment_date=date(2024, 9, 1),
        expected_graduation_date=date(2028, 5, 31),
        date_of_birth=date(2003, 8, 22),
        gender="male",
        nationality="American",
        status="active"
    ))
    
    student3 = create_student(store, StudentCreate(
        user_id=student_user3["id"],
        program_id=program2["id"],
        cohort_id=cohort2["id"],
        enrollment_date=date(2024, 1, 15),
        expected_graduation_date=date(2026, 1, 14),
        date_of_birth=date(1998, 3, 10),
        gender="female",
        nationality="Canadian",
        status="active"
    ))
    
    # Create courses
    course1 = create_course(store, CourseCreate(
        name="Introduction to Programming",
        code="CS101",
        program_id=program1["id"],
        instructor_id=instructor1["id"],
        description="Fundamentals of programming using Python",
        credits=4,
        start_date=date(2024, 9, 1),
        end_date=date(2024, 12, 15),
        status="in_progress"
    ))
    
    course2 = create_course(store, CourseCreate(
        name="Data Structures",
        code="CS201",
        program_id=program1["id"],
        instructor_id=instructor2["id"],
        description="Study of data structures and algorithms",
        credits=4,
        start_date=date(2024, 9, 1),
        end_date=date(2024, 12, 15),
        status="in_progress"
    ))
    
    course3 = create_course(store, CourseCreate(
        name="Machine Learning Fundamentals",
        code="DS501",
        program_id=program2["id"],
        instructor_id=instructor1["id"],
        description="Introduction to machine learning concepts",
        credits=3,
        start_date=date(2024, 1, 15),
        end_date=date(2024, 5, 15),
        status="in_progress"
    ))
    
    # Create sessions
    session1 = create_session(store, SessionCreate(
        course_id=course1["id"],
        session_date=today,
        start_time="09:00",
        end_time="10:30",
        location_id=room1["id"],
        instructor_id=instructor1["id"],
        title="Python Basics",
        status="scheduled"
    ))
    
    session2 = create_session(store, SessionCreate(
        course_id=course1["id"],
        session_date=today - timedelta(days=2),
        start_time="09:00",
        end_time="10:30",
        location_id=room1["id"],
        instructor_id=instructor1["id"],
        title="Variables and Data Types",
        status="completed"
    ))
    
    session3 = create_session(store, SessionCreate(
        course_id=course2["id"],
        session_date=today,
        start_time="14:00",
        end_time="15:30",
        location_id=room2["id"],
        instructor_id=instructor2["id"],
        title="Arrays and Linked Lists",
        status="scheduled"
    ))
    
    # Create attendance records for past session
    record_attendance(store, AttendanceCreate(
        student_id=student1["id"],
        session_id=session2["id"],
        status="present",
        check_in_method="qr_code",
        check_in_time=datetime.combine(today - timedelta(days=2), datetime.strptime("09:05", "%H:%M").time())
    ))
    
    record_attendance(store, AttendanceCreate(
        student_id=student2["id"],
        session_id=session2["id"],
        status="late",
        check_in_method="manual",
        check_in_time=datetime.combine(today - timedelta(days=2), datetime.strptime("09:25", "%H:%M").time())
    ))
    
    # Create biometric devices
    register_biometric_device(store, BiometricDeviceCreate(
        name="Fingerprint Scanner - Room 101",
        device_serial="FPS-001-2024",
        device_type="fingerprint",
        location_id=room1["id"],
        tenant_id=tenant1["id"],
        ip_address="192.168.1.101",
        firmware_version="2.1.0",
        status="online"
    ))
    
    register_biometric_device(store, BiometricDeviceCreate(
        name="Facial Recognition - Lab A",
        device_serial="FR-002-2024",
        device_type="facial",
        location_id=room2["id"],
        tenant_id=tenant1["id"],
        ip_address="192.168.1.102",
        firmware_version="3.0.1",
        status="online"
    ))
    
    # Create leave request
    create_leave_request(store, LeaveRequestCreate(
        student_id=student1["id"],
        leave_type="sick",
        start_date=today + timedelta(days=5),
        end_date=today + timedelta(days=7),
        reason="Medical appointment and recovery"
    ))
    
    # Create notifications
    notif_id = str(uuid.uuid4())
    store["notifications"][notif_id] = {
        "id": notif_id,
        "user_id": student_user1["id"],
        "notification_type": "reminder",
        "title": "Class Starting Soon",
        "message": "Your CS101 class starts in 15 minutes",
        "data": {"course_id": course1["id"]},
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }
    
    notif_id2 = str(uuid.uuid4())
    store["notifications"][notif_id2] = {
        "id": notif_id2,
        "user_id": admin_user["id"],
        "notification_type": "leave_approval",
        "title": "New Leave Request",
        "message": "Alice Smith has submitted a leave request",
        "data": None,
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }