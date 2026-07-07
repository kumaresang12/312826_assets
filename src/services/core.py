import uuid
import hashlib
from datetime import datetime, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import (
    UserCreate, UserUpdate, CohortCreate, CohortUpdate, CourseCreate, CourseUpdate,
    LoginResponse, UserResponse, CohortResponse, CourseResponse, CartResponse,
    CartItemResponse, EnrollmentResponse, FacultyDashboardResponse,
    PaginationResponse
)

# Collection names
USERS_COLLECTION = "users"
COHORTS_COLLECTION = "cohorts"
COURSES_COLLECTION = "courses"
PREREQUISITES_COLLECTION = "prerequisites"
COHORT_ASSIGNMENTS_COLLECTION = "cohort_assignments"
COHORT_COURSES_COLLECTION = "cohort_courses"
ENROLLMENT_CARTS_COLLECTION = "enrollment_carts"
CART_ITEMS_COLLECTION = "cart_items"
ENROLLMENTS_COLLECTION = "enrollments"
ENROLLMENT_COURSES_COLLECTION = "enrollment_courses"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256."""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == hashed

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    """Create a new user."""
    # Check for unique email
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "created_at": now,
        "updated_at": now
    }
    store[USERS_COLLECTION][user_id] = user
    return user

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    return store[USERS_COLLECTION].get(user_id)

def authenticate_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Authenticate user and return login response."""
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == email:
            user = u
            break
    
    if not user or not _verify_password(password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate a simple token (in production, use JWT)
    token = f"token_{user['id']}_{int(datetime.utcnow().timestamp())}"
    
    return {
        "user": user,
        "token": token
    }

def get_users(store: dict[str, Any], role_filter: Optional[List[str]] = None, 
              search: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get users with filtering and pagination."""
    users = list(store[USERS_COLLECTION].values())
    
    # Filter by role
    if role_filter:
        users = [u for u in users if u.get("role") in role_filter]
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        users = [u for u in users if (
            search_lower in u.get("first_name", "").lower() or
            search_lower in u.get("last_name", "").lower() or
            search_lower in u.get("email", "").lower()
        )]
    
    # Sort by created_at desc
    users.sort(key=lambda u: u.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(users)
    start = (page - 1) * page_size
    paginated = users[start:start + page_size]
    
    return {
        "users": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Cohort functions
def create_cohort(store: dict[str, Any], data: CohortCreate) -> dict:
    """Create a new cohort."""
    if data.enrollment_end <= data.enrollment_start:
        raise HTTPException(status_code=422, detail="Enrollment end must be after start")
    
    cohort_id = str(uuid.uuid4())
    now = datetime.utcnow()
    cohort = {
        "id": cohort_id,
        "name": data.name,
        "description": data.description,
        "status": "ACTIVE",
        "enrollment_start": data.enrollment_start,
        "enrollment_end": data.enrollment_end,
        "capacity": data.capacity,
        "student_count": 0,
        "created_at": now,
        "updated_at": now
    }
    store[COHORTS_COLLECTION][cohort_id] = cohort
    return cohort

def get_cohort(store: dict[str, Any], cohort_id: str) -> Optional[dict]:
    """Get cohort by ID with student count."""
    cohort = store[COHORTS_COLLECTION].get(cohort_id)
    if not cohort:
        return None
    
    # Calculate student count
    student_count = sum(1 for ca in store[COHORT_ASSIGNMENTS_COLLECTION].values()
                       if ca["cohort_id"] == cohort_id)
    cohort = cohort.copy()
    cohort["student_count"] = student_count
    return cohort

def get_cohorts(store: dict[str, Any], status_filter: Optional[List[str]] = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get cohorts with filtering and pagination."""
    cohorts = []
    
    # Add student count to each cohort
    for cohort in store[COHORTS_COLLECTION].values():
        cohort_copy = cohort.copy()
        student_count = sum(1 for ca in store[COHORT_ASSIGNMENTS_COLLECTION].values()
                           if ca["cohort_id"] == cohort["id"])
        cohort_copy["student_count"] = student_count
        cohorts.append(cohort_copy)
    
    # Filter by status
    if status_filter:
        cohorts = [c for c in cohorts if c.get("status") in status_filter]
    
    # Sort by created_at desc
    cohorts.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(cohorts)
    start = (page - 1) * page_size
    paginated = cohorts[start:start + page_size]
    
    return {
        "cohorts": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_cohort(store: dict[str, Any], cohort_id: str, data: CohortUpdate) -> Optional[dict]:
    """Update cohort."""
    cohort = store[COHORTS_COLLECTION].get(cohort_id)
    if not cohort:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate enrollment dates if both are provided
    enrollment_start = update_data.get("enrollment_start", cohort["enrollment_start"])
    enrollment_end = update_data.get("enrollment_end", cohort["enrollment_end"])
    if enrollment_end <= enrollment_start:
        raise HTTPException(status_code=422, detail="Enrollment end must be after start")
    
    for field, value in update_data.items():
        cohort[field] = value
    cohort["updated_at"] = datetime.utcnow()
    
    # Add student count
    student_count = sum(1 for ca in store[COHORT_ASSIGNMENTS_COLLECTION].values()
                       if ca["cohort_id"] == cohort_id)
    cohort["student_count"] = student_count
    
    return cohort

def get_student_cohort(store: dict[str, Any], student_id: str) -> dict:
    """Get student's assigned cohort."""
    # Find cohort assignment
    assignment = None
    for ca in store[COHORT_ASSIGNMENTS_COLLECTION].values():
        if ca["student_id"] == student_id:
            assignment = ca
            break
    
    if not assignment:
        raise HTTPException(status_code=404, detail="Student not assigned to a cohort")
    
    cohort = get_cohort(store, assignment["cohort_id"])
    if not cohort:
        raise HTTPException(status_code=404, detail="Assigned cohort not found")
    
    return cohort

# Course functions
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    """Create a new course."""
    # Check for unique code
    for course in store[COURSES_COLLECTION].values():
        if course["code"] == data.code:
            raise HTTPException(status_code=422, detail="Course code already exists")
    
    # Validate prerequisites exist
    if data.prerequisites:
        for prereq_id in data.prerequisites:
            if prereq_id not in store[COURSES_COLLECTION]:
                raise HTTPException(status_code=422, detail=f"Prerequisite course {prereq_id} not found")
    
    course_id = str(uuid.uuid4())
    now = datetime.utcnow()
    course = {
        "id": course_id,
        "code": data.code,
        "title": data.title,
        "description": data.description,
        "instructor": data.instructor,
        "capacity": data.capacity,
        "credits": data.credits,
        "prerequisites": data.prerequisites or [],
        "created_at": now,
        "updated_at": now
    }
    store[COURSES_COLLECTION][course_id] = course
    
    # Create prerequisite records
    if data.prerequisites:
        for prereq_id in data.prerequisites:
            prereq_record_id = str(uuid.uuid4())
            store[PREREQUISITES_COLLECTION][prereq_record_id] = {
                "id": prereq_record_id,
                "course_id": course_id,
                "prerequisite_course_id": prereq_id,
                "created_at": now
            }
    
    return course

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    """Get course by ID."""
    return store[COURSES_COLLECTION].get(course_id)

def get_courses(store: dict[str, Any], search: Optional[str] = None,
                instructor_filter: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get courses with filtering and pagination."""
    courses = list(store[COURSES_COLLECTION].values())
    
    # Search by title or code
    if search:
        search_lower = search.lower()
        courses = [c for c in courses if (
            search_lower in c.get("title", "").lower() or
            search_lower in c.get("code", "").lower()
        )]
    
    # Filter by instructor
    if instructor_filter:
        courses = [c for c in courses if instructor_filter.lower() in c.get("instructor", "").lower()]
    
    # Sort by created_at desc
    courses.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(courses)
    start = (page - 1) * page_size
    paginated = courses[start:start + page_size]
    
    return {
        "courses": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    """Update course."""
    course = store[COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate prerequisites exist
    if "prerequisites" in update_data:
        for prereq_id in update_data["prerequisites"] or []:
            if prereq_id not in store[COURSES_COLLECTION]:
                raise HTTPException(status_code=422, detail=f"Prerequisite course {prereq_id} not found")
    
    for field, value in update_data.items():
        course[field] = value
    course["updated_at"] = datetime.utcnow()
    
    # Update prerequisite records if prerequisites changed
    if "prerequisites" in update_data:
        # Remove old prerequisites
        to_remove = [p for p in store[PREREQUISITES_COLLECTION].values()
                    if p["course_id"] == course_id]
        for p in to_remove:
            del store[PREREQUISITES_COLLECTION][p["id"]]
        
        # Add new prerequisites
        if update_data["prerequisites"]:
            now = datetime.utcnow()
            for prereq_id in update_data["prerequisites"]:
                prereq_record_id = str(uuid.uuid4())
                store[PREREQUISITES_COLLECTION][prereq_record_id] = {
                    "id": prereq_record_id,
                    "course_id": course_id,
                    "prerequisite_course_id": prereq_id,
                    "created_at": now
                }
    
    return course

def get_cohort_courses(store: dict[str, Any], cohort_id: str, page: int = 1, page_size: int = 20) -> dict:
    """Get courses available for a cohort."""
    cohort = get_cohort(store, cohort_id)
    if not cohort:
        raise HTTPException(status_code=404, detail="Cohort not found")
    
    # For simplicity, return all courses (in a real system, would check cohort-course assignments)
    courses = list(store[COURSES_COLLECTION].values())
    
    # Sort by created_at desc
    courses.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(courses)
    start = (page - 1) * page_size
    paginated = courses[start:start + page_size]
    
    return {
        "courses": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Cart functions
def get_student_cart(store: dict[str, Any], student_id: str) -> dict:
    """Get or create student's cart."""
    # Find existing cart
    cart = None
    for c in store[ENROLLMENT_CARTS_COLLECTION].values():
        if c["student_id"] == student_id:
            cart = c
            break
    
    # Create cart if it doesn't exist
    if not cart:
        cart_id = str(uuid.uuid4())
        now = datetime.utcnow()
        cart = {
            "id": cart_id,
            "student_id": student_id,
            "created_at": now,
            "updated_at": now
        }
        store[ENROLLMENT_CARTS_COLLECTION][cart_id] = cart
    
    # Get cart items with course details
    items = []
    total_credits = 0
    
    for item in store[CART_ITEMS_COLLECTION].values():
        if item.get("cart_id") == cart["id"]:
            course = get_course(store, item["course_id"])
            if course:
                items.append({
                    "id": item["id"],
                    "course": course,
                    "added_at": item["added_at"]
                })
                total_credits += course.get("credits", 0)
    
    cart_response = cart.copy()
    cart_response["items"] = items
    cart_response["total_credits"] = total_credits
    
    return cart_response

def add_cart_item(store: dict[str, Any], student_id: str, course_id: str) -> dict:
    """Add course to student's cart."""
    # Verify course exists
    course = get_course(store, course_id)
    if not course:
        raise HTTPException(status_code=422, detail="Course not found")
    
    # Get or create cart
    cart = get_student_cart(store, student_id)
    
    # Check if already in cart
    for item in store[CART_ITEMS_COLLECTION].values():
        if item.get("cart_id") == cart["id"] and item.get("course_id") == course_id:
            raise HTTPException(status_code=422, detail="Course already in cart")
    
    # Check maximum courses (6)
    current_count = sum(1 for item in store[CART_ITEMS_COLLECTION].values()
                       if item.get("cart_id") == cart["id"])
    if current_count >= 6:
        raise HTTPException(status_code=422, detail="Maximum 6 courses allowed in cart")
    
    # Add item
    item_id = str(uuid.uuid4())
    now = datetime.utcnow()
    cart_item = {
        "id": item_id,
        "cart_id": cart["id"],
        "course_id": course_id,
        "added_at": now
    }
    store[CART_ITEMS_COLLECTION][item_id] = cart_item
    
    # Update cart timestamp
    store[ENROLLMENT_CARTS_COLLECTION][cart["id"]]["updated_at"] = now
    
    return {
        "id": item_id,
        "course": course,
        "added_at": now
    }

def remove_cart_item(store: dict[str, Any], item_id: str, student_id: str) -> bool:
    """Remove item from cart."""
    item = store[CART_ITEMS_COLLECTION].get(item_id)
    if not item:
        return False
    
    # Verify ownership
    cart = None
    for c in store[ENROLLMENT_CARTS_COLLECTION].values():
        if c["id"] == item["cart_id"] and c["student_id"] == student_id:
            cart = c
            break
    
    if not cart:
        return False
    
    del store[CART_ITEMS_COLLECTION][item_id]
    
    # Update cart timestamp
    store[ENROLLMENT_CARTS_COLLECTION][cart["id"]]["updated_at"] = datetime.utcnow()
    
    return True

def clear_cart(store: dict[str, Any], student_id: str) -> None:
    """Clear all items from student's cart."""
    # Find cart
    cart = None
    for c in store[ENROLLMENT_CARTS_COLLECTION].values():
        if c["student_id"] == student_id:
            cart = c
            break
    
    if not cart:
        return
    
    # Remove all items
    items_to_remove = [item_id for item_id, item in store[CART_ITEMS_COLLECTION].items()
                      if item.get("cart_id") == cart["id"]]
    for item_id in items_to_remove:
        del store[CART_ITEMS_COLLECTION][item_id]
    
    # Update cart timestamp
    store[ENROLLMENT_CARTS_COLLECTION][cart["id"]]["updated_at"] = datetime.utcnow()

# Enrollment functions
def submit_enrollment(store: dict[str, Any], student_id: str) -> dict:
    """Submit enrollment from cart."""
    cart = get_student_cart(store, student_id)
    
    if not cart["items"]:
        raise HTTPException(status_code=422, detail="Cart is empty")
    
    # Get student's cohort
    try:
        cohort = get_student_cohort(store, student_id)
    except HTTPException:
        raise HTTPException(status_code=422, detail="Student not assigned to a cohort")
    
    # Create enrollment
    enrollment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    enrollment = {
        "id": enrollment_id,
        "student_id": student_id,
        "cohort_id": cohort["id"],
        "status": "PENDING",
        "feedback": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "submitted_at": now,
        "created_at": now,
        "updated_at": now
    }
    store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
    
    # Create enrollment course records
    for item in cart["items"]:
        enrollment_course_id = str(uuid.uuid4())
        store[ENROLLMENT_COURSES_COLLECTION][enrollment_course_id] = {
            "id": enrollment_course_id,
            "enrollment_id": enrollment_id,
            "course_id": item["course"]["id"],
            "created_at": now
        }
    
    # Clear cart
    clear_cart(store, student_id)
    
    # Return full enrollment with details
    return _get_enrollment_with_details(store, enrollment_id)

def get_student_enrollments(store: dict[str, Any], student_id: str, 
                           status_filter: Optional[List[str]] = None) -> dict:
    """Get student's enrollment history."""
    enrollments = []
    
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["student_id"] == student_id:
            if not status_filter or enrollment["status"] in status_filter:
                enrollment_details = _get_enrollment_with_details(store, enrollment["id"])
                enrollments.append(enrollment_details)
    
    # Sort by submitted_at desc
    enrollments.sort(key=lambda e: e.get("submitted_at") or datetime.min, reverse=True)
    
    return {
        "enrollments": enrollments,
        "pagination": {
            "page": 1,
            "page_size": len(enrollments),
            "total_count": len(enrollments),
            "total_pages": 1
        }
    }

def get_faculty_enrollments(store: dict[str, Any], status_filter: Optional[List[str]] = None,
                           cohort_id: Optional[str] = None, course_id: Optional[str] = None,
                           page: int = 1, page_size: int = 20) -> dict:
    """Get enrollments for faculty review."""
    enrollments = []
    
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        # Filter by status
        if status_filter and enrollment["status"] not in status_filter:
            continue
        
        # Filter by cohort
        if cohort_id and enrollment["cohort_id"] != cohort_id:
            continue
        
        # Filter by course
        if course_id:
            has_course = any(ec["course_id"] == course_id 
                           for ec in store[ENROLLMENT_COURSES_COLLECTION].values()
                           if ec["enrollment_id"] == enrollment["id"])
            if not has_course:
                continue
        
        enrollment_details = _get_enrollment_with_details(store, enrollment["id"])
        enrollments.append(enrollment_details)
    
    # Sort by submitted_at desc
    enrollments.sort(key=lambda e: e.get("submitted_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(enrollments)
    start = (page - 1) * page_size
    paginated = enrollments[start:start + page_size]
    
    return {
        "enrollments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def review_enrollment(store: dict[str, Any], enrollment_id: str, reviewer_id: str,
                     status: str, feedback: str) -> dict:
    """Review enrollment."""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    
    if enrollment["status"] != "PENDING":
        raise HTTPException(status_code=422, detail="Enrollment already reviewed")
    
    # Update enrollment
    now = datetime.utcnow()
    enrollment["status"] = status
    enrollment["feedback"] = feedback
    enrollment["reviewed_by"] = reviewer_id
    enrollment["reviewed_at"] = now
    enrollment["updated_at"] = now
    
    return _get_enrollment_with_details(store, enrollment_id)

def get_faculty_dashboard(store: dict[str, Any], faculty_id: str) -> dict:
    """Get faculty dashboard metrics."""
    enrollments = list(store[ENROLLMENTS_COLLECTION].values())
    
    pending_count = sum(1 for e in enrollments if e["status"] == "PENDING")
    
    reviewed = [e for e in enrollments if e["status"] != "PENDING"]
    total_reviewed = len(reviewed)
    
    approved_count = sum(1 for e in reviewed 
                        if e["status"] in ["APPROVED", "APPROVED_WITH_CONDITIONS"])
    approval_rate = (approved_count / total_reviewed * 100) if total_reviewed > 0 else 0
    
    # Get recent activity (last 5 reviewed)
    recent = sorted([e for e in reviewed if e.get("reviewed_at")],
                   key=lambda e: e["reviewed_at"], reverse=True)[:5]
    recent_activity = [_get_enrollment_with_details(store, e["id"]) for e in recent]
    
    return {
        "pending_count": pending_count,
        "total_reviewed": total_reviewed,
        "approval_rate": round(approval_rate, 2),
        "recent_activity": recent_activity
    }

def _get_enrollment_with_details(store: dict[str, Any], enrollment_id: str) -> dict:
    """Get enrollment with full student, cohort, and course details."""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return None
    
    # Get student
    student = get_user(store, enrollment["student_id"])
    
    # Get cohort
    cohort = get_cohort(store, enrollment["cohort_id"])
    
    # Get courses
    courses = []
    for ec in store[ENROLLMENT_COURSES_COLLECTION].values():
        if ec["enrollment_id"] == enrollment_id:
            course = get_course(store, ec["course_id"])
            if course:
                courses.append(course)
    
    # Get reviewer if exists
    reviewed_by = None
    if enrollment.get("reviewed_by"):
        reviewed_by = get_user(store, enrollment["reviewed_by"])
    
    return {
        **enrollment,
        "student": student,
        "cohort": cohort,
        "courses": courses,
        "reviewed_by": reviewed_by
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Only seed if users collection is empty
    if store[USERS_COLLECTION]:
        return
    
    now = datetime.utcnow()
    
    # Create sample users
    users_data = [
        {
            "email": "admin@university.edu",
            "password": "password123",
            "first_name": "Admin",
            "last_name": "User",
            "role": "ADMIN"
        },
        {
            "email": "faculty@university.edu",
            "password": "password123",
            "first_name": "Professor",
            "last_name": "Smith",
            "role": "FACULTY"
        },
        {
            "email": "student1@university.edu",
            "password": "password123",
            "first_name": "Alice",
            "last_name": "Johnson",
            "role": "STUDENT"
        },
        {
            "email": "student2@university.edu",
            "password": "password123",
            "first_name": "Bob",
            "last_name": "Wilson",
            "role": "STUDENT"
        }
    ]
    
    created_users = []
    for user_data in users_data:
        from src.schemas import UserCreate
        user_create = UserCreate(**user_data)
        user = create_user(store, user_create)
        created_users.append(user)
    
    # Create sample cohorts
    cohorts_data = [
        {
            "name": "Fall 2024 Computer Science",
            "description": "Computer Science cohort for Fall 2024 semester with focus on software engineering and algorithms.",
            "enrollment_start": now + timedelta(days=-30),
            "enrollment_end": now + timedelta(days=30),
            "capacity": 50
        },
        {
            "name": "Spring 2025 Data Science",
            "description": "Data Science cohort for Spring 2025 semester covering machine learning and statistical analysis.",
            "enrollment_start": now + timedelta(days=30),
            "enrollment_end": now + timedelta(days=90),
            "capacity": 40
        }
    ]
    
    created_cohorts = []
    for cohort_data in cohorts_data:
        from src.schemas import CohortCreate
        cohort_create = CohortCreate(**cohort_data)
        cohort = create_cohort(store, cohort_create)
        created_cohorts.append(cohort)
    
    # Create sample courses
    courses_data = [
        {
            "code": "CS101",
            "title": "Introduction to Computer Science",
            "description": "Fundamental concepts of computer science including programming basics, algorithms, and data structures.",
            "instructor": "Dr. Sarah Johnson",
            "capacity": 30,
            "credits": 3,
            "prerequisites": []
        },
        {
            "code": "CS201",
            "title": "Data Structures and Algorithms",
            "description": "Advanced data structures, algorithm design and analysis, complexity theory, and optimization techniques.",
            "instructor": "Prof. Michael Chen",
            "capacity": 25,
            "credits": 4,
            "prerequisites": []
        },
        {
            "code": "CS301",
            "title": "Database Systems",
            "description": "Database design, SQL, transaction processing, and database management system implementation.",
            "instructor": "Dr. Lisa Martinez",
            "capacity": 20,
            "credits": 3,
            "prerequisites": []
        },
        {
            "code": "DS101",
            "title": "Introduction to Data Science",
            "description": "Statistical analysis, data visualization, and machine learning fundamentals using Python and R.",
            "instructor": "Dr. Robert Kim",
            "capacity": 35,
            "credits": 3,
            "prerequisites": []
        }
    ]
    
    created_courses = []
    for course_data in courses_data:
        from src.schemas import CourseCreate
        course_create = CourseCreate(**course_data)
        course = create_course(store, course_create)
        created_courses.append(course)
    
    # Update prerequisites after courses are created
    cs201 = next(c for c in created_courses if c["code"] == "CS201")
    cs101 = next(c for c in created_courses if c["code"] == "CS101")
    
    # Make CS101 a prerequisite for CS201
    cs201["prerequisites"] = [cs101["id"]]
    prereq_id = str(uuid.uuid4())
    store[PREREQUISITES_COLLECTION][prereq_id] = {
        "id": prereq_id,
        "course_id": cs201["id"],
        "prerequisite_course_id": cs101["id"],
        "created_at": now
    }
    
    # Assign students to cohorts
    students = [u for u in created_users if u["role"] == "STUDENT"]
    if students and created_cohorts:
        for i, student in enumerate(students):
            cohort = created_cohorts[i % len(created_cohorts)]
            assignment_id = str(uuid.uuid4())
            store[COHORT_ASSIGNMENTS_COLLECTION][assignment_id] = {
                "id": assignment_id,
                "cohort_id": cohort["id"],
                "student_id": student["id"],
                "assigned_at": now,
                "created_at": now
            }
    
    # Create sample enrollments
    if students and created_cohorts and created_courses:
        student = students[0]
        cohort = created_cohorts[0]
        
        enrollment_id = str(uuid.uuid4())
        enrollment = {
            "id": enrollment_id,
            "student_id": student["id"],
            "cohort_id": cohort["id"],
            "status": "PENDING",
            "feedback": None,
            "reviewed_by": None,
            "reviewed_at": None,
            "submitted_at": now + timedelta(days=-5),
            "created_at": now + timedelta(days=-5),
            "updated_at": now + timedelta(days=-5)
        }
        store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
        
        # Add courses to enrollment
        sample_courses = created_courses[:2]  # First 2 courses
        for course in sample_courses:
            enrollment_course_id = str(uuid.uuid4())
            store[ENROLLMENT_COURSES_COLLECTION][enrollment_course_id] = {
                "id": enrollment_course_id,
                "enrollment_id": enrollment_id,
                "course_id": course["id"],
                "created_at": now + timedelta(days=-5)
            }