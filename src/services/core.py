import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import *
from src.database import get_store
from fastapi import HTTPException

# Student Management
_STUDENTS_COLLECTION = "students"

def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[_STUDENTS_COLLECTION])
    return f"STU-{count + 1:06d}"

def _calculate_profile_completion(student_data: dict) -> int:
    """Calculate profile completion percentage based on filled optional fields."""
    optional_fields = [
        "phone", "date_of_birth", "address", "emergency_contact_name", 
        "emergency_contact_phone", "learning_preferences", "accessibility_needs"
    ]
    filled_count = sum(1 for field in optional_fields if student_data.get(field))
    base_percentage = 20  # Basic required fields
    optional_percentage = int((filled_count / len(optional_fields)) * 80)
    return base_percentage + optional_percentage

def _get_student_enrollment_status(store: dict[str, Any], student_id: str) -> str:
    """Determine student enrollment status from their enrollments."""
    enrollments = [e for e in store["enrollments"].values() if e["student_id"] == student_id]
    if not enrollments:
        return "not_enrolled"
    
    active_statuses = ["pending", "enrolled", "waitlisted"]
    has_active = any(e["status"] in active_statuses for e in enrollments)
    if has_active:
        return "enrolled"
    
    has_completed = any(e["status"] == "completed" for e in enrollments)
    if has_completed:
        return "completed"
    
    return "not_enrolled"

def create_student(store: dict[str, Any], data: CreateStudentRequest) -> dict:
    # Check email uniqueness
    for student in store[_STUDENTS_COLLECTION].values():
        if student["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already registered")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password (simplified - in production use proper hashing)
    password_hash = f"hashed_{data.password}"
    
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password_hash": password_hash,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth.isoformat() if data.date_of_birth else None,
        "address": data.address,
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "status": "pending",
        "email_verified": False,
        "email_verified_at": None,
        "learning_preferences": None,
        "accessibility_needs": None,
        "created_at": now,
        "updated_at": now,
    }
    
    record["profile_completion_percentage"] = _calculate_profile_completion(record)
    record["enrollment_status"] = "not_enrolled"
    
    store[_STUDENTS_COLLECTION][record_id] = record
    return record

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if student:
        student_copy = student.copy()
        student_copy["enrollment_status"] = _get_student_enrollment_status(store, student_id)
        if student_copy.get("date_of_birth"):
            student_copy["date_of_birth"] = datetime.fromisoformat(student_copy["date_of_birth"]).date()
        return student_copy
    return None

def get_students(store: dict[str, Any], search: str = None, status: str = None,
                enrollment_status: str = None, sort_by: str = "created_at", 
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_STUDENTS_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        item["enrollment_status"] = _get_student_enrollment_status(store, item["id"])
        if item.get("date_of_birth"):
            item["date_of_birth"] = datetime.fromisoformat(item["date_of_birth"]).date()
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower() or
                search_lower in i.get("email", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Enrollment status filter
    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]
    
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
        "pages": (total + page_size - 1) // page_size
    }

def update_student(store: dict[str, Any], student_id: str, data: UpdateStudentRequest) -> Optional[dict]:
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "date_of_birth" and value:
            student[field] = value.isoformat()
        else:
            student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    student["profile_completion_percentage"] = _calculate_profile_completion(student)
    
    student_copy = student.copy()
    student_copy["enrollment_status"] = _get_student_enrollment_status(store, student_id)
    if student_copy.get("date_of_birth"):
        student_copy["date_of_birth"] = datetime.fromisoformat(student_copy["date_of_birth"]).date()
    return student_copy

def verify_student_email(store: dict[str, Any], student_id: str) -> None:
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if student:
        student["email_verified"] = True
        student["email_verified_at"] = datetime.utcnow()
        student["updated_at"] = datetime.utcnow()

# Course Management
_COURSES_COLLECTION = "courses"

def _calculate_current_enrollment(store: dict[str, Any], course_id: str) -> int:
    """Calculate current enrollment count for a course."""
    active_statuses = ["enrolled", "waitlisted"]
    return len([e for e in store["enrollments"].values() 
               if e["course_id"] == course_id and e["status"] in active_statuses])

def create_course(store: dict[str, Any], data: CreateCourseRequest) -> dict:
    # Check code uniqueness
    for course in store[_COURSES_COLLECTION].values():
        if course["code"] == data.code:
            raise HTTPException(status_code=422, detail="Course code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "code": data.code,
        "description": data.description,
        "category": data.category,
        "level": data.level,
        "credits": data.credits,
        "max_enrollment": data.max_enrollment,
        "current_enrollment": 0,
        "prerequisites": data.prerequisites,
        "schedule": data.schedule,
        "instructor": data.instructor,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COURSES_COLLECTION][record_id] = record
    return record

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store[_COURSES_COLLECTION].get(course_id)
    if course:
        course_copy = course.copy()
        course_copy["current_enrollment"] = _calculate_current_enrollment(store, course_id)
        return course_copy
    return None

def get_courses(store: dict[str, Any], search: str = None, category: str = None,
               level: str = None, status: str = None, available_only: bool = False,
               sort_by: str = "name", order: str = "asc", page: int = 1, 
               page_size: int = 20) -> dict:
    items = list(store[_COURSES_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        item["current_enrollment"] = _calculate_current_enrollment(store, item["id"])
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("name", "").lower() or
                search_lower in i.get("code", "").lower()]
    
    # Category filter
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Level filter
    if level:
        items = [i for i in items if i.get("level") == level]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Available only filter
    if available_only:
        items = [i for i in items if not i.get("max_enrollment") or 
                i["current_enrollment"] < i["max_enrollment"]]
    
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
        "pages": (total + page_size - 1) // page_size
    }

def update_course(store: dict[str, Any], course_id: str, data: UpdateCourseRequest) -> Optional[dict]:
    course = store[_COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    # Validate prerequisites exist
    if data.prerequisites:
        for prereq_id in data.prerequisites:
            if prereq_id not in store[_COURSES_COLLECTION]:
                raise HTTPException(status_code=422, detail=f"Prerequisite course {prereq_id} not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        course[field] = value
    
    course["updated_at"] = datetime.utcnow()
    
    course_copy = course.copy()
    course_copy["current_enrollment"] = _calculate_current_enrollment(store, course_id)
    return course_copy

# Enrollment Management
_ENROLLMENTS_COLLECTION = "enrollments"

def _next_enrollment_number(store: dict[str, Any]) -> str:
    count = len(store[_ENROLLMENTS_COLLECTION])
    return f"ENR-{count + 1:06d}"

def _validate_prerequisites(store: dict[str, Any], student_id: str, course_id: str) -> bool:
    """Check if student has completed all prerequisites for a course."""
    course = store[_COURSES_COLLECTION].get(course_id)
    if not course or not course.get("prerequisites"):
        return True
    
    student_enrollments = [e for e in store[_ENROLLMENTS_COLLECTION].values() 
                          if e["student_id"] == student_id and e["status"] == "completed"]
    completed_courses = {e["course_id"] for e in student_enrollments}
    
    return all(prereq in completed_courses for prereq in course["prerequisites"])

def create_enrollment(store: dict[str, Any], data: CreateEnrollmentRequest) -> dict:
    # Validate student exists
    if data.student_id not in store[_STUDENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate course exists
    if data.course_id not in store[_COURSES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check prerequisites
    if not _validate_prerequisites(store, data.student_id, data.course_id):
        raise HTTPException(status_code=422, detail="Prerequisites not met")
    
    # Check for duplicate enrollment
    existing = [e for e in store[_ENROLLMENTS_COLLECTION].values() 
               if e["student_id"] == data.student_id and e["course_id"] == data.course_id 
               and e["status"] not in ["dropped"]]
    if existing:
        raise HTTPException(status_code=422, detail="Student already enrolled in this course")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    course = store[_COURSES_COLLECTION][data.course_id]
    current_enrollment = _calculate_current_enrollment(store, data.course_id)
    
    # Determine status based on availability
    status = "pending"
    if course.get("max_enrollment") and current_enrollment >= course["max_enrollment"]:
        status = "waitlisted"
    else:
        status = "enrolled"
    
    record = {
        "id": record_id,
        "enrollment_number": _next_enrollment_number(store),
        "student_id": data.student_id,
        "course_id": data.course_id,
        "status": status,
        "semester": data.semester,
        "grade": None,
        "completion_date": None,
        "notes": data.notes,
        "enrolled_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields for response
    student = store[_STUDENTS_COLLECTION][data.student_id]
    record["student_name"] = f"{student['first_name']} {student['last_name']}"
    record["course_name"] = course["name"]
    record["course_code"] = course["code"]
    
    store[_ENROLLMENTS_COLLECTION][record_id] = record
    return record

def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    enrollment = store[_ENROLLMENTS_COLLECTION].get(enrollment_id)
    if enrollment:
        enrollment_copy = enrollment.copy()
        student = store[_STUDENTS_COLLECTION].get(enrollment["student_id"])
        course = store[_COURSES_COLLECTION].get(enrollment["course_id"])
        
        if student:
            enrollment_copy["student_name"] = f"{student['first_name']} {student['last_name']}"
        if course:
            enrollment_copy["course_name"] = course["name"]
            enrollment_copy["course_code"] = course["code"]
        
        if enrollment_copy.get("completion_date"):
            enrollment_copy["completion_date"] = datetime.fromisoformat(enrollment_copy["completion_date"]).date()
        
        return enrollment_copy
    return None

def get_enrollments(store: dict[str, Any], student_id: str = None, course_id: str = None,
                   status: str = None, semester: str = None, sort_by: str = "enrolled_at",
                   order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ENROLLMENTS_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        student = store[_STUDENTS_COLLECTION].get(item["student_id"])
        course = store[_COURSES_COLLECTION].get(item["course_id"])
        
        if student:
            item["student_name"] = f"{student['first_name']} {student['last_name']}"
        if course:
            item["course_name"] = course["name"]
            item["course_code"] = course["code"]
        
        if item.get("completion_date"):
            item["completion_date"] = datetime.fromisoformat(item["completion_date"]).date()
    
    # Filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if semester:
        items = [i for i in items if i.get("semester") == semester]
    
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
        "pages": (total + page_size - 1) // page_size
    }

def update_enrollment(store: dict[str, Any], enrollment_id: str, data: UpdateEnrollmentRequest) -> Optional[dict]:
    enrollment = store[_ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "completion_date" and value:
            enrollment[field] = value.isoformat()
        else:
            enrollment[field] = value
    
    enrollment["updated_at"] = datetime.utcnow()
    
    return get_enrollment(store, enrollment_id)

def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store[_ENROLLMENTS_COLLECTION]:
        return False
    
    enrollment = store[_ENROLLMENTS_COLLECTION][enrollment_id]
    enrollment["status"] = "dropped"
    enrollment["updated_at"] = datetime.utcnow()
    return True

# Document Management
_DOCUMENTS_COLLECTION = "documents"

def upload_document(store: dict[str, Any], data: UploadDocumentRequest, 
                   filename: str, content_type: str) -> dict:
    # Validate student exists
    if data.student_id not in store[_STUDENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "document_type": data.document_type,
        "filename": filename or f"document_{record_id}",
        "file_size": len(data.file),
        "mime_type": content_type or "application/octet-stream",
        "file_url": f"/documents/{record_id}/download",
        "description": data.description,
        "status": "pending",
        "verification_notes": None,
        "verified_by": None,
        "verified_at": None,
        "uploaded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed field
    student = store[_STUDENTS_COLLECTION][data.student_id]
    record["student_name"] = f"{student['first_name']} {student['last_name']}"
    
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if document:
        document_copy = document.copy()
        student = store[_STUDENTS_COLLECTION].get(document["student_id"])
        
        if student:
            document_copy["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        return document_copy
    return None

def get_documents(store: dict[str, Any], student_id: str = None, document_type: str = None,
                 status: str = None, sort_by: str = "uploaded_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        student = store[_STUDENTS_COLLECTION].get(item["student_id"])
        if student:
            item["student_name"] = f"{student['first_name']} {student['last_name']}"
    
    # Filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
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
        "pages": (total + page_size - 1) // page_size
    }

def update_document_status(store: dict[str, Any], document_id: str, data: UpdateDocumentRequest) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        document[field] = value
    
    if data.status == "verified":
        document["verified_at"] = datetime.utcnow()
    
    document["updated_at"] = datetime.utcnow()
    
    return get_document(store, document_id)

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[_STUDENTS_COLLECTION]:
        return
    
    # Create sample students
    students_data = [
        {
            "first_name": "Alice",
            "last_name": "Johnson",
            "email": "alice.johnson@email.com",
            "password": "password123",
            "phone": "+1-555-0101",
            "address": "123 Oak Street, Springfield, IL 62701"
        },
        {
            "first_name": "Bob",
            "last_name": "Smith",
            "email": "bob.smith@email.com",
            "password": "password123",
            "phone": "+1-555-0102",
            "date_of_birth": date(1995, 8, 15)
        },
        {
            "first_name": "Carol",
            "last_name": "Davis",
            "email": "carol.davis@email.com",
            "password": "password123",
            "emergency_contact_name": "John Davis",
            "emergency_contact_phone": "+1-555-0201"
        },
        {
            "first_name": "David",
            "last_name": "Wilson",
            "email": "david.wilson@email.com",
            "password": "password123",
            "phone": "+1-555-0103",
            "address": "789 Pine Avenue, Boston, MA 02101",
            "date_of_birth": date(1992, 12, 3)
        }
    ]
    
    for student_data in students_data:
        create_student(store, CreateStudentRequest(**student_data))
    
    # Create sample courses
    courses_data = [
        {
            "name": "Introduction to Python Programming",
            "code": "CS101",
            "description": "Learn the fundamentals of Python programming language",
            "category": "technology",
            "level": "beginner",
            "credits": 3,
            "max_enrollment": 25,
            "instructor": "Dr. Sarah Thompson"
        },
        {
            "name": "Calculus I",
            "code": "MATH201",
            "description": "Introduction to differential and integral calculus",
            "category": "mathematics",
            "level": "intermediate",
            "credits": 4,
            "max_enrollment": 30,
            "instructor": "Prof. Michael Chen"
        },
        {
            "name": "Business Ethics",
            "code": "BUS301",
            "description": "Ethical decision making in business contexts",
            "category": "business",
            "level": "advanced",
            "credits": 3,
            "max_enrollment": 20,
            "instructor": "Dr. Jennifer Martinez"
        },
        {
            "name": "English Composition",
            "code": "ENG101",
            "description": "Academic writing and communication skills",
            "category": "language",
            "level": "beginner",
            "credits": 3,
            "max_enrollment": 22,
            "instructor": "Prof. Robert Anderson"
        }
    ]
    
    created_courses = []
    for course_data in courses_data:
        course = create_course(store, CreateCourseRequest(**course_data))
        created_courses.append(course)
    
    # Create sample enrollments
    student_ids = list(store[_STUDENTS_COLLECTION].keys())
    course_ids = [c["id"] for c in created_courses]
    
    enrollments_data = [
        {
            "student_id": student_ids[0],
            "course_id": course_ids[0],
            "semester": "Fall 2024",
            "notes": "Regular enrollment"
        },
        {
            "student_id": student_ids[0],
            "course_id": course_ids[3],
            "semester": "Fall 2024"
        },
        {
            "student_id": student_ids[1],
            "course_id": course_ids[1],
            "semester": "Spring 2024",
            "notes": "Transfer student"
        },
        {
            "student_id": student_ids[2],
            "course_id": course_ids[2],
            "semester": "Fall 2024"
        },
        {
            "student_id": student_ids[3],
            "course_id": course_ids[0],
            "semester": "Fall 2024"
        }
    ]
    
    for enrollment_data in enrollments_data:
        create_enrollment(store, CreateEnrollmentRequest(**enrollment_data))