import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    StudentRequest, StudentUpdate, CompanyRequest, CompanyUpdate,
    JobRequest, JobUpdate, ApplicationRequest, ApplicationUpdateRequest,
    InterviewRequest, InterviewUpdate
)
from src.database import get_store

# Collection keys
STUDENTS_COLLECTION = "students"
COMPANIES_COLLECTION = "companies"
JOBS_COLLECTION = "jobs"
APPLICATIONS_COLLECTION = "applications"
INTERVIEWS_COLLECTION = "interviews"

# Student functions
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Check for duplicate email
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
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

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS_COLLECTION].get(student_id)

def get_students(store: dict[str, Any], search: str = None, graduation_year: int = None, 
                major: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [item for item in items if (
            search_lower in item.get("first_name", "").lower() or
            search_lower in item.get("last_name", "").lower() or
            search_lower in item.get("email", "").lower() or
            search_lower in item.get("university", "").lower()
        )]
    
    # Graduation year filter
    if graduation_year is not None:
        items = [item for item in items if item.get("graduation_year") == graduation_year]
    
    # Major filter
    if major:
        major_lower = major.lower()
        items = [item for item in items if major_lower in item.get("major", "").lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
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

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Check for duplicate email if email is being changed
    if data.email != record["email"]:
        for student in store[STUDENTS_COLLECTION].values():
            if student["email"] == data.email and student["id"] != student_id:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Company functions
def create_company(store: dict[str, Any], data: CompanyRequest) -> dict:
    # Check for duplicate email
    for company in store[COMPANIES_COLLECTION].values():
        if company["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[COMPANIES_COLLECTION][record_id] = record
    return record

def get_company(store: dict[str, Any], company_id: str) -> Optional[dict]:
    return store[COMPANIES_COLLECTION].get(company_id)

def get_companies(store: dict[str, Any], search: str = None, industry: str = None,
                 size: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[COMPANIES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [item for item in items if (
            search_lower in item.get("name", "").lower() or
            search_lower in item.get("industry", "").lower() or
            search_lower in item.get("location", "").lower()
        )]
    
    # Industry filter
    if industry:
        items = [item for item in items if item.get("industry") == industry]
    
    # Size filter
    if size:
        items = [item for item in items if item.get("size") == size]
    
    # Sort by name asc
    items.sort(key=lambda x: x.get("name", "").lower())
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "companies": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_company(store: dict[str, Any], company_id: str, data: CompanyRequest) -> Optional[dict]:
    record = store[COMPANIES_COLLECTION].get(company_id)
    if not record:
        return None
    
    # Check for duplicate email if email is being changed
    if data.email != record["email"]:
        for company in store[COMPANIES_COLLECTION].values():
            if company["email"] == data.email and company["id"] != company_id:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Job functions
def create_job(store: dict[str, Any], data: JobRequest) -> dict:
    # Verify company exists
    if not store[COMPANIES_COLLECTION].get(data.company_id):
        raise HTTPException(status_code=404, detail="Company not found")
    
    # Validate salary range
    if data.salary_min is not None and data.salary_max is not None:
        if data.salary_max < data.salary_min:
            raise HTTPException(status_code=422, detail="Salary max must be >= salary min")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[JOBS_COLLECTION][record_id] = record
    
    # Add computed fields
    record["company_name"] = _get_company_name(store, data.company_id)
    record["applications_count"] = _count_job_applications(store, record_id)
    
    return record

def get_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    job = store[JOBS_COLLECTION].get(job_id)
    if job:
        job = dict(job)  # Make a copy
        job["company_name"] = _get_company_name(store, job["company_id"])
        job["applications_count"] = _count_job_applications(store, job_id)
    return job

def get_jobs(store: dict[str, Any], search: str = None, company_id: str = None,
            job_type: str = None, location: str = None, status: str = None,
            page: int = 1, page_size: int = 20) -> dict:
    items = list(store[JOBS_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        item["company_name"] = _get_company_name(store, item["company_id"])
        item["applications_count"] = _count_job_applications(store, item["id"])
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [item for item in items if (
            search_lower in item.get("title", "").lower() or
            search_lower in item.get("description", "").lower()
        )]
    
    # Company filter
    if company_id:
        items = [item for item in items if item.get("company_id") == company_id]
    
    # Job type filter
    if job_type:
        items = [item for item in items if item.get("job_type") == job_type]
    
    # Location filter
    if location:
        location_lower = location.lower()
        items = [item for item in items if location_lower in item.get("location", "").lower()]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "jobs": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_job(store: dict[str, Any], job_id: str, data: JobRequest) -> Optional[dict]:
    record = store[JOBS_COLLECTION].get(job_id)
    if not record:
        return None
    
    # Verify company exists if company_id is being changed
    if data.company_id != record["company_id"]:
        if not store[COMPANIES_COLLECTION].get(data.company_id):
            raise HTTPException(status_code=404, detail="Company not found")
    
    # Validate salary range
    if data.salary_min is not None and data.salary_max is not None:
        if data.salary_max < data.salary_min:
            raise HTTPException(status_code=422, detail="Salary max must be >= salary min")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    record["company_name"] = _get_company_name(store, record["company_id"])
    record["applications_count"] = _count_job_applications(store, job_id)
    
    return record

def delete_job(store: dict[str, Any], job_id: str) -> bool:
    if job_id not in store[JOBS_COLLECTION]:
        return False
    
    # Cascade delete applications and interviews
    applications_to_delete = [
        app_id for app_id, app in store[APPLICATIONS_COLLECTION].items()
        if app["job_id"] == job_id
    ]
    
    for app_id in applications_to_delete:
        # Delete interviews for this application
        interviews_to_delete = [
            int_id for int_id, interview in store[INTERVIEWS_COLLECTION].items()
            if interview["application_id"] == app_id
        ]
        for int_id in interviews_to_delete:
            del store[INTERVIEWS_COLLECTION][int_id]
        
        # Delete application
        del store[APPLICATIONS_COLLECTION][app_id]
    
    # Delete job
    del store[JOBS_COLLECTION][job_id]
    return True

# Application functions
def create_application(store: dict[str, Any], data: ApplicationRequest) -> dict:
    # Verify student exists
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Verify job exists
    if not store[JOBS_COLLECTION].get(data.job_id):
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Check for duplicate application
    for app in store[APPLICATIONS_COLLECTION].values():
        if app["student_id"] == data.student_id and app["job_id"] == data.job_id:
            raise HTTPException(status_code=422, detail="Student has already applied to this job")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "recruiter_notes": None,
        "applied_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    
    # Add computed fields
    record.update(_get_application_computed_fields(store, record))
    
    return record

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store[APPLICATIONS_COLLECTION].get(application_id)
    if app:
        app = dict(app)  # Make a copy
        app.update(_get_application_computed_fields(store, app))
    return app

def get_applications(store: dict[str, Any], student_id: str = None, job_id: str = None,
                    company_id: str = None, status: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        item.update(_get_application_computed_fields(store, item))
    
    # Student filter
    if student_id:
        items = [item for item in items if item.get("student_id") == student_id]
    
    # Job filter
    if job_id:
        items = [item for item in items if item.get("job_id") == job_id]
    
    # Company filter
    if company_id:
        items = [item for item in items if _get_job_company_id(store, item.get("job_id")) == company_id]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by applied_at desc
    items.sort(key=lambda x: x.get("applied_at") or datetime.min, reverse=True)
    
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

def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdateRequest) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    record.update(_get_application_computed_fields(store, record))
    
    return record

# Interview functions
def create_interview(store: dict[str, Any], data: InterviewRequest) -> dict:
    # Verify application exists
    if not store[APPLICATIONS_COLLECTION].get(data.application_id):
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Validate scheduled_at is in future
    if data.scheduled_at <= datetime.utcnow():
        raise HTTPException(status_code=422, detail="Interview must be scheduled in the future")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "feedback": None,
        "created_at": now,
        "updated_at": now,
    }
    store[INTERVIEWS_COLLECTION][record_id] = record
    
    # Add computed fields
    record.update(_get_interview_computed_fields(store, record))
    
    return record

def get_interview(store: dict[str, Any], interview_id: str) -> Optional[dict]:
    interview = store[INTERVIEWS_COLLECTION].get(interview_id)
    if interview:
        interview = dict(interview)  # Make a copy
        interview.update(_get_interview_computed_fields(store, interview))
    return interview

def get_interviews(store: dict[str, Any], application_id: str = None, student_id: str = None,
                  company_id: str = None, status: str = None, date_from: date = None,
                  date_to: date = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[INTERVIEWS_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        item.update(_get_interview_computed_fields(store, item))
    
    # Application filter
    if application_id:
        items = [item for item in items if item.get("application_id") == application_id]
    
    # Student filter
    if student_id:
        items = [item for item in items if _get_application_student_id(store, item.get("application_id")) == student_id]
    
    # Company filter
    if company_id:
        items = [item for item in items if _get_interview_company_id(store, item) == company_id]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Date range filter
    if date_from or date_to:
        filtered_items = []
        for item in items:
            scheduled_date = item.get("scheduled_at")
            if scheduled_date and isinstance(scheduled_date, datetime):
                item_date = scheduled_date.date()
                if date_from and item_date < date_from:
                    continue
                if date_to and item_date > date_to:
                    continue
                filtered_items.append(item)
        items = filtered_items
    
    # Sort by scheduled_at asc
    items.sort(key=lambda x: x.get("scheduled_at") or datetime.min)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "interviews": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_interview(store: dict[str, Any], interview_id: str, data: InterviewRequest) -> Optional[dict]:
    record = store[INTERVIEWS_COLLECTION].get(interview_id)
    if not record:
        return None
    
    # Verify application exists if being changed
    if data.application_id != record["application_id"]:
        if not store[APPLICATIONS_COLLECTION].get(data.application_id):
            raise HTTPException(status_code=404, detail="Application not found")
    
    # Validate scheduled_at is in future if being changed
    if data.scheduled_at != record["scheduled_at"] and data.scheduled_at <= datetime.utcnow():
        raise HTTPException(status_code=422, detail="Interview must be scheduled in the future")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    record.update(_get_interview_computed_fields(store, record))
    
    return record

def delete_interview(store: dict[str, Any], interview_id: str) -> bool:
    if interview_id not in store[INTERVIEWS_COLLECTION]:
        return False
    del store[INTERVIEWS_COLLECTION][interview_id]
    return True

# Helper functions
def _get_company_name(store: dict[str, Any], company_id: str) -> Optional[str]:
    company = store[COMPANIES_COLLECTION].get(company_id)
    return company["name"] if company else None

def _count_job_applications(store: dict[str, Any], job_id: str) -> int:
    return sum(1 for app in store[APPLICATIONS_COLLECTION].values() if app["job_id"] == job_id)

def _get_application_computed_fields(store: dict[str, Any], app: dict) -> dict:
    student = store[STUDENTS_COLLECTION].get(app["student_id"])
    job = store[JOBS_COLLECTION].get(app["job_id"])
    
    student_name = None
    if student:
        student_name = f"{student['first_name']} {student['last_name']}"
    
    job_title = job["title"] if job else None
    company_name = _get_company_name(store, job["company_id"]) if job else None
    
    return {
        "student_name": student_name,
        "job_title": job_title,
        "company_name": company_name
    }

def _get_interview_computed_fields(store: dict[str, Any], interview: dict) -> dict:
    app = store[APPLICATIONS_COLLECTION].get(interview["application_id"])
    if not app:
        return {"student_name": None, "job_title": None, "company_name": None}
    
    student = store[STUDENTS_COLLECTION].get(app["student_id"])
    job = store[JOBS_COLLECTION].get(app["job_id"])
    
    student_name = None
    if student:
        student_name = f"{student['first_name']} {student['last_name']}"
    
    job_title = job["title"] if job else None
    company_name = _get_company_name(store, job["company_id"]) if job else None
    
    return {
        "student_name": student_name,
        "job_title": job_title,
        "company_name": company_name
    }

def _get_job_company_id(store: dict[str, Any], job_id: str) -> Optional[str]:
    job = store[JOBS_COLLECTION].get(job_id)
    return job["company_id"] if job else None

def _get_application_student_id(store: dict[str, Any], application_id: str) -> Optional[str]:
    app = store[APPLICATIONS_COLLECTION].get(application_id)
    return app["student_id"] if app else None

def _get_interview_company_id(store: dict[str, Any], interview: dict) -> Optional[str]:
    app = store[APPLICATIONS_COLLECTION].get(interview["application_id"])
    if not app:
        return None
    job = store[JOBS_COLLECTION].get(app["job_id"])
    return job["company_id"] if job else None

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed companies first
    if not store[COMPANIES_COLLECTION]:
        tech_corp = create_company(store, CompanyRequest(
            name="TechCorp Solutions",
            email="careers@techcorp.com",
            industry="Technology",
            size="large",
            location="San Francisco, CA",
            website="https://techcorp.com",
            description="Leading technology solutions provider specializing in cloud computing and AI.",
            founded_year=2010
        ))
        
        startup_inc = create_company(store, CompanyRequest(
            name="StartupInc",
            email="jobs@startupinc.com", 
            industry="Software",
            size="startup",
            location="Austin, TX",
            website="https://startupinc.io",
            description="Fast-growing startup building next-generation mobile applications.",
            founded_year=2020
        ))
        
        global_finance = create_company(store, CompanyRequest(
            name="Global Finance Corp",
            email="recruiting@globalfinance.com",
            industry="Financial Services", 
            size="enterprise",
            location="New York, NY",
            website="https://globalfinance.com",
            description="International financial services company with operations worldwide.",
            founded_year=1985
        ))
    
    # Seed students
    if not store[STUDENTS_COLLECTION]:
        alice = create_student(store, StudentRequest(
            first_name="Alice",
            last_name="Johnson",
            email="alice.johnson@university.edu",
            phone="+1-555-0101",
            university="Stanford University",
            major="Computer Science",
            graduation_year=2024,
            gpa=3.8,
            skills=["Python", "JavaScript", "React", "Machine Learning"],
            bio="Passionate computer science student with experience in full-stack development.",
            linkedin_url="https://linkedin.com/in/alicejohnson",
            github_url="https://github.com/alicejohnson"
        ))
        
        bob = create_student(store, StudentRequest(
            first_name="Bob",
            last_name="Smith", 
            email="bob.smith@university.edu",
            phone="+1-555-0102",
            university="MIT",
            major="Electrical Engineering",
            graduation_year=2025,
            gpa=3.9,
            skills=["C++", "Python", "Hardware Design", "Signal Processing"],
            bio="Electrical engineering student interested in embedded systems and IoT.",
            linkedin_url="https://linkedin.com/in/bobsmith"
        ))
        
        carol = create_student(store, StudentRequest(
            first_name="Carol",
            last_name="Davis",
            email="carol.davis@university.edu", 
            phone="+1-555-0103",
            university="UC Berkeley",
            major="Business Administration",
            graduation_year=2024,
            gpa=3.7,
            skills=["Finance", "Analytics", "Excel", "PowerBI"],
            bio="Business student with strong analytical skills and internship experience.",
            portfolio_url="https://caroldavis.portfolio.com"
        ))
    
    # Seed jobs
    if not store[JOBS_COLLECTION]:
        companies = list(store[COMPANIES_COLLECTION].values())
        
        create_job(store, JobRequest(
            company_id=companies[0]["id"],  # TechCorp
            title="Software Engineer Intern",
            job_type="internship",
            location="San Francisco, CA", 
            description="Join our engineering team to work on cutting-edge cloud technologies. You'll collaborate with senior engineers on real projects.",
            requirements="Currently pursuing CS degree, knowledge of Python or Java, Git experience preferred.",
            salary_min=5000,
            salary_max=7000,
            experience_level="entry",
            remote_allowed=True,
            application_deadline=date.today() + timedelta(days=30),
            status="active"
        ))
        
        create_job(store, JobRequest(
            company_id=companies[1]["id"],  # StartupInc
            title="Mobile App Developer",
            job_type="full_time",
            location="Austin, TX",
            description="Develop innovative mobile applications using React Native and Flutter. Work directly with founders.",
            requirements="BS in Computer Science, 2+ years mobile development experience, React Native knowledge required.",
            salary_min=70000,
            salary_max=90000,
            experience_level="mid",
            remote_allowed=False,
            status="active"
        ))
        
        create_job(store, JobRequest(
            company_id=companies[2]["id"],  # Global Finance
            title="Business Analyst Intern", 
            job_type="internship",
            location="New York, NY",
            description="Support financial analysis and reporting initiatives. Gain exposure to investment banking operations.",
            requirements="Business, Finance, or Economics major, Excel proficiency, strong analytical skills.",
            salary_min=4000,
            salary_max=6000,
            experience_level="entry",
            remote_allowed=False,
            application_deadline=date.today() + timedelta(days=45),
            status="active"
        ))
    
    # Seed applications
    if not store[APPLICATIONS_COLLECTION]:
        students = list(store[STUDENTS_COLLECTION].values())
        jobs = list(store[JOBS_COLLECTION].values())
        
        app1 = create_application(store, ApplicationRequest(
            student_id=students[0]["id"],  # Alice
            job_id=jobs[0]["id"],  # Software Engineer Intern at TechCorp
            cover_letter="I am excited to apply for the Software Engineer Intern position. My experience with Python and cloud technologies makes me a great fit.",
            additional_documents=["https://example.com/alice-resume.pdf"]
        ))
        
        app2 = create_application(store, ApplicationRequest(
            student_id=students[2]["id"],  # Carol  
            job_id=jobs[2]["id"],  # Business Analyst Intern at Global Finance
            cover_letter="As a business administration student with strong analytical skills, I would love to contribute to your financial analysis team.",
            additional_documents=["https://example.com/carol-resume.pdf", "https://example.com/carol-transcript.pdf"]
        ))
    
    # Seed interviews
    if not store[INTERVIEWS_COLLECTION]:
        applications = list(store[APPLICATIONS_COLLECTION].values())
        
        create_interview(store, InterviewRequest(
            application_id=applications[0]["id"],
            scheduled_at=datetime.utcnow() + timedelta(days=7, hours=10),
            duration_minutes=45,
            interview_type="video",
            meeting_link="https://meet.google.com/abc-def-ghi",
            interviewer_name="Sarah Chen",
            interviewer_email="sarah.chen@techcorp.com",
            notes="Technical interview focusing on Python and system design."
        ))