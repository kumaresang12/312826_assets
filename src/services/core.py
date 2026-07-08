import uuid
import hashlib
import secrets
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile
from fastapi.responses import Response
from src.schemas import UpdateStudentRequest, PublishUploadRequest

# Collection names
STUDENTS_COLLECTION = "students"
ADMINS_COLLECTION = "admins"  
GRADES_COLLECTION = "grades"
UPLOADS_COLLECTION = "uploads"
AUDIT_LOGS_COLLECTION = "audit_logs"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 with salt."""
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256((password + salt).encode()).hexdigest()
    return f"{salt}:{hashed}"

def _verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash."""
    try:
        salt, hashed = password_hash.split(":")
        return hashlib.sha256((password + salt).encode()).hexdigest() == hashed
    except ValueError:
        return False

def _generate_token() -> str:
    """Generate a simple JWT-like token."""
    return secrets.token_urlsafe(32)

def _next_student_id(store: dict[str, Any]) -> str:
    """Generate next sequential student ID."""
    count = len(store[STUDENTS_COLLECTION])
    return f"STUD-{count + 1:06d}"

def _next_admin_id(store: dict[str, Any]) -> str:
    """Generate next sequential admin ID."""
    count = len(store[ADMINS_COLLECTION])
    return f"ADM-{count + 1:06d}"

def _calculate_gpa(grades: List[dict]) -> float:
    """Calculate GPA from list of grade records."""
    if not grades:
        return 0.0
    
    total_points = sum(grade["gpa_points"] * grade["credits"] for grade in grades)
    total_credits = sum(grade["credits"] for grade in grades)
    
    return round(total_points / total_credits, 2) if total_credits > 0 else 0.0

def _get_current_student(store: dict[str, Any]) -> Optional[dict]:
    """Get current authenticated student (mock - returns first student)."""
    students = list(store[STUDENTS_COLLECTION].values())
    return students[0] if students else None

# Authentication functions
def login(store: dict[str, Any], identifier: str, password: str) -> dict:
    """Authenticate user by email or student/admin ID."""
    # Try student login first
    for student in store[STUDENTS_COLLECTION].values():
        if (student["email"] == identifier or student["student_id"] == identifier):
            if _verify_password(password, student["password_hash"]):
                student["last_login"] = datetime.utcnow()
                return {
                    "token": _generate_token(),
                    "user_type": "student",
                    "expires_in": 1800,  # 30 minutes
                    "user_id": student["id"]
                }
    
    # Try admin login
    for admin in store[ADMINS_COLLECTION].values():
        if (admin["email"] == identifier or admin["admin_id"] == identifier):
            if _verify_password(password, admin["password_hash"]):
                admin["last_login"] = datetime.utcnow()
                return {
                    "token": _generate_token(),
                    "user_type": "admin", 
                    "expires_in": 3600,  # 60 minutes
                    "user_id": admin["id"]
                }
    
    raise HTTPException(status_code=401, detail="Invalid credentials")

def reset_password(store: dict[str, Any], email: str) -> dict:
    """Send password reset email."""
    # Check if user exists
    user_exists = False
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"] == email:
            user_exists = True
            break
    
    if not user_exists:
        for admin in store[ADMINS_COLLECTION].values():
            if admin["email"] == email:
                user_exists = True
                break
    
    # Always return success for security (don't reveal if email exists)
    return {"message": "If the email exists in our system, a reset link has been sent"}

# Student dashboard and grades
def get_student_dashboard(store: dict[str, Any]) -> dict:
    """Get student dashboard data."""
    student = _get_current_student(store)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get all grades for this student
    student_grades = [g for g in store[GRADES_COLLECTION].values() 
                     if g["student_id"] == student["id"]]
    
    # Current semester (most recent)
    current_semester = "Fall 2023"  # Mock current semester
    current_grades = [g for g in student_grades if g["semester"] == current_semester]
    
    # Calculate current semester stats
    current_gpa = _calculate_gpa(current_grades)
    current_credits = sum(g["credits"] for g in current_grades)
    
    # Calculate cumulative stats
    cumulative_gpa = _calculate_gpa(student_grades)
    total_credits = sum(g["credits"] for g in student_grades)
    
    # Grade distribution
    grade_dist = {"A": 0, "B": 0, "C": 0, "D": 0, "F": 0}
    for grade in student_grades:
        if grade["grade"] in grade_dist:
            grade_dist[grade["grade"]] += 1
    
    # Recent results (last 5)
    recent_grades = sorted(student_grades, key=lambda x: x["created_at"], reverse=True)[:5]
    
    return {
        "student_info": {
            "student_id": student["student_id"],
            "name": student["name"],
            "email": student["email"],
            "department": student["department"],
            "program": student["program"]
        },
        "current_semester": {
            "semester": current_semester,
            "gpa": current_gpa,
            "credits_completed": current_credits,
            "credits_in_progress": 0
        },
        "cumulative_stats": {
            "cumulative_gpa": cumulative_gpa,
            "total_credits": total_credits,
            "semesters_completed": len(set(g["semester"] for g in student_grades))
        },
        "grade_distribution": grade_dist,
        "recent_results": recent_grades
    }

def get_student_grades(store: dict[str, Any], semester: Optional[str], 
                      course_code: Optional[str], page: int, page_size: int) -> dict:
    """Get student grades with filtering and pagination."""
    student = _get_current_student(store)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get student's grades
    grades = [g for g in store[GRADES_COLLECTION].values() 
             if g["student_id"] == student["id"]]
    
    # Apply filters
    if semester:
        grades = [g for g in grades if g["semester"] == semester]
    if course_code:
        grades = [g for g in grades if course_code.lower() in g["course_code"].lower()]
    
    # Sort by semester (most recent first)
    grades.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Paginate
    total = len(grades)
    start = (page - 1) * page_size
    paginated_grades = grades[start:start + page_size]
    
    return {
        "items": paginated_grades,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_student_transcript(store: dict[str, Any]) -> dict:
    """Get complete student transcript."""
    student = _get_current_student(store)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get all grades grouped by semester
    student_grades = [g for g in store[GRADES_COLLECTION].values() 
                     if g["student_id"] == student["id"]]
    
    # Group by semester
    semesters = {}
    for grade in student_grades:
        sem_key = f"{grade['semester']} {grade['academic_year']}"
        if sem_key not in semesters:
            semesters[sem_key] = []
        semesters[sem_key].append(grade)
    
    # Build academic record
    academic_record = []
    for sem_key, grades in semesters.items():
        semester_gpa = _calculate_gpa(grades)
        semester_credits = sum(g["credits"] for g in grades)
        
        academic_record.append({
            "semester": grades[0]["semester"],
            "academic_year": grades[0]["academic_year"],
            "courses": grades,
            "semester_gpa": semester_gpa,
            "semester_credits": semester_credits
        })
    
    # Calculate summary
    cumulative_gpa = _calculate_gpa(student_grades)
    total_credits = sum(g["credits"] for g in student_grades)
    
    return {
        "student_info": {
            "student_id": student["student_id"],
            "name": student["name"],
            "email": student["email"],
            "department": student["department"],
            "program": student["program"]
        },
        "academic_record": academic_record,
        "summary": {
            "cumulative_gpa": cumulative_gpa,
            "total_credits": total_credits,
            "graduation_status": "in_progress",
            "degree_awarded": None,
            "graduation_date": None
        }
    }

def download_transcript_pdf(store: dict[str, Any]) -> Response:
    """Generate and download transcript PDF."""
    student = _get_current_student(store)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Mock PDF generation - return empty response with PDF headers
    content = b"Mock PDF content for transcript"
    
    return Response(
        content=content,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=transcript_{student['student_id']}.pdf"
        }
    )

# Admin student management
def get_admin_students(store: dict[str, Any], search: Optional[str], 
                      department: Optional[str], status: Optional[str],
                      page: int, page_size: int) -> dict:
    """Get paginated list of students for admin."""
    students = list(store[STUDENTS_COLLECTION].values())
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        students = [s for s in students if 
                   search_lower in s["name"].lower() or
                   search_lower in s["email"].lower() or
                   search_lower in s["student_id"].lower()]
    
    # Apply department filter
    if department:
        students = [s for s in students if s["department"] == department]
    
    # Apply status filter
    if status:
        students = [s for s in students if s["enrollment_status"] == status]
    
    # Sort by name
    students.sort(key=lambda x: x["name"])
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    paginated_students = students[start:start + page_size]
    
    return {
        "items": paginated_students,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_admin_student_detail(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get detailed student information for admin."""
    return store[STUDENTS_COLLECTION].get(student_id)

def update_admin_student(store: dict[str, Any], student_id: str, 
                        data: UpdateStudentRequest) -> Optional[dict]:
    """Update student details."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Update fields that were provided
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    return student

def admin_reset_student_password(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Reset student password and generate temporary password."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Generate temporary password
    temp_password = secrets.token_urlsafe(12)
    student["password_hash"] = _hash_password(temp_password)
    student["updated_at"] = datetime.utcnow()
    
    return {
        "message": "Password has been reset successfully",
        "temporary_password": temp_password
    }

# Upload management
def upload_results_file(store: dict[str, Any], file: UploadFile, 
                       semester: str, academic_year: str) -> dict:
    """Upload and validate results file."""
    if not file.filename:
        raise HTTPException(status_code=422, detail="No file provided")
    
    # Validate file type
    if not file.filename.lower().endswith(('.csv', '.xlsx', '.xls')):
        raise HTTPException(status_code=422, detail="Only CSV and Excel files are supported")
    
    # Read file content
    try:
        content = file.file.read()
        file_size = len(content)
        
        # Parse CSV for validation
        if file.filename.lower().endswith('.csv'):
            csv_content = content.decode('utf-8')
            reader = csv.DictReader(io.StringIO(csv_content))
            rows = list(reader)
        else:
            # Mock Excel parsing
            rows = []
        
        # Validate data
        total_records = len(rows)
        valid_records = 0
        errors = []
        
        for i, row in enumerate(rows, 1):
            # Mock validation logic
            if row.get('student_id') and row.get('course_code') and row.get('grade'):
                valid_records += 1
            else:
                errors.append({
                    "row": i,
                    "field": "required_fields",
                    "error": "Missing required fields"
                })
        
        error_count = len(errors)
        
        # Create upload record
        upload_id = str(uuid.uuid4())
        upload_record = {
            "id": upload_id,
            "filename": file.filename,
            "original_filename": file.filename,
            "file_size": file_size,
            "status": "valid" if error_count == 0 else "invalid",
            "semester": semester,
            "academic_year": academic_year,
            "uploaded_by": "mock-admin-id",  # In real app, get from auth
            "total_records": total_records,
            "valid_records": valid_records,
            "error_count": error_count,
            "validation_errors": errors,
            "published_at": None,
            "scheduled_at": None,
            "notify_students": True,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        store[UPLOADS_COLLECTION][upload_id] = upload_record
        
        return {
            "upload_id": upload_id,
            "status": upload_record["status"],
            "message": "File validation completed successfully" if error_count == 0 else f"File has {error_count} validation errors",
            "total_records": total_records,
            "valid_records": valid_records,
            "error_count": error_count,
            "preview_url": None
        }
        
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Error processing file: {str(e)}")

def get_upload_history(store: dict[str, Any], status: Optional[str],
                      page: int, page_size: int) -> dict:
    """Get paginated upload history."""
    uploads = list(store[UPLOADS_COLLECTION].values())
    
    # Apply status filter
    if status:
        uploads = [u for u in uploads if u["status"] == status]
    
    # Sort by created_at (most recent first)
    uploads.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Paginate
    total = len(uploads)
    start = (page - 1) * page_size
    paginated_uploads = uploads[start:start + page_size]
    
    return {
        "items": paginated_uploads,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_upload_detail(store: dict[str, Any], upload_id: str) -> Optional[dict]:
    """Get detailed upload information."""
    return store[UPLOADS_COLLECTION].get(upload_id)

def publish_upload(store: dict[str, Any], upload_id: str, 
                  body: PublishUploadRequest) -> Optional[dict]:
    """Publish validated upload."""
    upload = store[UPLOADS_COLLECTION].get(upload_id)
    if not upload:
        return None
    
    if upload["status"] != "valid":
        raise HTTPException(status_code=422, detail="Upload must be valid before publishing")
    
    # Update upload status
    if body.publish_type == "immediate":
        upload["status"] = "published"
        upload["published_at"] = datetime.utcnow()
        
        # Create grades from upload (mock)
        # In real implementation, parse the file and create grade records
        
    elif body.publish_type == "scheduled":
        if not body.scheduled_at:
            raise HTTPException(status_code=422, detail="scheduled_at is required for scheduled publication")
        upload["status"] = "scheduled"
        upload["scheduled_at"] = body.scheduled_at
    
    upload["notify_students"] = body.notify_students
    upload["updated_at"] = datetime.utcnow()
    
    return upload

# Admin dashboard and reports
def get_admin_dashboard(store: dict[str, Any]) -> dict:
    """Get admin dashboard statistics."""
    students = list(store[STUDENTS_COLLECTION].values())
    uploads = list(store[UPLOADS_COLLECTION].values())
    
    # Calculate stats
    total_students = len(students)
    active_students = len([s for s in students if s["enrollment_status"] == "active"])
    total_uploads = len(uploads)
    pending_uploads = len([u for u in uploads if u["status"] in ["validating", "valid"]])
    
    # Mock additional stats
    results_published_today = 0
    student_logins_today = 0
    
    # Recent uploads (last 5)
    recent_uploads = sorted(uploads, key=lambda x: x["created_at"], reverse=True)[:5]
    
    return {
        "stats": {
            "total_students": total_students,
            "active_students": active_students,
            "total_uploads": total_uploads,
            "pending_uploads": pending_uploads,
            "results_published_today": results_published_today,
            "student_logins_today": student_logins_today
        },
        "recent_uploads": recent_uploads,
        "system_health": {
            "database_status": "healthy",
            "storage_usage": 65.5,
            "active_sessions": 23
        }
    }

def get_publication_history_report(store: dict[str, Any], 
                                  start_date: Optional[str],
                                  end_date: Optional[str]) -> dict:
    """Get publication history report."""
    uploads = list(store[UPLOADS_COLLECTION].values())
    
    # Filter by date range if provided
    if start_date or end_date:
        filtered_uploads = []
        for upload in uploads:
            upload_date = upload["created_at"].date()
            if start_date and upload_date < date.fromisoformat(start_date):
                continue
            if end_date and upload_date > date.fromisoformat(end_date):
                continue
            filtered_uploads.append(upload)
        uploads = filtered_uploads
    
    # Calculate summary
    published_uploads = [u for u in uploads if u["status"] == "published"]
    total_publications = len(published_uploads)
    total_students_affected = sum(u.get("valid_records", 0) for u in published_uploads)
    total_results_published = total_students_affected  # Same as students affected
    avg_validation_time = 2.5  # Mock average in minutes
    
    # Group by date for details
    details = {}
    for upload in uploads:
        date_key = upload["created_at"].date().isoformat()
        if date_key not in details:
            details[date_key] = {
                "date": date_key,
                "uploads": 0,
                "students_notified": 0,
                "validation_errors": 0
            }
        
        details[date_key]["uploads"] += 1
        if upload["status"] == "published":
            details[date_key]["students_notified"] += upload.get("valid_records", 0)
        details[date_key]["validation_errors"] += upload.get("error_count", 0)
    
    return {
        "period": {
            "start_date": start_date,
            "end_date": end_date
        },
        "summary": {
            "total_publications": total_publications,
            "total_students_affected": total_students_affected,
            "total_results_published": total_results_published,
            "avg_validation_time": avg_validation_time
        },
        "details": list(details.values())
    }

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed students
    if not store[STUDENTS_COLLECTION]:
        students_data = [
            {
                "name": "Alice Johnson",
                "email": "alice.johnson@university.edu",
                "password": "SecurePass123!",
                "department": "Computer Science",
                "program": "Bachelor of Science",
                "enrollment_status": "active",
                "enrollment_date": date.today() - timedelta(days=365*2),
                "phone": "+1-555-0101",
                "address": "123 Campus Drive, University City, ST 12345"
            },
            {
                "name": "Bob Smith", 
                "email": "bob.smith@university.edu",
                "password": "StrongPassword456!",
                "department": "Mathematics",
                "program": "Bachelor of Science",
                "enrollment_status": "active",
                "enrollment_date": date.today() - timedelta(days=365*1.5),
                "phone": "+1-555-0102",
                "address": "456 Student Lane, University City, ST 12345"
            },
            {
                "name": "Carol Davis",
                "email": "carol.davis@university.edu", 
                "password": "ComplexPass789!",
                "department": "Physics",
                "program": "Bachelor of Science",
                "enrollment_status": "active",
                "enrollment_date": date.today() - timedelta(days=365*3),
                "phone": "+1-555-0103",
                "address": "789 Academic Ave, University City, ST 12345"
            }
        ]
        
        for student_data in students_data:
            student_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            student = {
                "id": student_id,
                "student_id": _next_student_id(store),
                "name": student_data["name"],
                "email": student_data["email"],
                "password_hash": _hash_password(student_data["password"]),
                "department": student_data["department"],
                "program": student_data["program"],
                "enrollment_status": student_data["enrollment_status"],
                "enrollment_date": student_data["enrollment_date"],
                "phone": student_data["phone"],
                "address": student_data["address"],
                "last_login": None,
                "failed_login_attempts": 0,
                "account_locked_until": None,
                "created_at": now,
                "updated_at": now
            }
            
            store[STUDENTS_COLLECTION][student_id] = student
    
    # Seed admins
    if not store[ADMINS_COLLECTION]:
        admin_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        admin = {
            "id": admin_id,
            "admin_id": _next_admin_id(store),
            "name": "John Administrator",
            "email": "admin@university.edu",
            "password_hash": _hash_password("AdminPassword123!"),
            "role": "admin",
            "permissions": '["manage_students", "manage_grades", "manage_uploads"]',
            "last_login": None,
            "failed_login_attempts": 0,
            "account_locked_until": None,
            "created_at": now,
            "updated_at": now
        }
        
        store[ADMINS_COLLECTION][admin_id] = admin
    
    # Seed grades
    if not store[GRADES_COLLECTION]:
        students = list(store[STUDENTS_COLLECTION].values())
        if students:
            student = students[0]  # First student
            
            grades_data = [
                {
                    "course_code": "CS101",
                    "course_title": "Introduction to Computer Science",
                    "semester": "Fall",
                    "academic_year": "2023",
                    "grade": "A",
                    "gpa_points": 4.0,
                    "credits": 3,
                    "midterm_score": 88.5,
                    "final_score": 92.0,
                    "project_score": 95.5,
                    "participation_score": 90.0,
                    "instructor_feedback": "Excellent work throughout the semester",
                    "comments": "Outstanding student with strong programming skills"
                },
                {
                    "course_code": "MATH201",
                    "course_title": "Calculus II",
                    "semester": "Fall", 
                    "academic_year": "2023",
                    "grade": "B",
                    "gpa_points": 3.0,
                    "credits": 4,
                    "midterm_score": 82.0,
                    "final_score": 85.5,
                    "project_score": None,
                    "participation_score": 88.0,
                    "instructor_feedback": "Good understanding of concepts",
                    "comments": "Consistent performance"
                },
                {
                    "course_code": "ENG102",
                    "course_title": "English Composition",
                    "semester": "Spring",
                    "academic_year": "2023", 
                    "grade": "A",
                    "gpa_points": 4.0,
                    "credits": 3,
                    "midterm_score": 90.0,
                    "final_score": 94.5,
                    "project_score": 88.0,
                    "participation_score": 92.0,
                    "instructor_feedback": "Excellent writing skills",
                    "comments": "Well-structured essays and creative thinking"
                }
            ]
            
            for grade_data in grades_data:
                grade_id = str(uuid.uuid4())
                now = datetime.utcnow()
                
                grade = {
                    "id": grade_id,
                    "student_id": student["id"],
                    **grade_data,
                    "upload_id": None,
                    "created_at": now,
                    "updated_at": now
                }
                
                store[GRADES_COLLECTION][grade_id] = grade