import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile
from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest,
    RegistrationCreateRequest, DocumentVerifyRequest
)

_STUDENTS_COLLECTION = "students"
_PROGRAMS_COLLECTION = "programs"
_COURSES_COLLECTION = "courses"
_REGISTRATIONS_COLLECTION = "registrations"
_DOCUMENTS_COLLECTION = "documents"

# Student operations
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    # Check if email already exists
    for student in store[_STUDENTS_COLLECTION].values():
        if student["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Verify program exists
    program = store[_PROGRAMS_COLLECTION].get(data.program_id)
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate profile completion percentage
    completion_pct = _calculate_profile_completion(data.model_dump())
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "profile_completion_pct": completion_pct,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS_COLLECTION][record_id] = record
    
    # Add program data for response
    record_with_program = record.copy()
    record_with_program["program"] = program
    return record_with_program

def get_students(store: dict[str, Any], search: str = None, program_type: str = None,
                status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_STUDENTS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("legal_name", "").lower() or
                search_lower in i.get("email", "").lower() or
                search_lower in i.get("preferred_name", "").lower()]
    
    # Filter by program type
    if program_type:
        program_ids = [p["id"] for p in store[_PROGRAMS_COLLECTION].values() 
                      if p.get("program_type") == program_type]
        items = [i for i in items if i.get("program_id") in program_ids]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Add program data to each student
    for item in items:
        program = store[_PROGRAMS_COLLECTION].get(item["program_id"])
        item["program"] = program or {}
    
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
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Add program data
    program = store[_PROGRAMS_COLLECTION].get(student["program_id"])
    student_with_program = student.copy()
    student_with_program["program"] = program or {}
    return student_with_program

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        student[field] = value
    
    # Recalculate profile completion
    student["profile_completion_pct"] = _calculate_profile_completion(student)
    student["updated_at"] = datetime.utcnow()
    
    # Add program data for response
    program = store[_PROGRAMS_COLLECTION].get(student["program_id"])
    student_with_program = student.copy()
    student_with_program["program"] = program or {}
    return student_with_program

def _calculate_profile_completion(data: dict) -> float:
    """Calculate profile completion percentage based on required fields."""
    required_fields = ["legal_name", "email", "date_of_birth", "phone", 
                      "permanent_address", "emergency_contact"]
    completed = 0
    
    for field in required_fields:
        if data.get(field):
            completed += 1
    
    return round((completed / len(required_fields)) * 100, 2)

# Program operations
def get_programs(store: dict[str, Any], program_type: str = None, active: bool = True) -> List[dict]:
    items = list(store[_PROGRAMS_COLLECTION].values())
    
    if active is not None:
        items = [i for i in items if i.get("active") == active]
    
    if program_type:
        items = [i for i in items if i.get("program_type") == program_type]
    
    items.sort(key=lambda i: i.get("name") or "", reverse=False)
    return items

def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    return store[_PROGRAMS_COLLECTION].get(program_id)

# Course operations
def get_courses(store: dict[str, Any], term: str, search: str = None, subject: str = None,
               instructor: str = None, available_only: bool = False, 
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COURSES_COLLECTION].values())
    
    # Filter by term (required)
    items = [i for i in items if i.get("term") == term]
    
    # Search by code or title
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("code", "").lower() or
                search_lower in i.get("title", "").lower()]
    
    # Filter by subject (assuming subject is part of course code)
    if subject:
        items = [i for i in items if i.get("code", "").upper().startswith(subject.upper())]
    
    # Filter by instructor
    if instructor:
        instructor_lower = instructor.lower()
        items = [i for i in items if 
                instructor_lower in i.get("instructor", "").lower()]
    
    # Filter by availability
    if available_only:
        items = [i for i in items if i.get("enrolled", 0) < i.get("capacity", 0)]
    
    # Update available field for each course
    for item in items:
        item["available"] = item.get("enrolled", 0) < item.get("capacity", 0)
    
    # Sort by code
    items.sort(key=lambda i: i.get("code") or "", reverse=False)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "courses": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Registration operations
def create_registration(store: dict[str, Any], data: RegistrationCreateRequest) -> dict:
    # Verify student exists
    student = store[_STUDENTS_COLLECTION].get(data.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Verify course exists
    course = store[_COURSES_COLLECTION].get(data.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check for duplicate registration
    for registration in store[_REGISTRATIONS_COLLECTION].values():
        if (registration["student_id"] == data.student_id and 
            registration["course_id"] == data.course_id and
            registration["status"] != "dropped"):
            raise HTTPException(status_code=400, detail="Already registered for this course")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Determine status based on capacity
    status = "registered"
    if course["enrolled"] >= course["capacity"]:
        status = "waitlisted"
        course["waitlist"] = course.get("waitlist", 0) + 1
    else:
        course["enrolled"] = course.get("enrolled", 0) + 1
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "course_id": data.course_id,
        "status": status,
        "registered_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_REGISTRATIONS_COLLECTION][record_id] = record
    
    # Add course data for response
    record_with_course = record.copy()
    record_with_course["course"] = course
    return record_with_course

def get_registrations(store: dict[str, Any], student_id: str = None, 
                     term: str = None, status: str = None) -> List[dict]:
    items = list(store[_REGISTRATIONS_COLLECTION].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by term (need to look up course term)
    if term:
        filtered_items = []
        for item in items:
            course = store[_COURSES_COLLECTION].get(item["course_id"])
            if course and course.get("term") == term:
                filtered_items.append(item)
        items = filtered_items
    
    # Add course data to each registration
    for item in items:
        course = store[_COURSES_COLLECTION].get(item["course_id"])
        item["course"] = course or {}
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return items

def delete_registration(store: dict[str, Any], registration_id: str) -> bool:
    registration = store[_REGISTRATIONS_COLLECTION].get(registration_id)
    if not registration:
        return False
    
    course = store[_COURSES_COLLECTION].get(registration["course_id"])
    if course:
        if registration["status"] == "registered":
            course["enrolled"] = max(0, course.get("enrolled", 0) - 1)
            # Promote from waitlist if available
            _promote_from_waitlist(store, registration["course_id"])
        elif registration["status"] == "waitlisted":
            course["waitlist"] = max(0, course.get("waitlist", 0) - 1)
    
    del store[_REGISTRATIONS_COLLECTION][registration_id]
    return True

def _promote_from_waitlist(store: dict[str, Any], course_id: str):
    """Promote first waitlisted student to registered status."""
    course = store[_COURSES_COLLECTION].get(course_id)
    if not course or course["enrolled"] >= course["capacity"]:
        return
    
    # Find first waitlisted registration for this course
    waitlisted = [r for r in store[_REGISTRATIONS_COLLECTION].values() 
                 if r["course_id"] == course_id and r["status"] == "waitlisted"]
    
    if waitlisted:
        # Sort by registered_at to get first in line
        waitlisted.sort(key=lambda r: r["registered_at"])
        first_waitlisted = waitlisted[0]
        
        # Promote to registered
        first_waitlisted["status"] = "registered"
        first_waitlisted["updated_at"] = datetime.utcnow()
        course["enrolled"] += 1
        course["waitlist"] = max(0, course["waitlist"] - 1)

# Document operations
async def upload_document(store: dict[str, Any], student_id: str, 
                         document_type: str, file: UploadFile) -> dict:
    # Verify student exists
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate file size (10MB max)
    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size exceeds 10MB limit")
    
    # Validate file type
    allowed_types = ["application/pdf", "image/jpeg", "image/png"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Only PDF, JPG, PNG allowed")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Read file content (in real app, would upload to S3)
    content = await file.read()
    
    record = {
        "id": record_id,
        "student_id": student_id,
        "document_type": document_type,
        "file_name": file.filename or f"document_{record_id}",
        "file_size": len(content),
        "mime_type": file.content_type,
        "upload_date": now,
        "verification_status": "pending",
        "verification_date": None,
        "verified_by": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_documents(store: dict[str, Any], student_id: str, 
                 document_type: str = None, status: str = None) -> List[dict]:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filter by student (required)
    items = [i for i in items if i.get("student_id") == student_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if status:
        items = [i for i in items if i.get("verification_status") == status]
    
    items.sort(key=lambda i: i.get("upload_date") or datetime.min, reverse=True)
    return items

def verify_document(store: dict[str, Any], document_id: str, 
                   data: DocumentVerifyRequest) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    if data.status == "rejected" and not data.rejection_reason:
        raise HTTPException(status_code=422, detail="Rejection reason required for rejected status")
    
    document["verification_status"] = data.status
    document["verification_date"] = datetime.utcnow()
    document["verified_by"] = "System Admin"  # In real app, would use current user
    document["rejection_reason"] = data.rejection_reason
    document["updated_at"] = datetime.utcnow()
    
    return document

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS_COLLECTION].values())
    documents = list(store[_DOCUMENTS_COLLECTION].values())
    registrations = list(store[_REGISTRATIONS_COLLECTION].values())
    
    total_students = len(students)
    active_students = len([s for s in students if s.get("status") == "active"])
    pending_documents = len([d for d in documents if d.get("verification_status") == "pending"])
    current_registrations = len([r for r in registrations if r.get("status") == "registered"])
    
    # Calculate completion rate (students with status "complete")
    complete_students = len([s for s in students if s.get("status") == "complete"])
    completion_rate = round((complete_students / total_students * 100) if total_students > 0 else 0, 2)
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "pending_documents": pending_documents,
        "current_registrations": current_registrations,
        "completion_rate": completion_rate
    }

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed programs first
    if not store[_PROGRAMS_COLLECTION]:
        programs_data = [
            {
                "code": "CS-BS",
                "name": "Computer Science - Bachelor of Science",
                "description": "Comprehensive computer science program covering software engineering, algorithms, and system design.",
                "program_type": "undergraduate",
                "credit_hours": 120,
                "duration_terms": 8,
                "active": True
            },
            {
                "code": "MBA",
                "name": "Master of Business Administration",
                "description": "Advanced business education focusing on leadership, strategy, and operations management.",
                "program_type": "graduate", 
                "credit_hours": 60,
                "duration_terms": 4,
                "active": True
            },
            {
                "code": "CERT-PM",
                "name": "Project Management Certificate",
                "description": "Professional certificate in project management methodologies and best practices.",
                "program_type": "certificate",
                "credit_hours": 18,
                "duration_terms": 2,
                "active": True
            },
            {
                "code": "MD",
                "name": "Doctor of Medicine",
                "description": "Professional medical degree program with clinical rotations and research opportunities.",
                "program_type": "professional",
                "credit_hours": 180,
                "duration_terms": 12,
                "active": True
            }
        ]
        
        for program_data in programs_data:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": record_id,
                **program_data,
                "created_at": now,
                "updated_at": now,
            }
            store[_PROGRAMS_COLLECTION][record_id] = record
    
    # Seed courses
    if not store[_COURSES_COLLECTION]:
        courses_data = [
            {
                "code": "CS101",
                "title": "Introduction to Computer Science",
                "description": "Fundamental concepts of computer programming and problem solving.",
                "credits": 3,
                "term": "Fall2024",
                "instructor": "Dr. Sarah Johnson",
                "meeting_times": "MWF 9:00-9:50 AM",
                "location": "Tech Building Room 101",
                "capacity": 30,
                "enrolled": 25,
                "waitlist": 3,
                "prerequisites": "Mathematics 101 or equivalent"
            },
            {
                "code": "BUS201",
                "title": "Principles of Management",
                "description": "Core management concepts including planning, organizing, leading, and controlling.",
                "credits": 3,
                "term": "Fall2024",
                "instructor": "Prof. Michael Chen",
                "meeting_times": "TTh 2:00-3:15 PM",
                "location": "Business Center Room 205",
                "capacity": 40,
                "enrolled": 35,
                "waitlist": 0,
                "prerequisites": "BUS101 - Introduction to Business"
            },
            {
                "code": "PM301",
                "title": "Advanced Project Management",
                "description": "Advanced project management techniques including risk management and stakeholder engagement.",
                "credits": 4,
                "term": "Spring2025",
                "instructor": "Dr. Lisa Rodriguez",
                "meeting_times": "MW 6:00-8:00 PM",
                "location": "Professional Studies Building Room 301",
                "capacity": 25,
                "enrolled": 20,
                "waitlist": 1,
                "prerequisites": "PM201 - Project Management Fundamentals"
            },
            {
                "code": "MED401",
                "title": "Clinical Medicine I",
                "description": "Introduction to clinical practice with supervised patient interactions.",
                "credits": 6,
                "term": "Fall2024",
                "instructor": "Dr. Robert Kim",
                "meeting_times": "Daily 8:00 AM-5:00 PM",
                "location": "University Medical Center",
                "capacity": 20,
                "enrolled": 18,
                "waitlist": 0,
                "prerequisites": "Completion of pre-clinical coursework"
            }
        ]
        
        for course_data in courses_data:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": record_id,
                **course_data,
                "available": course_data["enrolled"] < course_data["capacity"],
                "created_at": now,
                "updated_at": now,
            }
            store[_COURSES_COLLECTION][record_id] = record
    
    # Seed students
    if not store[_STUDENTS_COLLECTION]:
        program_ids = list(store[_PROGRAMS_COLLECTION].keys())
        
        students_data = [
            {
                "sis_id": "STU001",
                "email": "alice.johnson@university.edu",
                "legal_name": "Alice Marie Johnson",
                "preferred_name": "Alice",
                "date_of_birth": date(2000, 3, 15),
                "gender_identity": "female",
                "phone": "+1-555-0123",
                "permanent_address": {"street": "123 Main St", "city": "Springfield", "state": "IL", "zip": "62701"},
                "current_address": {"street": "456 College Ave", "city": "University City", "state": "IL", "zip": "62801"},
                "emergency_contact": {"name": "Mary Johnson", "relationship": "Mother", "phone": "+1-555-0124"},
                "accessibility_needs": None,
                "program_id": program_ids[0]
            },
            {
                "sis_id": "STU002",
                "email": "michael.chen@university.edu",
                "legal_name": "Michael David Chen",
                "preferred_name": None,
                "date_of_birth": date(1995, 8, 22),
                "gender_identity": "male",
                "phone": "+1-555-0125",
                "permanent_address": {"street": "789 Oak Street", "city": "Chicago", "state": "IL", "zip": "60601"},
                "current_address": {"street": "321 University Blvd", "city": "University City", "state": "IL", "zip": "62801"},
                "emergency_contact": {"name": "Linda Chen", "relationship": "Spouse", "phone": "+1-555-0126"},
                "accessibility_needs": "Requires wheelchair accessible seating",
                "program_id": program_ids[1]
            },
            {
                "sis_id": "STU003",
                "email": "sarah.williams@university.edu",
                "legal_name": "Sarah Elizabeth Williams",
                "preferred_name": "Sarah",
                "date_of_birth": date(1988, 12, 5),
                "gender_identity": "female",
                "phone": "+1-555-0127",
                "permanent_address": {"street": "567 Pine Ave", "city": "Rockford", "state": "IL", "zip": "61101"},
                "current_address": {"street": "890 Graduate Housing", "city": "University City", "state": "IL", "zip": "62801"},
                "emergency_contact": {"name": "James Williams", "relationship": "Father", "phone": "+1-555-0128"},
                "accessibility_needs": None,
                "program_id": program_ids[2]
            },
            {
                "sis_id": "STU004",
                "email": "david.martinez@university.edu",
                "legal_name": "David Antonio Martinez",
                "preferred_name": "Dave",
                "date_of_birth": date(1997, 6, 18),
                "gender_identity": "male",
                "phone": "+1-555-0129",
                "permanent_address": {"street": "234 Elm Street", "city": "Peoria", "state": "IL", "zip": "61601"},
                "current_address": {"street": "567 Dormitory Row", "city": "University City", "state": "IL", "zip": "62801"},
                "emergency_contact": {"name": "Maria Martinez", "relationship": "Mother", "phone": "+1-555-0130"},
                "accessibility_needs": "Extended time for examinations",
                "program_id": program_ids[3]
            }
        ]
        
        for i, student_data in enumerate(students_data):
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            # Calculate profile completion
            completion_pct = _calculate_profile_completion(student_data)
            
            # Set different statuses for variety
            statuses = ["pending", "active", "active", "pending"]
            
            record = {
                "id": record_id,
                **student_data,
                "profile_completion_pct": completion_pct,
                "status": statuses[i],
                "created_at": now,
                "updated_at": now,
            }
            store[_STUDENTS_COLLECTION][record_id] = record