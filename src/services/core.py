import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ClassCreate, ClassUpdate,
    StudentCreate, StudentUpdate,
    AttendanceSubmit, AttendanceUpdate
)

CLASSES_COLLECTION = "classes"
STUDENTS_COLLECTION = "students"
ENROLLMENTS_COLLECTION = "enrollments"
ATTENDANCE_COLLECTION = "attendance_records"


def _get_student_count(store: dict[str, Any], class_id: str) -> int:
    """Count active enrollments for a class."""
    count = 0
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["class_id"] == class_id and enrollment["status"] == "ACTIVE":
            count += 1
    return count


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    """Get full name of a student."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return ""


def _enrich_class(store: dict[str, Any], class_record: dict) -> dict:
    """Add computed fields to class record."""
    enriched = dict(class_record)
    enriched["student_count"] = _get_student_count(store, class_record["id"])
    return enriched


def _enrich_attendance_record(store: dict[str, Any], record: dict) -> dict:
    """Add computed fields to attendance record."""
    enriched = dict(record)
    enriched["student_name"] = _get_student_name(store, record["student_id"])
    return enriched


# Class Operations
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    # Check code uniqueness
    for existing in store[CLASSES_COLLECTION].values():
        if existing["code"] == data.code:
            return {"error": f"Class code '{data.code}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES_COLLECTION][record_id] = record
    return _enrich_class(store, record)


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if record:
        return _enrich_class(store, record)
    return None


def get_classes(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    academic_year: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[CLASSES_COLLECTION].values())
    
    # Filter by search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or 
                 search_lower in i.get("code", "").lower()]
    
    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Filter by academic_year
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Enrich with student_count
    items = [_enrich_class(store, i) for i in items]
    
    # Paginate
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


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check code uniqueness if changing
    if "code" in update_data and update_data["code"] != record["code"]:
        for existing in store[CLASSES_COLLECTION].values():
            if existing["id"] != class_id and existing["code"] == update_data["code"]:
                return {"error": f"Class code '{update_data['code']}' already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_class(store, record)


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return False
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    return True


# Student Operations
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check student_number uniqueness
    for existing in store[STUDENTS_COLLECTION].values():
        if existing["student_number"] == data.student_number:
            return {"error": f"Student number '{data.student_number}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    data_dict = data.model_dump()
    if data_dict.get("date_of_birth"):
        data_dict["date_of_birth"] = data_dict["date_of_birth"]
    record = {
        "id": record_id,
        **data_dict,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS_COLLECTION].get(student_id)


def get_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Filter by search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or 
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("student_number", "").lower()]
    
    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check student_number uniqueness if changing
    if "student_number" in update_data and update_data["student_number"] != record["student_number"]:
        for existing in store[STUDENTS_COLLECTION].values():
            if existing["id"] != student_id and existing["student_number"] == update_data["student_number"]:
                return {"error": f"Student number '{update_data['student_number']}' already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return False
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    return True


# Enrollment Operations
def get_class_roster(
    store: dict[str, Any],
    class_id: str,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50
) -> Optional[dict]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record:
        return None
    
    enrollments = []
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["class_id"] == class_id and enrollment["status"] == "ACTIVE":
            student = store[STUDENTS_COLLECTION].get(enrollment["student_id"])
            if student:
                # Apply search filter
                if search:
                    search_lower = search.lower()
                    full_name = f"{student.get('first_name', '')} {student.get('last_name', '')}".lower()
                    if search_lower not in full_name:
                        continue
                
                enrollment_with_student = dict(enrollment)
                enrollment_with_student["student"] = student
                enrollments.append(enrollment_with_student)
    
    # Sort by last_name
    enrollments.sort(key=lambda e: e["student"].get("last_name", ""))
    
    # Paginate
    total = len(enrollments)
    start = (page - 1) * page_size
    paginated = enrollments[start:start + page_size]
    
    return {
        "class_id": class_id,
        "class_name": class_record["name"],
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def enroll_student_in_class(store: dict[str, Any], class_id: str, student_id: str) -> Optional[dict]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record:
        return None
    
    student_record = store[STUDENTS_COLLECTION].get(student_id)
    if not student_record:
        return None
    
    # Check for existing active enrollment
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if (enrollment["class_id"] == class_id and 
            enrollment["student_id"] == student_id and 
            enrollment["status"] == "ACTIVE"):
            return {"error": "Student is already enrolled in this class"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    record = {
        "id": record_id,
        "student_id": student_id,
        "class_id": class_id,
        "enrolled_date": today,
        "withdrawn_date": None,
        "status": "ACTIVE",
        "student": student_record,
        "created_at": now,
        "updated_at": now,
    }
    store[ENROLLMENTS_COLLECTION][record_id] = record
    
    return record


def remove_student_from_class(store: dict[str, Any], class_id: str, student_id: str) -> bool:
    for enrollment_id, enrollment in store[ENROLLMENTS_COLLECTION].items():
        if (enrollment["class_id"] == class_id and 
            enrollment["student_id"] == student_id and 
            enrollment["status"] == "ACTIVE"):
            enrollment["status"] = "WITHDRAWN"
            enrollment["withdrawn_date"] = date.today()
            enrollment["updated_at"] = datetime.utcnow()
            return True
    return False


# Attendance Operations
def get_class_attendance(
    store: dict[str, Any],
    class_id: str,
    attendance_date: Optional[date] = None
) -> Optional[dict]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record:
        return None
    
    if attendance_date is None:
        attendance_date = date.today()
    
    # Get all active enrollments for the class
    enrolled_students = []
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["class_id"] == class_id and enrollment["status"] == "ACTIVE":
            student = store[STUDENTS_COLLECTION].get(enrollment["student_id"])
            if student:
                enrolled_students.append(student)
    
    # Get existing attendance records for this date
    records = []
    present_count = 0
    absent_count = 0
    
    for record in store[ATTENDANCE_COLLECTION].values():
        if record["class_id"] == class_id and record["date"] == attendance_date:
            enriched = _enrich_attendance_record(store, record)
            records.append(enriched)
            if record["status"] == "PRESENT":
                present_count += 1
            else:
                absent_count += 1
    
    is_submitted = len(records) > 0
    
    return {
        "class_id": class_id,
        "class_name": class_record["name"],
        "date": attendance_date,
        "is_submitted": is_submitted,
        "records": records,
        "present_count": present_count,
        "absent_count": absent_count,
        "total_students": len(enrolled_students)
    }


def submit_class_attendance(
    store: dict[str, Any],
    class_id: str,
    data: AttendanceSubmit
) -> Optional[dict]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record:
        return None
    
    attendance_date = data.date
    today = date.today()
    
    # Validate date is today
    if attendance_date != today:
        return {"error": "Attendance can only be submitted for the current date"}
    
    # Validate all students are enrolled
    enrolled_student_ids = set()
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["class_id"] == class_id and enrollment["status"] == "ACTIVE":
            enrolled_student_ids.add(enrollment["student_id"])
    
    for record_input in data.records:
        if record_input.student_id not in enrolled_student_ids:
            return {"error": f"Student {record_input.student_id} is not enrolled in this class"}
    
    now = datetime.utcnow()
    present_count = 0
    absent_count = 0
    
    for record_input in data.records:
        # Check for existing record (upsert logic)
        existing_record = None
        for rec in store[ATTENDANCE_COLLECTION].values():
            if (rec["student_id"] == record_input.student_id and 
                rec["class_id"] == class_id and 
                rec["date"] == attendance_date):
                existing_record = rec
                break
        
        if existing_record:
            existing_record["status"] = record_input.status
            existing_record["updated_at"] = now
        else:
            record_id = str(uuid.uuid4())
            new_record = {
                "id": record_id,
                "student_id": record_input.student_id,
                "class_id": class_id,
                "date": attendance_date,
                "status": record_input.status,
                "notes": None,
                "created_at": now,
                "updated_at": now,
            }
            store[ATTENDANCE_COLLECTION][record_id] = new_record
        
        if record_input.status == "PRESENT":
            present_count += 1
        else:
            absent_count += 1
    
    return {
        "class_id": class_id,
        "date": attendance_date,
        "record_count": len(data.records),
        "present_count": present_count,
        "absent_count": absent_count,
        "submitted_at": now
    }


def update_attendance_record(
    store: dict[str, Any],
    attendance_id: str,
    data: AttendanceUpdate
) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(attendance_id)
    if not record:
        return None
    
    # Check if date is today
    today = date.today()
    if record["date"] != today:
        return {"error": "Attendance records can only be updated for the current date"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance_record(store, record)


def get_class_attendance_history(
    store: dict[str, Any],
    class_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 30
) -> Optional[dict]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record:
        return None
    
    # Get active student count for this class
    enrolled_student_count = 0
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["class_id"] == class_id and enrollment["status"] == "ACTIVE":
            enrolled_student_count += 1
    
    # Group attendance records by date
    daily_summaries: dict[date, dict] = {}
    
    for record in store[ATTENDANCE_COLLECTION].values():
        if record["class_id"] != class_id:
            continue
        
        record_date = record["date"]
        
        # Apply date filters
        if start_date and record_date < start_date:
            continue
        if end_date and record_date > end_date:
            continue
        
        if record_date not in daily_summaries:
            daily_summaries[record_date] = {
                "date": record_date,
                "present_count": 0,
                "absent_count": 0,
                "total_students": enrolled_student_count,
                "attendance_percentage": 0.0
            }
        
        if record["status"] == "PRESENT":
            daily_summaries[record_date]["present_count"] += 1
        else:
            daily_summaries[record_date]["absent_count"] += 1
    
    # Calculate percentages
    for summary in daily_summaries.values():
        total = summary["present_count"] + summary["absent_count"]
        if total > 0:
            summary["attendance_percentage"] = round(
                (summary["present_count"] / total) * 100, 2
            )
    
    # Sort by date descending
    items = sorted(daily_summaries.values(), key=lambda x: x["date"], reverse=True)
    
    # Paginate
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "class_id": class_id,
        "class_name": class_record["name"],
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_student_attendance_history(
    store: dict[str, Any],
    student_id: str,
    class_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 50
) -> Optional[dict]:
    student_record = store[STUDENTS_COLLECTION].get(student_id)
    if not student_record:
        return None
    
    items = []
    present_count = 0
    absent_count = 0
    
    for record in store[ATTENDANCE_COLLECTION].values():
        if record["student_id"] != student_id:
            continue
        
        # Filter by class
        if class_id and record["class_id"] != class_id:
            continue
        
        record_date = record["date"]
        
        # Apply date filters
        if start_date and record_date < start_date:
            continue
        if end_date and record_date > end_date:
            continue
        
        enriched = _enrich_attendance_record(store, record)
        items.append(enriched)
        
        if record["status"] == "PRESENT":
            present_count += 1
        else:
            absent_count += 1
    
    # Sort by date descending
    items.sort(key=lambda x: x["date"], reverse=True)
    
    # Calculate attendance percentage
    total_records = present_count + absent_count
    attendance_percentage = 0.0
    if total_records > 0:
        attendance_percentage = round((present_count / total_records) * 100, 2)
    
    # Paginate
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    student_name = f"{student_record['first_name']} {student_record['last_name']}"
    
    return {
        "student_id": student_id,
        "student_name": student_name,
        "items": paginated,
        "total": total,
        "present_count": present_count,
        "absent_count": absent_count,
        "attendance_percentage": attendance_percentage,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[CLASSES_COLLECTION]:
        return
    
    # Create sample classes
    from src.schemas import ClassCreate, StudentCreate
    
    classes_data = [
        ClassCreate(
            name="Introduction to Computer Science",
            code="CS101",
            description="Fundamentals of programming and computational thinking",
            schedule="Mon/Wed/Fri 9:00-10:00",
            capacity=30,
            academic_year="2024-2025"
        ),
        ClassCreate(
            name="Advanced Mathematics",
            code="MATH301",
            description="Calculus and linear algebra concepts",
            schedule="Tue/Thu 10:00-11:30",
            capacity=25,
            academic_year="2024-2025"
        ),
        ClassCreate(
            name="English Literature",
            code="ENG201",
            description="Survey of classic and modern literature",
            schedule="Mon/Wed 14:00-15:30",
            capacity=35,
            academic_year="2024-2025"
        ),
        ClassCreate(
            name="Physics I",
            code="PHY101",
            description="Introduction to mechanics and thermodynamics",
            schedule="Tue/Thu 13:00-14:30",
            capacity=28,
            academic_year="2024-2025"
        ),
    ]
    
    created_classes = []
    for class_data in classes_data:
        result = create_class(store, class_data)
        created_classes.append(result)
    
    # Create sample students
    students_data = [
        StudentCreate(
            student_number="STU001",
            first_name="Alice",
            last_name="Johnson",
            date_of_birth=date(2005, 3, 15),
            email="alice.johnson@school.edu"
        ),
        StudentCreate(
            student_number="STU002",
            first_name="Bob",
            last_name="Smith",
            date_of_birth=date(2004, 7, 22),
            email="bob.smith@school.edu"
        ),
        StudentCreate(
            student_number="STU003",
            first_name="Carol",
            last_name="Williams",
            date_of_birth=date(2005, 1, 8),
            email="carol.williams@school.edu"
        ),
        StudentCreate(
            student_number="STU004",
            first_name="David",
            last_name="Brown",
            date_of_birth=date(2004, 11, 30),
            email="david.brown@school.edu"
        ),
        StudentCreate(
            student_number="STU005",
            first_name="Emma",
            last_name="Davis",
            date_of_birth=date(2005, 5, 12),
            email="emma.davis@school.edu"
        ),
    ]
    
    created_students = []
    for student_data in students_data:
        result = create_student(store, student_data)
        created_students.append(result)
    
    # Enroll students in classes
    cs_class = created_classes[0]
    math_class = created_classes[1]
    eng_class = created_classes[2]
    phys_class = created_classes[3]
    
    # Enroll all students in CS101
    for student in created_students:
        enroll_student_in_class(store, cs_class["id"], student["id"])
    
    # Enroll some students in other classes
    enroll_student_in_class(store, math_class["id"], created_students[0]["id"])
    enroll_student_in_class(store, math_class["id"], created_students[1]["id"])
    enroll_student_in_class(store, math_class["id"], created_students[2]["id"])
    
    enroll_student_in_class(store, eng_class["id"], created_students[2]["id"])
    enroll_student_in_class(store, eng_class["id"], created_students[3]["id"])
    enroll_student_in_class(store, eng_class["id"], created_students[4]["id"])
    
    enroll_student_in_class(store, phys_class["id"], created_students[0]["id"])
    enroll_student_in_class(store, phys_class["id"], created_students[3]["id"])