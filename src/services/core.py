import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    StudentRequest, ClassRequest, AttendanceRequest, BulkAttendanceRequest,
    StaffRequest, ApplicationRequest
)

# Collection keys
STUDENTS_COLLECTION = "students"
CLASSES_COLLECTION = "classes"
ATTENDANCE_COLLECTION = "attendance"
STAFF_COLLECTION = "staff"
APPLICATIONS_COLLECTION = "applications"

# Student functions
def _next_student_id(store: dict[str, Any]) -> str:
    count = len(store[STUDENTS_COLLECTION])
    return f"STU-{count + 1:04d}"

def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Validate class exists
    if not store[CLASSES_COLLECTION].get(data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": _next_student_id(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    # Add computed fields
    record["full_name"] = f"{data.first_name} {data.last_name}"
    
    # Get class name
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    record["class_name"] = class_obj["name"] if class_obj else None
    
    store[STUDENTS_COLLECTION][record_id] = record
    return record

def get_students(store: dict[str, Any], search: str = None, class_id: str = None,
                status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Search by name or student ID
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("student_id", "").lower() or
            search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()
        )]
    
    # Filter by class
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last name, first name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
    # Add class names
    for item in items:
        class_obj = store[CLASSES_COLLECTION].get(item.get("class_id"))
        item["class_name"] = class_obj["name"] if class_obj else None
        item["full_name"] = f"{item.get('first_name', '')} {item.get('last_name', '')}"
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "students": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Add computed fields
    class_obj = store[CLASSES_COLLECTION].get(record.get("class_id"))
    record["class_name"] = class_obj["name"] if class_obj else None
    record["full_name"] = f"{record.get('first_name', '')} {record.get('last_name', '')}"
    
    return record

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Validate class exists
    if not store[CLASSES_COLLECTION].get(data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Update fields (student_id is immutable)
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    record["full_name"] = f"{data.first_name} {data.last_name}"
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    record["class_name"] = class_obj["name"] if class_obj else None
    
    return record

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS_COLLECTION]:
        return False
    
    # Soft delete by setting status to inactive
    store[STUDENTS_COLLECTION][student_id]["status"] = "inactive"
    store[STUDENTS_COLLECTION][student_id]["updated_at"] = datetime.utcnow()
    
    # Remove attendance records
    attendance_to_remove = [
        att_id for att_id, att in store[ATTENDANCE_COLLECTION].items()
        if att.get("student_id") == student_id
    ]
    for att_id in attendance_to_remove:
        del store[ATTENDANCE_COLLECTION][att_id]
    
    return True

# Class functions
def create_class(store: dict[str, Any], data: ClassRequest) -> dict:
    # Validate teacher exists if provided
    if data.teacher_id and not store[STAFF_COLLECTION].get(data.teacher_id):
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Check teacher role if provided
    if data.teacher_id:
        teacher = store[STAFF_COLLECTION].get(data.teacher_id)
        if teacher and teacher.get("role") != "teacher":
            raise HTTPException(status_code=422, detail="Staff member must be a teacher")
    
    # Check unique name + academic year
    for class_obj in store[CLASSES_COLLECTION].values():
        if (class_obj.get("name") == data.name and 
            class_obj.get("academic_year") == data.academic_year):
            raise HTTPException(status_code=422, detail="Class name must be unique within academic year")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    teacher = store[STAFF_COLLECTION].get(data.teacher_id) if data.teacher_id else None
    record["teacher_name"] = f"{teacher.get('first_name', '')} {teacher.get('last_name', '')}" if teacher else None
    record["current_enrollment"] = 0  # Will be calculated
    
    store[CLASSES_COLLECTION][record_id] = record
    return record

def get_classes(store: dict[str, Any], academic_year: str = None, grade: str = None) -> dict:
    items = list(store[CLASSES_COLLECTION].values())
    
    # Filter by academic year
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    # Filter by grade
    if grade:
        items = [i for i in items if i.get("grade") == grade]
    
    # Add computed fields
    for item in items:
        # Teacher name
        teacher = store[STAFF_COLLECTION].get(item.get("teacher_id")) if item.get("teacher_id") else None
        item["teacher_name"] = f"{teacher.get('first_name', '')} {teacher.get('last_name', '')}" if teacher else None
        
        # Current enrollment
        enrollment = len([s for s in store[STUDENTS_COLLECTION].values() 
                         if s.get("class_id") == item["id"] and s.get("status") == "active"])
        item["current_enrollment"] = enrollment
    
    return {"classes": items}

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    
    # Add computed fields
    teacher = store[STAFF_COLLECTION].get(record.get("teacher_id")) if record.get("teacher_id") else None
    record["teacher_name"] = f"{teacher.get('first_name', '')} {teacher.get('last_name', '')}" if teacher else None
    
    enrollment = len([s for s in store[STUDENTS_COLLECTION].values() 
                     if s.get("class_id") == class_id and s.get("status") == "active"])
    record["current_enrollment"] = enrollment
    
    return record

# Attendance functions
def create_attendance(store: dict[str, Any], data: AttendanceRequest) -> dict:
    # Validate student and class exist
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    if not store[CLASSES_COLLECTION].get(data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check for duplicate
    for att in store[ATTENDANCE_COLLECTION].values():
        if (att.get("student_id") == data.student_id and 
            att.get("class_id") == data.class_id and
            att.get("date") == data.date.isoformat()):
            raise HTTPException(status_code=422, detail="Attendance already recorded for this student on this date")
    
    # Validate date not in future
    if data.date > date.today():
        raise HTTPException(status_code=422, detail="Cannot mark attendance for future dates")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "class_id": data.class_id,
        "date": data.date.isoformat(),
        "status": data.status,
        "notes": data.notes,
        "marked_by": None,  # Would be set from auth context
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    student = store[STUDENTS_COLLECTION].get(data.student_id)
    record["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}" if student else None
    
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    record["class_name"] = class_obj.get("name") if class_obj else None
    
    record["marked_by_name"] = None  # Would be set from auth context
    
    store[ATTENDANCE_COLLECTION][record_id] = record
    return record

def get_attendance(store: dict[str, Any], class_id: str = None, student_id: str = None,
                  date: str = None, date_from: str = None, date_to: str = None,
                  page: int = 1, page_size: int = 50) -> dict:
    items = list(store[ATTENDANCE_COLLECTION].values())
    
    # Filter by class
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    # Filter by student
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by date
    if date:
        items = [i for i in items if i.get("date") == date]
    
    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("date", "") >= date_from]
    if date_to:
        items = [i for i in items if i.get("date", "") <= date_to]
    
    # Add computed fields
    for item in items:
        student = store[STUDENTS_COLLECTION].get(item.get("student_id"))
        item["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}" if student else None
        
        class_obj = store[CLASSES_COLLECTION].get(item.get("class_id"))
        item["class_name"] = class_obj.get("name") if class_obj else None
        
        item["marked_by_name"] = None  # Would be set from auth context
    
    # Sort by date desc, then student name
    items.sort(key=lambda i: (i.get("date", ""), i.get("student_name", "")), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "attendance": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def mark_class_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    # Validate class exists
    if not store[CLASSES_COLLECTION].get(data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Validate all students belong to this class
    class_students = [s for s in store[STUDENTS_COLLECTION].values() 
                     if s.get("class_id") == data.class_id and s.get("status") == "active"]
    class_student_ids = {s["id"] for s in class_students}
    
    for record in data.records:
        if record.student_id not in class_student_ids:
            raise HTTPException(status_code=422, detail=f"Student {record.student_id} is not in this class")
    
    # Validate date not in future
    if data.date > date.today():
        raise HTTPException(status_code=422, detail="Cannot mark attendance for future dates")
    
    marked_count = 0
    for record in data.records:
        # Check if attendance already exists
        existing = None
        for att_id, att in store[ATTENDANCE_COLLECTION].items():
            if (att.get("student_id") == record.student_id and 
                att.get("class_id") == data.class_id and
                att.get("date") == data.date.isoformat()):
                existing = att_id
                break
        
        now = datetime.utcnow()
        if existing:
            # Update existing
            store[ATTENDANCE_COLLECTION][existing]["status"] = record.status
            store[ATTENDANCE_COLLECTION][existing]["updated_at"] = now
        else:
            # Create new
            att_id = str(uuid.uuid4())
            store[ATTENDANCE_COLLECTION][att_id] = {
                "id": att_id,
                "student_id": record.student_id,
                "class_id": data.class_id,
                "date": data.date.isoformat(),
                "status": record.status,
                "notes": None,
                "marked_by": None,
                "created_at": now,
                "updated_at": now,
            }
        
        marked_count += 1
    
    return {
        "marked_count": marked_count,
        "class_id": data.class_id,
        "date": data.date.isoformat()
    }

# Staff functions
def _next_employee_id(store: dict[str, Any]) -> str:
    count = len(store[STAFF_COLLECTION])
    return f"EMP-{count + 1:04d}"

def create_staff(store: dict[str, Any], data: StaffRequest) -> dict:
    # Validate unique email
    for staff in store[STAFF_COLLECTION].values():
        if staff.get("email") == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_employee_id(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["full_name"] = f"{data.first_name} {data.last_name}"
    record["classes_assigned"] = []  # Will be calculated
    
    store[STAFF_COLLECTION][record_id] = record
    return record

def get_staff(store: dict[str, Any], search: str = None, role: str = None,
             active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STAFF_COLLECTION].values())
    
    # Search by name or employee ID
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("employee_id", "").lower() or
            search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()
        )]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by active status
    if active is not None:
        items = [i for i in items if i.get("active") == active]
    
    # Add computed fields
    for item in items:
        item["full_name"] = f"{item.get('first_name', '')} {item.get('last_name', '')}"
        
        # Classes assigned (for teachers)
        if item.get("role") == "teacher":
            assigned_classes = [c.get("name", "") for c in store[CLASSES_COLLECTION].values() 
                              if c.get("teacher_id") == item["id"]]
            item["classes_assigned"] = assigned_classes
        else:
            item["classes_assigned"] = []
    
    # Sort by last name, first name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "staff": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_staff_member(store: dict[str, Any], staff_id: str) -> Optional[dict]:
    record = store[STAFF_COLLECTION].get(staff_id)
    if not record:
        return None
    
    # Add computed fields
    record["full_name"] = f"{record.get('first_name', '')} {record.get('last_name', '')}"
    
    if record.get("role") == "teacher":
        assigned_classes = [c.get("name", "") for c in store[CLASSES_COLLECTION].values() 
                          if c.get("teacher_id") == staff_id]
        record["classes_assigned"] = assigned_classes
    else:
        record["classes_assigned"] = []
    
    return record

def update_staff(store: dict[str, Any], staff_id: str, data: StaffRequest) -> Optional[dict]:
    record = store[STAFF_COLLECTION].get(staff_id)
    if not record:
        return None
    
    # Validate unique email if changed
    if data.email != record.get("email"):
        for staff in store[STAFF_COLLECTION].values():
            if staff.get("email") == data.email and staff["id"] != staff_id:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields (employee_id is immutable)
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    record["full_name"] = f"{data.first_name} {data.last_name}"
    
    if record.get("role") == "teacher":
        assigned_classes = [c.get("name", "") for c in store[CLASSES_COLLECTION].values() 
                          if c.get("teacher_id") == staff_id]
        record["classes_assigned"] = assigned_classes
    else:
        record["classes_assigned"] = []
    
    return record

# Application functions
def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[APPLICATIONS_COLLECTION])
    return f"APP-{count + 1:04d}"

def create_application(store: dict[str, Any], data: ApplicationRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["applicant_full_name"] = f"{data.applicant_first_name} {data.applicant_last_name}"
    
    store[APPLICATIONS_COLLECTION][record_id] = record
    return record

def get_applications(store: dict[str, Any], search: str = None, status: str = None,
                    grade: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Search by applicant name
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("applicant_first_name", "").lower() or
            search_lower in i.get("applicant_last_name", "").lower() or
            search_lower in f"{i.get('applicant_first_name', '')} {i.get('applicant_last_name', '')}".lower()
        )]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by grade
    if grade:
        items = [i for i in items if i.get("grade_applied") == grade]
    
    # Add computed fields
    for item in items:
        item["applicant_full_name"] = f"{item.get('applicant_first_name', '')} {item.get('applicant_last_name', '')}"
    
    # Sort by created date desc
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "applications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Add computed fields
    record["applicant_full_name"] = f"{record.get('applicant_first_name', '')} {record.get('applicant_last_name', '')}"
    
    return record

def update_application(store: dict[str, Any], application_id: str, data: ApplicationRequest) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Validate status transitions
    current_status = record.get("status")
    new_status = data.status
    
    valid_transitions = {
        "pending": ["under_review"],
        "under_review": ["interview_scheduled", "rejected"],
        "interview_scheduled": ["approved", "rejected"],
        "approved": [],
        "rejected": []
    }
    
    if new_status != current_status and new_status not in valid_transitions.get(current_status, []):
        raise HTTPException(status_code=422, detail=f"Cannot transition from {current_status} to {new_status}")
    
    # Update fields (application_number is immutable)
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    record["applicant_full_name"] = f"{data.applicant_first_name} {data.applicant_last_name}"
    
    return record

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed staff first (needed for classes)
    if not store[STAFF_COLLECTION]:
        # Create sample staff
        from datetime import date
        
        staff_data = [
            StaffRequest(
                first_name="Sarah",
                last_name="Johnson",
                email="sarah.johnson@school.edu",
                phone="555-0101",
                role="principal",
                hire_date=date(2020, 1, 15),
                active=True,
                qualifications="M.Ed Educational Leadership, 15+ years experience"
            ),
            StaffRequest(
                first_name="Michael",
                last_name="Chen",
                email="michael.chen@school.edu",
                phone="555-0102",
                role="teacher",
                hire_date=date(2018, 8, 20),
                active=True,
                qualifications="B.A. Mathematics, Teaching Certificate",
                subjects=["Mathematics", "Algebra", "Geometry"]
            ),
            StaffRequest(
                first_name="Emily",
                last_name="Rodriguez",
                email="emily.rodriguez@school.edu",
                phone="555-0103",
                role="teacher",
                hire_date=date(2019, 9, 1),
                active=True,
                qualifications="B.A. English Literature, M.A. Education",
                subjects=["English", "Literature", "Writing"]
            ),
            StaffRequest(
                first_name="David",
                last_name="Thompson",
                email="david.thompson@school.edu",
                phone="555-0104",
                role="admissions_officer",
                hire_date=date(2021, 3, 10),
                active=True,
                qualifications="B.A. Communications, 5+ years admissions experience"
            )
        ]
        
        staff_ids = []
        for staff in staff_data:
            created = create_staff(store, staff)
            staff_ids.append(created["id"])
    
    # Seed classes
    if not store[CLASSES_COLLECTION]:
        # Get teacher IDs
        teachers = [s for s in store[STAFF_COLLECTION].values() if s.get("role") == "teacher"]
        
        class_data = [
            ClassRequest(
                name="Grade 5A",
                grade="5",
                academic_year="2023-2024",
                teacher_id=teachers[0]["id"] if teachers else None,
                capacity=25,
                room_number="101"
            ),
            ClassRequest(
                name="Grade 5B",
                grade="5",
                academic_year="2023-2024",
                teacher_id=teachers[1]["id"] if len(teachers) > 1 else None,
                capacity=25,
                room_number="102"
            ),
            ClassRequest(
                name="Grade 6A",
                grade="6",
                academic_year="2023-2024",
                capacity=30,
                room_number="201"
            )
        ]
        
        class_ids = []
        for class_obj in class_data:
            created = create_class(store, class_obj)
            class_ids.append(created["id"])
    
    # Seed students
    if not store[STUDENTS_COLLECTION]:
        classes = list(store[CLASSES_COLLECTION].values())
        
        student_data = [
            StudentRequest(
                first_name="Emma",
                last_name="Wilson",
                date_of_birth=date(2013, 5, 12),
                gender="female",
                class_id=classes[0]["id"] if classes else str(uuid.uuid4()),
                parent_name="Robert Wilson",
                parent_phone="555-1001",
                parent_email="robert.wilson@email.com",
                address="123 Oak Street, Springfield, IL 62701",
                status="active"
            ),
            StudentRequest(
                first_name="Liam",
                last_name="Garcia",
                date_of_birth=date(2013, 8, 23),
                gender="male",
                class_id=classes[0]["id"] if classes else str(uuid.uuid4()),
                parent_name="Maria Garcia",
                parent_phone="555-1002",
                parent_email="maria.garcia@email.com",
                address="456 Maple Avenue, Springfield, IL 62702",
                status="active"
            ),
            StudentRequest(
                first_name="Olivia",
                last_name="Brown",
                date_of_birth=date(2012, 11, 8),
                gender="female",
                class_id=classes[1]["id"] if len(classes) > 1 else classes[0]["id"] if classes else str(uuid.uuid4()),
                parent_name="James Brown",
                parent_phone="555-1003",
                parent_email="james.brown@email.com",
                address="789 Pine Road, Springfield, IL 62703",
                status="active"
            ),
            StudentRequest(
                first_name="Noah",
                last_name="Davis",
                date_of_birth=date(2012, 2, 14),
                gender="male",
                class_id=classes[1]["id"] if len(classes) > 1 else classes[0]["id"] if classes else str(uuid.uuid4()),
                parent_name="Lisa Davis",
                parent_phone="555-1004",
                parent_email="lisa.davis@email.com",
                address="321 Elm Street, Springfield, IL 62704",
                status="active"
            )
        ]
        
        student_ids = []
        for student in student_data:
            created = create_student(store, student)
            student_ids.append(created["id"])
    
    # Seed attendance records
    if not store[ATTENDANCE_COLLECTION]:
        students = list(store[STUDENTS_COLLECTION].values())
        today = date.today()
        
        # Create attendance for last 3 days
        for i in range(3):
            attendance_date = today - timedelta(days=i+1)
            for student in students:
                attendance_data = AttendanceRequest(
                    student_id=student["id"],
                    class_id=student["class_id"],
                    date=attendance_date,
                    status="present" if i < 2 else "late",  # Mix of statuses
                    notes="Regular attendance" if i < 2 else "Arrived 10 minutes late"
                )
                create_attendance(store, attendance_data)
    
    # Seed applications
    if not store[APPLICATIONS_COLLECTION]:
        application_data = [
            ApplicationRequest(
                applicant_first_name="Sofia",
                applicant_last_name="Martinez",
                date_of_birth=date(2014, 6, 15),
                grade_applied="4",
                parent_name="Carlos Martinez",
                parent_email="carlos.martinez@email.com",
                parent_phone="555-2001",
                address="567 Cedar Lane, Springfield, IL 62705",
                previous_school="Riverside Elementary",
                status="pending"
            ),
            ApplicationRequest(
                applicant_first_name="Ethan",
                applicant_last_name="Anderson",
                date_of_birth=date(2013, 9, 3),
                grade_applied="5",
                parent_name="Jennifer Anderson",
                parent_email="jennifer.anderson@email.com",
                parent_phone="555-2002",
                address="890 Birch Avenue, Springfield, IL 62706",
                previous_school="Lincoln Elementary",
                status="under_review"
            ),
            ApplicationRequest(
                applicant_first_name="Ava",
                applicant_last_name="Taylor",
                date_of_birth=date(2012, 12, 20),
                grade_applied="6",
                parent_name="Michael Taylor",
                parent_email="michael.taylor@email.com",
                parent_phone="555-2003",
                address="234 Walnut Street, Springfield, IL 62707",
                previous_school="Washington Elementary",
                status="interview_scheduled",
                interview_date=datetime(2024, 2, 15, 10, 0, 0)
            )
        ]
        
        for application in application_data:
            create_application(store, application)