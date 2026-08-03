import uuid
import hashlib
from datetime import datetime, timedelta, date
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile
from src.schemas import *
from src.database import get_store

# Collection names
USERS_COLLECTION = "users"
PROFILES_COLLECTION = "student_profiles"
PROGRAMS_COLLECTION = "programs"
APPLICATIONS_COLLECTION = "applications"
DOCUMENTS_COLLECTION = "documents"

# User management
def register_user(store: dict[str, Any], data: UserRegistrationRequest) -> dict:
    # Check if email already exists
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password (simple hash for demo)
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": password_hash,
        "role": data.role,
        "is_verified": False,
        "verification_token": str(uuid.uuid4()),
        "created_at": now,
        "updated_at": now,
    }
    
    store[USERS_COLLECTION][user_id] = user
    return user

def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password (simple hash check for demo)
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    if user["password_hash"] != password_hash:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate tokens (mock tokens for demo)
    access_token = f"access_{uuid.uuid4()}"
    refresh_token = f"refresh_{uuid.uuid4()}"
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": user
    }

def verify_email(store: dict[str, Any], token: str) -> None:
    # Find user by verification token
    user = None
    for u in store[USERS_COLLECTION].values():
        if u.get("verification_token") == token:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=400, detail="Invalid verification token")
    
    user["is_verified"] = True
    user["verification_token"] = None
    user["updated_at"] = datetime.utcnow()

# Student profile management
def create_student_profile(store: dict[str, Any], user_id: str, data: StudentProfileRequest) -> dict:
    # Check if user exists and is a student
    user = store[USERS_COLLECTION].get(user_id)
    if not user or user["role"] != "student":
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check if profile already exists
    for profile in store[PROFILES_COLLECTION].values():
        if profile["user_id"] == user_id:
            raise HTTPException(status_code=400, detail="Profile already exists")
    
    profile_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    profile = {
        "id": profile_id,
        "user_id": user_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[PROFILES_COLLECTION][profile_id] = profile
    return profile

def get_student_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    for profile in store[PROFILES_COLLECTION].values():
        if profile["user_id"] == user_id:
            return profile
    return None

def update_student_profile(store: dict[str, Any], user_id: str, data: StudentProfileRequest) -> Optional[dict]:
    profile = get_student_profile(store, user_id)
    if not profile:
        return None
    
    for field, value in data.model_dump().items():
        profile[field] = value
    profile["updated_at"] = datetime.utcnow()
    
    return profile

# Program management
def get_programs(store: dict[str, Any], category: Optional[str] = None, 
                duration_months: Optional[int] = None, search: Optional[str] = None) -> List[dict]:
    programs = [p for p in store[PROGRAMS_COLLECTION].values() if p["is_active"]]
    
    if category:
        programs = [p for p in programs if p["category"] == category]
    
    if duration_months:
        programs = [p for p in programs if p["duration_months"] == duration_months]
    
    if search:
        search_lower = search.lower()
        programs = [p for p in programs if 
                   search_lower in p["name"].lower() or 
                   search_lower in p["description"].lower()]
    
    return programs

def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    program = store[PROGRAMS_COLLECTION].get(program_id)
    return program if program and program["is_active"] else None

def create_program(store: dict[str, Any], data: ProgramRequest) -> dict:
    # Check for duplicate name
    for program in store[PROGRAMS_COLLECTION].values():
        if program["name"] == data.name and program["category"] == data.category:
            raise HTTPException(status_code=400, detail="Program name already exists in this category")
    
    program_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    program = {
        "id": program_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[PROGRAMS_COLLECTION][program_id] = program
    return program

def update_program(store: dict[str, Any], program_id: str, data: ProgramRequest) -> Optional[dict]:
    program = store[PROGRAMS_COLLECTION].get(program_id)
    if not program:
        return None
    
    for field, value in data.model_dump().items():
        program[field] = value
    program["updated_at"] = datetime.utcnow()
    
    return program

def delete_program(store: dict[str, Any], program_id: str) -> bool:
    program = store[PROGRAMS_COLLECTION].get(program_id)
    if not program:
        return False
    
    program["is_active"] = False
    program["updated_at"] = datetime.utcnow()
    return True

def get_admin_programs(store: dict[str, Any]) -> List[dict]:
    return list(store[PROGRAMS_COLLECTION].values())

# Application management
def create_application(store: dict[str, Any], student_id: str, data: ApplicationRequest) -> dict:
    # Verify programs exist
    if not get_program(store, data.primary_program_id):
        raise HTTPException(status_code=404, detail="Primary program not found")
    
    if data.secondary_program_id and not get_program(store, data.secondary_program_id):
        raise HTTPException(status_code=404, detail="Secondary program not found")
    
    # Check for same program selection
    if data.secondary_program_id == data.primary_program_id:
        raise HTTPException(status_code=422, detail="Primary and secondary programs must be different")
    
    application_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    application = {
        "id": application_id,
        "student_id": student_id,
        **data.model_dump(),
        "status": "draft",
        "submitted_at": None,
        "decision_date": None,
        "decision_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][application_id] = application
    return application

def get_student_applications(store: dict[str, Any], student_id: str, status: Optional[str] = None) -> List[dict]:
    applications = [a for a in store[APPLICATIONS_COLLECTION].values() if a["student_id"] == student_id]
    
    if status:
        applications = [a for a in applications if a["status"] == status]
    
    return applications

def get_application(store: dict[str, Any], application_id: str, student_id: str) -> Optional[dict]:
    application = store[APPLICATIONS_COLLECTION].get(application_id)
    if not application or application["student_id"] != student_id:
        return None
    return application

def update_application(store: dict[str, Any], application_id: str, student_id: str, data: ApplicationRequest) -> Optional[dict]:
    application = get_application(store, application_id, student_id)
    if not application:
        return None
    
    if application["status"] != "draft":
        raise HTTPException(status_code=422, detail="Can only update draft applications")
    
    # Verify programs exist
    if not get_program(store, data.primary_program_id):
        raise HTTPException(status_code=404, detail="Primary program not found")
    
    if data.secondary_program_id and not get_program(store, data.secondary_program_id):
        raise HTTPException(status_code=404, detail="Secondary program not found")
    
    # Check for same program selection
    if data.secondary_program_id == data.primary_program_id:
        raise HTTPException(status_code=422, detail="Primary and secondary programs must be different")
    
    for field, value in data.model_dump().items():
        application[field] = value
    application["updated_at"] = datetime.utcnow()
    
    return application

def submit_application(store: dict[str, Any], application_id: str, student_id: str) -> Optional[dict]:
    application = get_application(store, application_id, student_id)
    if not application:
        return None
    
    if application["status"] != "draft":
        raise HTTPException(status_code=422, detail="Application is not in draft status")
    
    # Check for required documents
    student_docs = get_student_documents(store, student_id)
    required_types = ["transcript", "id_document"]
    uploaded_types = [doc["document_type"] for doc in student_docs]
    
    for req_type in required_types:
        if req_type not in uploaded_types:
            raise HTTPException(status_code=422, detail=f"Required document missing: {req_type}")
    
    application["status"] = "submitted"
    application["submitted_at"] = datetime.utcnow()
    application["updated_at"] = datetime.utcnow()
    
    return application

# Document management
def upload_document(store: dict[str, Any], student_id: str, file: UploadFile, document_type: str) -> dict:
    # Verify student exists
    user = store[USERS_COLLECTION].get(student_id)
    if not user or user["role"] != "student":
        raise HTTPException(status_code=404, detail="Student not found")
    
    document_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Mock file storage (in real implementation would save to S3/filesystem)
    document = {
        "id": document_id,
        "student_id": student_id,
        "document_type": document_type,
        "filename": file.filename,
        "file_size": file.size or 1024,  # Mock size
        "verification_status": "pending",
        "verification_notes": None,
        "created_at": now,
    }
    
    store[DOCUMENTS_COLLECTION][document_id] = document
    return document

def get_student_documents(store: dict[str, Any], student_id: str) -> List[dict]:
    return [d for d in store[DOCUMENTS_COLLECTION].values() if d["student_id"] == student_id]

def delete_document(store: dict[str, Any], document_id: str, student_id: str) -> bool:
    document = store[DOCUMENTS_COLLECTION].get(document_id)
    if not document or document["student_id"] != student_id:
        return False
    
    del store[DOCUMENTS_COLLECTION][document_id]
    return True

# Admin application management
def get_admin_applications(store: dict[str, Any], status: Optional[str] = None,
                          program_id: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    applications = list(store[APPLICATIONS_COLLECTION].values())
    
    if status:
        applications = [a for a in applications if a["status"] == status]
    
    if program_id:
        applications = [a for a in applications if a["primary_program_id"] == program_id]
    
    # Sort by created_at desc
    applications.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(applications)
    start = (page - 1) * page_size
    paginated = applications[start:start + page_size]
    
    # Enrich with student and program data
    enriched = []
    for app in paginated:
        student = store[USERS_COLLECTION].get(app["student_id"])
        profile = get_student_profile(store, app["student_id"])
        primary_program = store[PROGRAMS_COLLECTION].get(app["primary_program_id"])
        secondary_program = None
        if app.get("secondary_program_id"):
            secondary_program = store[PROGRAMS_COLLECTION].get(app["secondary_program_id"])
        
        enriched_app = {
            **app,
            "student_name": f"{profile['first_name']} {profile['last_name']}" if profile else "Unknown",
            "student_email": student["email"] if student else "Unknown",
            "primary_program_name": primary_program["name"] if primary_program else "Unknown",
            "secondary_program_name": secondary_program["name"] if secondary_program else None,
        }
        enriched.append(enriched_app)
    
    return {
        "applications": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }

def get_admin_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    application = store[APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    # Enrich with student and program data
    student = store[USERS_COLLECTION].get(application["student_id"])
    profile = get_student_profile(store, application["student_id"])
    primary_program = store[PROGRAMS_COLLECTION].get(application["primary_program_id"])
    secondary_program = None
    if application.get("secondary_program_id"):
        secondary_program = store[PROGRAMS_COLLECTION].get(application["secondary_program_id"])
    
    enriched = {
        **application,
        "student_name": f"{profile['first_name']} {profile['last_name']}" if profile else "Unknown",
        "student_email": student["email"] if student else "Unknown",
        "primary_program_name": primary_program["name"] if primary_program else "Unknown",
        "secondary_program_name": secondary_program["name"] if secondary_program else None,
    }
    
    return enriched

def make_application_decision(store: dict[str, Any], application_id: str, 
                            data: ApplicationDecisionRequest, admin_id: str) -> Optional[dict]:
    application = store[APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    if application["status"] not in ["submitted", "under_review"]:
        raise HTTPException(status_code=422, detail="Application cannot be decided in current status")
    
    application["status"] = data.decision
    application["decision_date"] = datetime.utcnow()
    application["decision_notes"] = data.notes
    application["updated_at"] = datetime.utcnow()
    
    return application

# Analytics
def get_analytics(store: dict[str, Any], start_date: Optional[str] = None, 
                 end_date: Optional[str] = None) -> dict:
    applications = list(store[APPLICATIONS_COLLECTION].values())
    
    # Filter by date range if provided
    if start_date or end_date:
        # Simple date filtering for demo
        pass
    
    total_applications = len(applications)
    
    # Applications by status
    status_counts = {}
    for app in applications:
        status = app["status"]
        status_counts[status] = status_counts.get(status, 0) + 1
    
    # Applications by program
    program_counts = {}
    for app in applications:
        program_id = app["primary_program_id"]
        program = store[PROGRAMS_COLLECTION].get(program_id)
        if program:
            program_name = program["name"]
            program_counts[program_name] = program_counts.get(program_name, 0) + 1
    
    applications_by_program = [
        {"program_name": name, "count": count}
        for name, count in program_counts.items()
    ]
    
    # Recent activity (mock data)
    today = date.today()
    recent_activity = []
    for i in range(7):
        activity_date = today - timedelta(days=i)
        recent_activity.append({
            "date": activity_date.isoformat(),
            "applications_count": max(0, len(applications) // 7 - i)
        })
    
    return {
        "total_applications": total_applications,
        "applications_by_status": status_counts,
        "applications_by_program": applications_by_program,
        "recent_activity": recent_activity,
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[USERS_COLLECTION]:
        return
    
    # Create sample users
    admin_user = register_user(store, UserRegistrationRequest(
        email="admin@pace.edu",
        password="admin123",
        role="admin"
    ))
    
    student_user1 = register_user(store, UserRegistrationRequest(
        email="john.doe@student.pace.edu",
        password="student123",
        role="student"
    ))
    
    student_user2 = register_user(store, UserRegistrationRequest(
        email="jane.smith@student.pace.edu",
        password="student123",
        role="student"
    ))
    
    # Verify emails
    verify_email(store, admin_user["verification_token"])
    verify_email(store, student_user1["verification_token"])
    verify_email(store, student_user2["verification_token"])
    
    # Create student profiles
    profile1 = create_student_profile(store, student_user1["id"], StudentProfileRequest(
        first_name="John",
        last_name="Doe",
        date_of_birth=date(1998, 5, 15),
        phone="+1-555-0123",
        address="123 Main St, New York, NY 10001",
        previous_education_level="high_school",
        previous_institution="NYC High School",
        gpa=3.8,
        work_experience_years=2
    ))
    
    profile2 = create_student_profile(store, student_user2["id"], StudentProfileRequest(
        first_name="Jane",
        last_name="Smith",
        date_of_birth=date(1997, 8, 22),
        phone="+1-555-0456",
        address="456 Oak Ave, Brooklyn, NY 11201",
        previous_education_level="undergraduate",
        previous_institution="Brooklyn College",
        gpa=3.9,
        work_experience_years=1
    ))
    
    # Create sample programs
    program1 = create_program(store, ProgramRequest(
        name="Computer Science - Bachelor's",
        category="undergraduate",
        duration_months=48,
        description="Comprehensive undergraduate program in computer science covering programming, algorithms, data structures, and software engineering.",
        requirements="High school diploma, mathematics proficiency, basic programming knowledge preferred",
        tuition_fee=45000.0,
        application_deadline=date(2024, 5, 1),
        is_active=True
    ))
    
    program2 = create_program(store, ProgramRequest(
        name="Data Science - Master's",
        category="graduate",
        duration_months=24,
        description="Advanced graduate program focusing on data analysis, machine learning, and statistical modeling for business applications.",
        requirements="Bachelor's degree in related field, statistics background, programming experience",
        tuition_fee=60000.0,
        application_deadline=date(2024, 3, 15),
        is_active=True
    ))
    
    program3 = create_program(store, ProgramRequest(
        name="Digital Marketing Certificate",
        category="certificate",
        duration_months=6,
        description="Professional certificate program covering digital marketing strategies, social media, SEO, and analytics.",
        requirements="No specific prerequisites, basic computer skills recommended",
        tuition_fee=8000.0,
        application_deadline=date(2024, 6, 30),
        is_active=True
    ))
    
    # Create sample applications
    app1 = create_application(store, student_user1["id"], ApplicationRequest(
        primary_program_id=program1["id"],
        secondary_program_id=program3["id"],
        personal_statement="I am passionate about computer science and have been coding since high school. I believe PACE's program will provide me with the strong foundation I need to become a successful software engineer.",
        additional_information="I have completed several personal projects including a web application for local businesses."
    ))
    
    app2 = create_application(store, student_user2["id"], ApplicationRequest(
        primary_program_id=program2["id"],
        personal_statement="With my background in mathematics and growing interest in data-driven decision making, I am excited to pursue advanced studies in data science at PACE University.",
        additional_information="I have experience with Python and R from my undergraduate research projects."
    ))
    
    # Submit one application
    submit_application(store, app2["id"], student_user2["id"])
    
    # Create sample documents
    from fastapi import UploadFile
    from io import BytesIO
    
    # Mock uploaded files
    mock_file1 = UploadFile(filename="transcript.pdf", file=BytesIO(b"mock transcript content"), size=2048)
    mock_file2 = UploadFile(filename="id.jpg", file=BytesIO(b"mock id content"), size=1024)
    
    upload_document(store, student_user1["id"], mock_file1, "transcript")
    upload_document(store, student_user1["id"], mock_file2, "id_document")
    
    upload_document(store, student_user2["id"], mock_file1, "transcript")
    upload_document(store, student_user2["id"], mock_file2, "id_document")