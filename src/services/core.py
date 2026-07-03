import uuid
from datetime import datetime, date, time, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    StudentRequest, InstructorRequest, ClassRequest, 
    AttendanceRequest, AttendanceUpdateRequest
)
from src.database import get_store

# Collection keys
STUDENTS_COLLECTION = "students"
INSTRUCTORS_COLLECTION = "instructors"
CLASSES_COLLECTION = "classes"
ATTENDANCE_COLLECTION = "attendance_records"

# Student CRUD operations
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Check for unique student_id and email
    for student in store[STUDENTS_COLLECTION].values():
        if student["student_id"] == data.student_id:
            raise HTTPException(status_code=400, detail="Student ID already exists")
        if student["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][record_id] = record
    return record

def get_students(store: dict[str, Any], search: str = None, department: str = None, 
                status: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())

    # Search in name and student_id
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
            search_lower in str(i.get('student_id', '')).lower()
        )]

    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "students": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS_COLLECTION].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Check for unique constraints (excluding current record)
    for sid, student in store[STUDENTS_COLLECTION].items():
        if sid != student_id:
            if student["student_id"] == data.student_id:
                raise HTTPException(status_code=400, detail="Student ID already exists")
            if student["email"] == data.email:
                raise HTTPException(status_code=400, detail="Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS_COLLECTION]:
        return False
    
    # Delete related attendance records
    to_delete = [rid for rid, record in store[ATTENDANCE_COLLECTION].items() 
                 if record["student_id"] == student_id]
    for rid in to_delete:
        del store[ATTENDANCE_COLLECTION][rid]
    
    del store[STUDENTS_COLLECTION][student_id]
    return True

# Instructor CRUD operations
def create_instructor(store: dict[str, Any], data: InstructorRequest) -> dict:
    # Check for unique employee_id and email
    for instructor in store[INSTRUCTORS_COLLECTION].values():
        if instructor["employee_id"] == data.employee_id:
            raise HTTPException(status_code=400, detail="Employee ID already exists")
        if instructor["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[INSTRUCTORS_COLLECTION][record_id] = record
    return record

def get_instructors(store: dict[str, Any], search: str = None, department: str = None,
                   status: str = None, sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[INSTRUCTORS_COLLECTION].values())

    # Search in name and employee_id
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
            search_lower in str(i.get('employee_id', '')).lower()
        )]

    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "instructors": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_instructor(store: dict[str, Any], instructor_id: str) -> Optional[dict]:
    return store[INSTRUCTORS_COLLECTION].get(instructor_id)

def update_instructor(store: dict[str, Any], instructor_id: str, data: InstructorRequest) -> Optional[dict]:
    record = store[INSTRUCTORS_COLLECTION].get(instructor_id)
    if not record:
        return None
    
    # Check for unique constraints (excluding current record)
    for iid, instructor in store[INSTRUCTORS_COLLECTION].items():
        if iid != instructor_id:
            if instructor["employee_id"] == data.employee_id:
                raise HTTPException(status_code=400, detail="Employee ID already exists")
            if instructor["email"] == data.email:
                raise HTTPException(status_code=400, detail="Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_instructor(store: dict[str, Any], instructor_id: str) -> bool:
    if instructor_id not in store[INSTRUCTORS_COLLECTION]:
        return False
    
    # Check if instructor has active classes
    for class_record in store[CLASSES_COLLECTION].values():
        if class_record["instructor_id"] == instructor_id and class_record["status"] == "active":
            raise HTTPException(status_code=400, detail="Cannot delete instructor with active classes")
    
    del store[INSTRUCTORS_COLLECTION][instructor_id]
    return True

# Class CRUD operations
def create_class(store: dict[str, Any], data: ClassRequest) -> dict:
    # Verify instructor exists
    if data.instructor_id not in store[INSTRUCTORS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Instructor not found")
    
    # Check for unique class_code
    for class_record in store[CLASSES_COLLECTION].values():
        if class_record["class_code"] == data.class_code:
            raise HTTPException(status_code=400, detail="Class code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES_COLLECTION][record_id] = record
    
    # Add instructor name for response
    instructor = store[INSTRUCTORS_COLLECTION][data.instructor_id]
    record["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}"
    
    return record

def get_classes(store: dict[str, Any], search: str = None, instructor_id: str = None,
               department: str = None, status: str = None, sort_by: str = "created_at",
               order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLASSES_COLLECTION].values())

    # Add instructor names
    for item in items:
        instructor = store[INSTRUCTORS_COLLECTION].get(item["instructor_id"])
        if instructor:
            item["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}"
        else:
            item["instructor_name"] = "Unknown Instructor"

    # Search in class_name and class_code
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get('class_name', '')).lower() or
            search_lower in str(i.get('class_code', '')).lower()
        )]

    # Filter by instructor_id
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]

    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "classes": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if class_record:
        # Add instructor name
        instructor = store[INSTRUCTORS_COLLECTION].get(class_record["instructor_id"])
        if instructor:
            class_record["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}"
        else:
            class_record["instructor_name"] = "Unknown Instructor"
    return class_record

def update_class(store: dict[str, Any], class_id: str, data: ClassRequest) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    
    # Verify instructor exists
    if data.instructor_id not in store[INSTRUCTORS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Instructor not found")
    
    # Check for unique class_code (excluding current record)
    for cid, class_record in store[CLASSES_COLLECTION].items():
        if cid != class_id and class_record["class_code"] == data.class_code:
            raise HTTPException(status_code=400, detail="Class code already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add instructor name
    instructor = store[INSTRUCTORS_COLLECTION][data.instructor_id]
    record["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}"
    
    return record

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store[CLASSES_COLLECTION]:
        return False
    
    # Delete related attendance records
    to_delete = [rid for rid, record in store[ATTENDANCE_COLLECTION].items() 
                 if record["class_id"] == class_id]
    for rid in to_delete:
        del store[ATTENDANCE_COLLECTION][rid]
    
    del store[CLASSES_COLLECTION][class_id]
    return True

# Attendance CRUD operations
def create_attendance_record(store: dict[str, Any], data: AttendanceRequest) -> dict:
    # Verify student exists
    if data.student_id not in store[STUDENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Verify class exists
    if data.class_id not in store[CLASSES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check for duplicate (student_id, class_id, class_date)
    for record in store[ATTENDANCE_COLLECTION].values():
        if (record["student_id"] == data.student_id and 
            record["class_id"] == data.class_id and 
            record["class_date"] == data.class_date.isoformat()):
            raise HTTPException(status_code=400, detail="Attendance record already exists for this student, class, and date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "class_date": data.class_date.isoformat(),
        "check_in_time": data.check_in_time.isoformat() if data.check_in_time else None,
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_COLLECTION][record_id] = record
    
    # Add student and class names for response
    student = store[STUDENTS_COLLECTION][data.student_id]
    class_obj = store[CLASSES_COLLECTION][data.class_id]
    record["student_name"] = f"{student['first_name']} {student['last_name']}"
    record["class_name"] = class_obj["class_name"]
    
    return record

def get_attendance_records(store: dict[str, Any], student_id: str = None, class_id: str = None,
                          date_from: date = None, date_to: date = None, status: str = None,
                          recording_method: str = None, sort_by: str = "recorded_at",
                          order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ATTENDANCE_COLLECTION].values())

    # Add student and class names
    for item in items:
        student = store[STUDENTS_COLLECTION].get(item["student_id"])
        class_obj = store[CLASSES_COLLECTION].get(item["class_id"])
        item["student_name"] = f"{student['first_name']} {student['last_name']}" if student else "Unknown Student"
        item["class_name"] = class_obj["class_name"] if class_obj else "Unknown Class"

    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]

    # Filter by class_id
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]

    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("class_date") >= date_from.isoformat()]
    if date_to:
        items = [i for i in items if i.get("class_date") <= date_to.isoformat()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by recording method
    if recording_method:
        items = [i for i in items if i.get("recording_method") == recording_method]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "attendance_records": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if record:
        # Add student and class names
        student = store[STUDENTS_COLLECTION].get(record["student_id"])
        class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
        record["student_name"] = f"{student['first_name']} {student['last_name']}" if student else "Unknown Student"
        record["class_name"] = class_obj["class_name"] if class_obj else "Unknown Class"
    return record

def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "check_in_time" in update_data and update_data["check_in_time"]:
        update_data["check_in_time"] = update_data["check_in_time"].isoformat()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add student and class names
    student = store[STUDENTS_COLLECTION].get(record["student_id"])
    class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
    record["student_name"] = f"{student['first_name']} {student['last_name']}" if student else "Unknown Student"
    record["class_name"] = class_obj["class_name"] if class_obj else "Unknown Class"
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[INSTRUCTORS_COLLECTION]:
        return  # Already seeded
    
    # Create instructors first
    instructor1 = create_instructor(store, InstructorRequest(
        employee_id="EMP001",
        first_name="Dr. Sarah",
        last_name="Johnson",
        email="sarah.johnson@university.edu",
        department="Computer Science",
        phone="+1-555-0101",
        status="active"
    ))
    
    instructor2 = create_instructor(store, InstructorRequest(
        employee_id="EMP002",
        first_name="Prof. Michael",
        last_name="Chen",
        email="michael.chen@university.edu",
        department="Mathematics",
        phone="+1-555-0102",
        status="active"
    ))
    
    instructor3 = create_instructor(store, InstructorRequest(
        employee_id="EMP003",
        first_name="Dr. Emily",
        last_name="Rodriguez",
        email="emily.rodriguez@university.edu",
        department="Physics",
        phone="+1-555-0103",
        status="active"
    ))
    
    # Create students
    student1 = create_student(store, StudentRequest(
        student_id="STU001",
        first_name="Alice",
        last_name="Smith",
        email="alice.smith@student.edu",
        department="Computer Science",
        phone="+1-555-0201",
        status="active"
    ))
    
    student2 = create_student(store, StudentRequest(
        student_id="STU002",
        first_name="Bob",
        last_name="Wilson",
        email="bob.wilson@student.edu",
        department="Computer Science",
        phone="+1-555-0202",
        status="active"
    ))
    
    student3 = create_student(store, StudentRequest(
        student_id="STU003",
        first_name="Carol",
        last_name="Davis",
        email="carol.davis@student.edu",
        department="Mathematics",
        phone="+1-555-0203",
        status="active"
    ))
    
    student4 = create_student(store, StudentRequest(
        student_id="STU004",
        first_name="David",
        last_name="Brown",
        email="david.brown@student.edu",
        department="Physics",
        phone="+1-555-0204",
        status="active"
    ))
    
    # Create classes
    class1 = create_class(store, ClassRequest(
        class_code="CS101",
        class_name="Introduction to Programming",
        instructor_id=instructor1["id"],
        department="Computer Science",
        start_time=time(9, 0),
        end_time=time(10, 30),
        room="Room 101",
        days_of_week=["monday", "wednesday", "friday"],
        capacity=30,
        status="active"
    ))
    
    class2 = create_class(store, ClassRequest(
        class_code="MATH201",
        class_name="Calculus II",
        instructor_id=instructor2["id"],
        department="Mathematics",
        start_time=time(11, 0),
        end_time=time(12, 30),
        room="Room 201",
        days_of_week=["tuesday", "thursday"],
        capacity=25,
        status="active"
    ))
    
    class3 = create_class(store, ClassRequest(
        class_code="PHYS301",
        class_name="Quantum Mechanics",
        instructor_id=instructor3["id"],
        department="Physics",
        start_time=time(14, 0),
        end_time=time(15, 30),
        room="Room 301",
        days_of_week=["monday", "wednesday"],
        capacity=20,
        status="active"
    ))
    
    # Create attendance records
    today = date.today()
    yesterday = today - timedelta(days=1)
    two_days_ago = today - timedelta(days=2)
    
    create_attendance_record(store, AttendanceRequest(
        student_id=student1["id"],
        class_id=class1["id"],
        class_date=yesterday,
        status="present",
        recording_method="manual",
        check_in_time=time(9, 5),
        instructor_notes="On time"
    ))
    
    create_attendance_record(store, AttendanceRequest(
        student_id=student2["id"],
        class_id=class1["id"],
        class_date=yesterday,
        status="late",
        recording_method="self_checkin",
        check_in_time=time(9, 15),
        instructor_notes="Arrived 15 minutes late"
    ))
    
    create_attendance_record(store, AttendanceRequest(
        student_id=student3["id"],
        class_id=class2["id"],
        class_date=two_days_ago,
        status="present",
        recording_method="biometric",
        check_in_time=time(11, 0),
        instructor_notes="Perfect attendance"
    ))
    
    create_attendance_record(store, AttendanceRequest(
        student_id=student4["id"],
        class_id=class3["id"],
        class_date=yesterday,
        status="absent",
        recording_method="manual",
        absence_reason="Sick",
        instructor_notes="Excused absence due to illness"
    ))