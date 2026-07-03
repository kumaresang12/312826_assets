import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional, Dict, List
from src.schemas import UserCreate, StudentRequest, JobRequest, CompanyRequest, LoginRequest, ApplicationRequest

# Collection constants
USERS_COLLECTION = "users"
STUDENTS_COLLECTION = "students"
COMPANIES_COLLECTION = "companies"
JOBS_COLLECTION = "jobs"
APPLICATIONS_COLLECTION = "applications"
NOTIFICATIONS_COLLECTION = "notifications"

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == data.email:
            raise ValueError("Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": password_hash,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "is_active": True,
        "is_verified": False,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    
    # Create role-specific profile
    if data.role == "student":
        student = {
            "id": user_id,
            "phone": None,
            "university": None,
            "degree": None,
            "graduation_year": None,
            "gpa": None,
            "skills": [],
            "experience_level": None,
            "bio": None,
            "location": None,
            "profile_visibility": "public",
            "resume_url": None,
            "profile_completion": 10  # Base completion for having account
        }
        store[STUDENTS_COLLECTION][user_id] = student
    
    elif data.role == "company":
        company = {
            "id": user_id,
            "company_name": data.company_name or "",
            "description": None,
            "industry": None,
            "website": None,
            "location": None,
            "size": None,
            "logo_url": None,
            "cover_image_url": None,
            "verification_status": "pending",
            "job_count": 0,
            "application_count": 0
        }
        store[COMPANIES_COLLECTION][user_id] = company
    
    return user

def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u.get("email") == data.email:
            user = u
            break
    
    if not user:
        raise ValueError("Invalid credentials")
    
    # Check password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    if user.get("password_hash") != password_hash:
        raise ValueError("Invalid credentials")
    
    # Generate token (mock implementation)
    token = f"token_{user['id']}"
    
    return {
        "token": token,
        "user": user
    }

# Student functions
def get_students(store: dict[str, Any], search: str = None, skills: str = None, 
                experience_level: str = None, graduation_year: int = None, 
                page: int = 1, page_size: int = 25) -> dict:
    students = []
    
    # Combine user and student data
    for student in store[STUDENTS_COLLECTION].values():
        user = store[USERS_COLLECTION].get(student["id"])
        if user:
            combined = {**user, **student}
            combined["profile_completion"] = _calculate_profile_completion(student)
            students.append(combined)
    
    # Apply filters
    if search:
        search_lower = search.lower()
        students = [s for s in students if 
                   search_lower in str(s.get("first_name", "")).lower() or
                   search_lower in str(s.get("last_name", "")).lower() or
                   search_lower in str(s.get("university", "")).lower() or
                   search_lower in str(s.get("skills", [])).lower()]
    
    if skills:
        skill_terms = skills.lower().split(",")
        students = [s for s in students if 
                   any(skill.strip() in str(s.get("skills", [])).lower() 
                       for skill in skill_terms)]
    
    if experience_level:
        students = [s for s in students if s.get("experience_level") == experience_level]
    
    if graduation_year:
        students = [s for s in students if s.get("graduation_year") == graduation_year]
    
    # Sort by created_at desc
    students.sort(key=lambda s: s.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    
    return {
        "students": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    user = store[USERS_COLLECTION].get(student_id)
    
    if not student or not user:
        return None
    
    combined = {**user, **student}
    combined["profile_completion"] = _calculate_profile_completion(student)
    return combined

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        student[field] = value
    
    # Recalculate profile completion
    student["profile_completion"] = _calculate_profile_completion(student)
    
    return get_student(store, student_id)

def _calculate_profile_completion(student: dict) -> int:
    fields = ["phone", "university", "degree", "graduation_year", "gpa", 
              "skills", "experience_level", "bio", "location", "resume_url"]
    completed = 1  # Base for having account
    
    for field in fields:
        value = student.get(field)
        if value is not None and value != "" and value != []:
            completed += 1
    
    return min(int((completed / (len(fields) + 1)) * 100), 100)

# Company functions
def get_companies(store: dict[str, Any], search: str = None, verification_status: str = None,
                 page: int = 1, page_size: int = 25) -> dict:
    companies = []
    
    # Combine user and company data
    for company in store[COMPANIES_COLLECTION].values():
        user = store[USERS_COLLECTION].get(company["id"])
        if user:
            combined = {**user, **company}
            # Calculate counts
            combined["job_count"] = len([j for j in store[JOBS_COLLECTION].values() 
                                       if j.get("company_id") == company["id"] and j.get("status") != "archived"])
            combined["application_count"] = _count_company_applications(store, company["id"])
            companies.append(combined)
    
    # Apply filters
    if search:
        search_lower = search.lower()
        companies = [c for c in companies if 
                    search_lower in str(c.get("company_name", "")).lower()]
    
    if verification_status:
        companies = [c for c in companies if c.get("verification_status") == verification_status]
    
    # Sort by created_at desc
    companies.sort(key=lambda c: c.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(companies)
    start = (page - 1) * page_size
    paginated = companies[start:start + page_size]
    
    return {
        "companies": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_company(store: dict[str, Any], company_id: str) -> Optional[dict]:
    company = store[COMPANIES_COLLECTION].get(company_id)
    user = store[USERS_COLLECTION].get(company_id)
    
    if not company or not user:
        return None
    
    combined = {**user, **company}
    combined["job_count"] = len([j for j in store[JOBS_COLLECTION].values() 
                               if j.get("company_id") == company_id and j.get("status") != "archived"])
    combined["application_count"] = _count_company_applications(store, company_id)
    return combined

def update_company(store: dict[str, Any], company_id: str, data: CompanyRequest) -> Optional[dict]:
    company = store[COMPANIES_COLLECTION].get(company_id)
    if not company:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        company[field] = value
    
    return get_company(store, company_id)

def verify_company(store: dict[str, Any], company_id: str, verification_status: str, notes: str = None) -> Optional[dict]:
    company = store[COMPANIES_COLLECTION].get(company_id)
    if not company:
        return None
    
    company["verification_status"] = verification_status
    
    # Create notification
    create_notification(store, company_id, 
                       "Company Verification Update",
                       f"Your company has been {verification_status}",
                       "profile_update")
    
    return get_company(store, company_id)

def _count_company_applications(store: dict[str, Any], company_id: str) -> int:
    count = 0
    for application in store[APPLICATIONS_COLLECTION].values():
        job = store[JOBS_COLLECTION].get(application.get("job_id", ""))
        if job and job.get("company_id") == company_id:
            count += 1
    return count

# Job functions
def create_job(store: dict[str, Any], company_id: str, data: JobRequest) -> dict:
    # Verify company exists and is verified
    company = store[COMPANIES_COLLECTION].get(company_id)
    if not company:
        raise ValueError("Company not found")
    
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    job = {
        "id": job_id,
        "company_id": company_id,
        **data.model_dump(),
        "application_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store[JOBS_COLLECTION][job_id] = job
    
    # Add company name
    job["company_name"] = company.get("company_name", "")
    
    return job

def get_jobs(store: dict[str, Any], search: str = None, job_type: str = None,
            location: str = None, company_id: str = None, skills: str = None,
            status: str = None, page: int = 1, page_size: int = 25) -> dict:
    jobs = []
    
    # Add company names and application counts
    for job in store[JOBS_COLLECTION].values():
        job_copy = dict(job)
        company = store[COMPANIES_COLLECTION].get(job["company_id"])
        job_copy["company_name"] = company.get("company_name", "") if company else ""
        job_copy["application_count"] = len([a for a in store[APPLICATIONS_COLLECTION].values()
                                           if a.get("job_id") == job["id"] and a.get("status") != "withdrawn"])
        jobs.append(job_copy)
    
    # Apply filters
    if search:
        search_lower = search.lower()
        jobs = [j for j in jobs if 
               search_lower in str(j.get("title", "")).lower() or
               search_lower in str(j.get("description", "")).lower()]
    
    if job_type:
        jobs = [j for j in jobs if j.get("job_type") == job_type]
    
    if location:
        location_lower = location.lower()
        jobs = [j for j in jobs if location_lower in str(j.get("location", "")).lower()]
    
    if company_id:
        jobs = [j for j in jobs if j.get("company_id") == company_id]
    
    if skills:
        skill_terms = skills.lower().split(",")
        jobs = [j for j in jobs if 
               any(skill.strip() in str(j.get("required_skills", [])).lower() or
                   skill.strip() in str(j.get("preferred_skills", [])).lower()
                   for skill in skill_terms)]
    
    if status:
        jobs = [j for j in jobs if j.get("status") == status]
    
    # Sort by created_at desc
    jobs.sort(key=lambda j: j.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(jobs)
    start = (page - 1) * page_size
    paginated = jobs[start:start + page_size]
    
    return {
        "jobs": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    job = store[JOBS_COLLECTION].get(job_id)
    if not job:
        return None
    
    job_copy = dict(job)
    company = store[COMPANIES_COLLECTION].get(job["company_id"])
    job_copy["company_name"] = company.get("company_name", "") if company else ""
    job_copy["application_count"] = len([a for a in store[APPLICATIONS_COLLECTION].values()
                                       if a.get("job_id") == job_id and a.get("status") != "withdrawn"])
    
    return job_copy

def update_job(store: dict[str, Any], job_id: str, data: JobRequest) -> Optional[dict]:
    job = store[JOBS_COLLECTION].get(job_id)
    if not job:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        job[field] = value
    
    job["updated_at"] = datetime.utcnow()
    
    return get_job(store, job_id)

def delete_job(store: dict[str, Any], job_id: str) -> bool:
    job = store[JOBS_COLLECTION].get(job_id)
    if not job:
        return False
    
    # Check for non-withdrawn applications
    has_applications = any(a.get("job_id") == job_id and a.get("status") != "withdrawn"
                          for a in store[APPLICATIONS_COLLECTION].values())
    
    if has_applications:
        # Soft delete by archiving
        job["status"] = "archived"
    else:
        del store[JOBS_COLLECTION][job_id]
    
    return True

# Application functions
def create_application(store: dict[str, Any], student_id: str, data: ApplicationRequest) -> dict:
    # Verify student and job exist
    student = store[STUDENTS_COLLECTION].get(student_id)
    job = store[JOBS_COLLECTION].get(data.job_id)
    
    if not student:
        raise ValueError("Student not found")
    if not job:
        raise ValueError("Job not found")
    
    # Check profile completion
    profile_completion = _calculate_profile_completion(student)
    if profile_completion < 50:
        raise ValueError("Profile must be at least 50% complete to apply")
    
    # Check for duplicate application
    for app in store[APPLICATIONS_COLLECTION].values():
        if app.get("student_id") == student_id and app.get("job_id") == data.job_id:
            raise ValueError("You have already applied to this job")
    
    # Check if job is published and not past deadline
    if job.get("status") != "published":
        raise ValueError("Job is not available for applications")
    
    if job.get("application_deadline"):
        deadline = job["application_deadline"]
        if isinstance(deadline, str):
            deadline = datetime.fromisoformat(deadline).date()
        if deadline < date.today():
            raise ValueError("Application deadline has passed")
    
    app_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    application = {
        "id": app_id,
        "student_id": student_id,
        "job_id": data.job_id,
        "cover_letter": data.cover_letter,
        "custom_answers": data.custom_answers or {},
        "status": "submitted",
        "notes": None,
        "applied_at": now,
        "updated_at": now
    }
    
    store[APPLICATIONS_COLLECTION][app_id] = application
    
    return _enrich_application(store, application)

def get_applications(store: dict[str, Any], student_id: str = None, job_id: str = None,
                    company_id: str = None, status: str = None, page: int = 1, page_size: int = 25) -> dict:
    applications = list(store[APPLICATIONS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        applications = [a for a in applications if a.get("student_id") == student_id]
    
    if job_id:
        applications = [a for a in applications if a.get("job_id") == job_id]
    
    if company_id:
        # Filter by company through jobs
        company_job_ids = {j["id"] for j in store[JOBS_COLLECTION].values() 
                          if j.get("company_id") == company_id}
        applications = [a for a in applications if a.get("job_id") in company_job_ids]
    
    if status:
        applications = [a for a in applications if a.get("status") == status]
    
    # Enrich with related data
    enriched = [_enrich_application(store, app) for app in applications]
    
    # Sort by applied_at desc
    enriched.sort(key=lambda a: a.get("applied_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "applications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_application(store: dict[str, Any], app_id: str) -> Optional[dict]:
    application = store[APPLICATIONS_COLLECTION].get(app_id)
    if not application:
        return None
    
    return _enrich_application(store, application)

def update_application_status(store: dict[str, Any], app_id: str, status: str, notes: str = None) -> Optional[dict]:
    application = store[APPLICATIONS_COLLECTION].get(app_id)
    if not application:
        return None
    
    application["status"] = status
    application["notes"] = notes
    application["updated_at"] = datetime.utcnow()
    
    # Create notification for student
    student_id = application.get("student_id")
    if student_id:
        create_notification(store, student_id,
                          "Application Status Update",
                          f"Your application status has been updated to: {status}",
                          "application_status")
    
    return _enrich_application(store, application)

def withdraw_application(store: dict[str, Any], app_id: str) -> bool:
    application = store[APPLICATIONS_COLLECTION].get(app_id)
    if not application:
        return False
    
    # Check if withdrawal is allowed
    if application.get("status") in ["accepted", "rejected"]:
        return False
    
    application["status"] = "withdrawn"
    application["updated_at"] = datetime.utcnow()
    
    return True

def _enrich_application(store: dict[str, Any], application: dict) -> dict:
    enriched = dict(application)
    
    # Add student name
    student = store[STUDENTS_COLLECTION].get(application.get("student_id"))
    user = store[USERS_COLLECTION].get(application.get("student_id"))
    if user:
        enriched["student_name"] = f"{user.get('first_name', '')} {user.get('last_name', '')}".strip()
    else:
        enriched["student_name"] = "Unknown Student"
    
    # Add job title and company name
    job = store[JOBS_COLLECTION].get(application.get("job_id"))
    if job:
        enriched["job_title"] = job.get("title", "Unknown Job")
        company = store[COMPANIES_COLLECTION].get(job.get("company_id"))
        enriched["company_name"] = company.get("company_name", "Unknown Company") if company else "Unknown Company"
    else:
        enriched["job_title"] = "Unknown Job"
        enriched["company_name"] = "Unknown Company"
    
    return enriched

# Notification functions
def create_notification(store: dict[str, Any], user_id: str, title: str, message: str, type: str) -> dict:
    notification_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    notification = {
        "id": notification_id,
        "user_id": user_id,
        "title": title,
        "message": message,
        "type": type,
        "is_read": False,
        "created_at": now
    }
    
    store[NOTIFICATIONS_COLLECTION][notification_id] = notification
    return notification

def get_notifications(store: dict[str, Any], user_id: str, unread_only: bool = False,
                     page: int = 1, page_size: int = 25) -> dict:
    notifications = [n for n in store[NOTIFICATIONS_COLLECTION].values() 
                    if n.get("user_id") == user_id]
    
    if unread_only:
        notifications = [n for n in notifications if not n.get("is_read")]
    
    # Sort by created_at desc
    notifications.sort(key=lambda n: n.get("created_at", datetime.min), reverse=True)
    
    # Calculate unread count
    unread_count = len([n for n in notifications if not n.get("is_read")])
    
    # Paginate
    total = len(notifications)
    start = (page - 1) * page_size
    paginated = notifications[start:start + page_size]
    
    return {
        "notifications": paginated,
        "total": total,
        "unread_count": unread_count
    }

def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store[NOTIFICATIONS_COLLECTION].get(notification_id)
    if not notification:
        return None
    
    notification["is_read"] = True
    return notification

# Analytics functions
def get_dashboard_analytics(store: dict[str, Any]) -> dict:
    students = list(store[STUDENTS_COLLECTION].values())
    companies = list(store[COMPANIES_COLLECTION].values())
    jobs = list(store[JOBS_COLLECTION].values())
    applications = list(store[APPLICATIONS_COLLECTION].values())
    
    # Applications by status
    applications_by_status = {}
    for app in applications:
        status = app.get("status", "submitted")
        applications_by_status[status] = applications_by_status.get(status, 0) + 1
    
    # Recent applications (last 5)
    recent_apps = sorted(applications, key=lambda a: a.get("applied_at", datetime.min), reverse=True)[:5]
    recent_enriched = [_enrich_application(store, app) for app in recent_apps]
    
    # Top companies by job count (top 5)
    company_job_counts = {}
    for job in jobs:
        company_id = job.get("company_id")
        if company_id:
            company_job_counts[company_id] = company_job_counts.get(company_id, 0) + 1
    
    top_company_ids = sorted(company_job_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    top_companies = []
    for company_id, _ in top_company_ids:
        company_data = get_company(store, company_id)
        if company_data:
            top_companies.append(company_data)
    
    # Placement rate calculation
    accepted_count = len([a for a in applications if a.get("status") == "accepted"])
    total_students = len(students)
    placement_rate = (accepted_count / total_students * 100) if total_students > 0 else 0.0
    
    return {
        "total_students": total_students,
        "total_companies": len(companies),
        "total_jobs": len(jobs),
        "total_applications": len(applications),
        "applications_by_status": applications_by_status,
        "recent_applications": recent_enriched,
        "top_companies": top_companies,
        "placement_rate": round(placement_rate, 2)
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return  # Already seeded
    
    # Create sample coordinators
    coord_data = UserCreate(
        email="coordinator@university.edu",
        password="password123",
        first_name="Sarah",
        last_name="Johnson",
        role="coordinator"
    )
    coordinator = create_user(store, coord_data)
    
    # Create sample students
    student_users = [
        UserCreate(email="alice@student.edu", password="password123", first_name="Alice", last_name="Smith", role="student"),
        UserCreate(email="bob@student.edu", password="password123", first_name="Bob", last_name="Jones", role="student"),
        UserCreate(email="carol@student.edu", password="password123", first_name="Carol", last_name="Davis", role="student"),
    ]
    
    student_ids = []
    for user_data in student_users:
        user = create_user(store, user_data)
        student_ids.append(user["id"])
    
    # Update student profiles
    today = date.today()
    student_updates = [
        StudentRequest(
            university="Tech University", degree="Computer Science", graduation_year=2024,
            gpa=3.8, skills=["Python", "React", "Machine Learning"],
            experience_level="entry", bio="Passionate about AI and web development",
            location="San Francisco, CA", profile_visibility="public"
        ),
        StudentRequest(
            university="State College", degree="Software Engineering", graduation_year=2024,
            gpa=3.6, skills=["Java", "Spring Boot", "PostgreSQL"],
            experience_level="entry", bio="Backend developer with internship experience",
            location="Austin, TX", profile_visibility="public"
        ),
        StudentRequest(
            university="Metro University", degree="Data Science", graduation_year=2025,
            gpa=3.9, skills=["Python", "TensorFlow", "SQL"],
            experience_level="entry", bio="Data science enthusiast",
            location="Seattle, WA", profile_visibility="public"
        )
    ]
    
    for i, update in enumerate(student_updates):
        update_student(store, student_ids[i], update)
    
    # Create sample companies
    company_users = [
        UserCreate(email="hiring@techcorp.com", password="password123", first_name="Jane", last_name="Doe", role="company", company_name="TechCorp"),
        UserCreate(email="hr@innovate.com", password="password123", first_name="Mike", last_name="Wilson", role="company", company_name="Innovate Solutions"),
        UserCreate(email="talent@startup.io", password="password123", first_name="Lisa", last_name="Chen", role="company", company_name="StartupIO"),
    ]
    
    company_ids = []
    for user_data in company_users:
        user = create_user(store, user_data)
        company_ids.append(user["id"])
    
    # Update company profiles
    company_updates = [
        CompanyRequest(
            description="Leading technology company focused on AI solutions",
            industry="Technology", website="https://techcorp.com",
            location="San Francisco, CA", size="large"
        ),
        CompanyRequest(
            description="Innovative consulting firm helping businesses transform",
            industry="Consulting", website="https://innovate.com",
            location="Austin, TX", size="medium"
        ),
        CompanyRequest(
            description="Fast-growing startup in the fintech space",
            industry="Financial Technology", website="https://startup.io",
            location="Seattle, WA", size="startup"
        )
    ]
    
    for i, update in enumerate(company_updates):
        update_company(store, company_ids[i], update)
        # Verify companies
        verify_company(store, company_ids[i], "verified")
    
    # Create sample jobs
    job_data = [
        JobRequest(
            title="Software Engineer - Entry Level",
            description="Join our team as a junior software engineer working on cutting-edge AI applications.",
            job_type="full_time", location="San Francisco, CA",
            required_skills=["Python", "JavaScript"], preferred_skills=["React", "Machine Learning"],
            experience_required="entry", salary_min=80000, salary_max=100000,
            application_deadline=today + timedelta(days=30), status="published"
        ),
        JobRequest(
            title="Backend Developer Intern",
            description="Summer internship program for backend development using modern technologies.",
            job_type="internship", location="Austin, TX",
            required_skills=["Java", "Spring"], preferred_skills=["PostgreSQL", "Docker"],
            experience_required="entry", salary_min=25, salary_max=30,
            application_deadline=today + timedelta(days=45), status="published"
        ),
        JobRequest(
            title="Data Analyst",
            description="Analyze large datasets to drive business insights and decision making.",
            job_type="full_time", location="Seattle, WA",
            required_skills=["Python", "SQL"], preferred_skills=["TensorFlow", "Tableau"],
            experience_required="entry", salary_min=70000, salary_max=85000,
            application_deadline=today + timedelta(days=60), status="published"
        )
    ]
    
    job_ids = []
    for i, job in enumerate(job_data):
        created_job = create_job(store, company_ids[i], job)
        job_ids.append(created_job["id"])
    
    # Create sample applications
    app_data = [
        ApplicationRequest(
            job_id=job_ids[0],
            cover_letter="I am excited to apply for the Software Engineer position. My experience with Python and passion for AI make me a great fit."
        ),
        ApplicationRequest(
            job_id=job_ids[1],
            cover_letter="I would love to join your internship program to gain hands-on experience with backend development."
        ),
        ApplicationRequest(
            job_id=job_ids[2],
            cover_letter="As a data science student, I am eager to apply my analytical skills in a real-world setting."
        )
    ]
    
    for i, app in enumerate(app_data):
        create_application(store, student_ids[i], app)
    
    # Create some notifications
    for student_id in student_ids:
        create_notification(store, student_id,
                          "Welcome to the Platform",
                          "Complete your profile to start applying for jobs!",
                          "system")