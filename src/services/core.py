import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    UserCreate, UserUpdate,
    CourseCreate, CourseUpdate,
    EnrollmentCreate, EnrollmentUpdate,
    WishlistItemCreate
)
from src.database import get_store

# Collection keys
USERS_COLLECTION = "users"
COURSES_COLLECTION = "courses"
ENROLLMENTS_COLLECTION = "enrollments"
WISHLIST_COLLECTION = "wishlist_items"
MESSAGES_COLLECTION = "messages"

# User operations
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        **data.model_dump(),
        "preferences": data.preferences or {},
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][user_id] = user
    return user

def get_users(store: dict[str, Any], search: str = None, status: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    users = list(store[USERS_COLLECTION].values())

    # Search on name and email
    if search:
        search_lower = search.lower()
        users = [u for u in users if search_lower in u.get("name", "").lower() or
                 search_lower in u.get("email", "").lower()]

    # Status filter
    if status:
        users = [u for u in users if u.get("status") == status]

    # Sort
    reverse = (order == "desc")
    users.sort(key=lambda u: u.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(users)
    start = (page - 1) * page_size
    paginated = users[start : start + page_size]

    return {
        "users": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Check email uniqueness if email is being updated
    if data.email and data.email != user["email"]:
        for existing_user in store[USERS_COLLECTION].values():
            if existing_user["id"] != user_id and existing_user["email"] == data.email:
                raise HTTPException(status_code=400, detail="Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user

# Course operations
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    course_id = str(uuid.uuid4())
    now = datetime.utcnow()
    course = {
        "id": course_id,
        **data.model_dump(),
        "enrollment_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[COURSES_COLLECTION][course_id] = course
    return course

def get_courses(store: dict[str, Any], search: str = None, category: str = None,
                level: str = None, status: str = "active",
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    courses = list(store[COURSES_COLLECTION].values())

    # Search on title and description
    if search:
        search_lower = search.lower()
        courses = [c for c in courses if search_lower in c.get("title", "").lower() or
                   search_lower in c.get("description", "").lower()]

    # Category filter
    if category:
        courses = [c for c in courses if c.get("category") == category]

    # Level filter
    if level:
        courses = [c for c in courses if c.get("level") == level]

    # Status filter
    if status:
        courses = [c for c in courses if c.get("status") == status]

    # Update enrollment counts
    for course in courses:
        course["enrollment_count"] = _calculate_enrollment_count(store, course["id"])

    # Sort
    reverse = (order == "desc")
    courses.sort(key=lambda c: c.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(courses)
    start = (page - 1) * page_size
    paginated = courses[start : start + page_size]

    return {
        "courses": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store[COURSES_COLLECTION].get(course_id)
    if course:
        course = course.copy()
        course["enrollment_count"] = _calculate_enrollment_count(store, course_id)
    return course

def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    course = store[COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        course[field] = value
    course["updated_at"] = datetime.utcnow()
    course["enrollment_count"] = _calculate_enrollment_count(store, course_id)
    return course

def delete_course(store: dict[str, Any], course_id: str) -> bool:
    course = store[COURSES_COLLECTION].get(course_id)
    if not course:
        return False
    
    # Check for active enrollments
    active_enrollments = [
        e for e in store[ENROLLMENTS_COLLECTION].values()
        if e["course_id"] == course_id and e["status"] in ["enrolled", "in_progress"]
    ]
    
    if active_enrollments:
        raise HTTPException(status_code=400, detail="Cannot delete course with active enrollments")
    
    # Soft delete by setting status to archived
    course["status"] = "archived"
    course["updated_at"] = datetime.utcnow()
    return True

def _calculate_enrollment_count(store: dict[str, Any], course_id: str) -> int:
    return len([
        e for e in store[ENROLLMENTS_COLLECTION].values()
        if e["course_id"] == course_id and e["status"] != "dropped"
    ])

# Enrollment operations
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    # Validate user exists
    if not store[USERS_COLLECTION].get(data.user_id):
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate course exists
    course = store[COURSES_COLLECTION].get(data.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check course is active
    if course["status"] != "active":
        raise HTTPException(status_code=400, detail="Cannot enroll in non-active course")
    
    # Check for duplicate enrollment
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["user_id"] == data.user_id and enrollment["course_id"] == data.course_id:
            raise HTTPException(status_code=400, detail="User already enrolled in this course")
    
    enrollment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    enrollment = {
        "id": enrollment_id,
        "user_id": data.user_id,
        "course_id": data.course_id,
        "status": "enrolled",
        "progress": 0,
        "enrolled_at": now,
        "completed_at": None,
    }
    store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
    return _enrich_enrollment(store, enrollment)

def get_enrollments(store: dict[str, Any], user_id: str = None, status: str = None,
                   sort_by: str = "enrolled_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    enrollments = list(store[ENROLLMENTS_COLLECTION].values())

    # User filter
    if user_id:
        enrollments = [e for e in enrollments if e.get("user_id") == user_id]

    # Status filter
    if status:
        enrollments = [e for e in enrollments if e.get("status") == status]

    # Sort
    reverse = (order == "desc")
    enrollments.sort(key=lambda e: e.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(enrollments)
    start = (page - 1) * page_size
    paginated = enrollments[start : start + page_size]

    # Enrich with course and user data
    enriched = [_enrich_enrollment(store, e) for e in paginated]

    return {
        "enrollments": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if enrollment:
        return _enrich_enrollment(store, enrollment)
    return None

def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        enrollment[field] = value
    
    # Auto-complete when status becomes completed or progress reaches 100
    if enrollment["status"] == "completed" or enrollment["progress"] == 100:
        enrollment["status"] = "completed"
        enrollment["progress"] = 100
        if not enrollment["completed_at"]:
            enrollment["completed_at"] = datetime.utcnow()
    
    return _enrich_enrollment(store, enrollment)

def _enrich_enrollment(store: dict[str, Any], enrollment: dict) -> dict:
    enriched = enrollment.copy()
    user = store[USERS_COLLECTION].get(enrollment["user_id"])
    course = store[COURSES_COLLECTION].get(enrollment["course_id"])
    
    if course:
        course = course.copy()
        course["enrollment_count"] = _calculate_enrollment_count(store, course["id"])
    
    enriched["user"] = user
    enriched["course"] = course
    return enriched

# Wishlist operations
def add_to_wishlist(store: dict[str, Any], data: WishlistItemCreate) -> dict:
    # Validate user exists
    if not store[USERS_COLLECTION].get(data.user_id):
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate course exists
    if not store[COURSES_COLLECTION].get(data.course_id):
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check for duplicate
    for item in store[WISHLIST_COLLECTION].values():
        if item["user_id"] == data.user_id and item["course_id"] == data.course_id:
            raise HTTPException(status_code=400, detail="Course already in wishlist")
    
    # Check if already enrolled
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["user_id"] == data.user_id and enrollment["course_id"] == data.course_id:
            raise HTTPException(status_code=400, detail="Cannot add enrolled course to wishlist")
    
    item_id = str(uuid.uuid4())
    now = datetime.utcnow()
    item = {
        "id": item_id,
        "user_id": data.user_id,
        "course_id": data.course_id,
        "added_at": now,
    }
    store[WISHLIST_COLLECTION][item_id] = item
    return _enrich_wishlist_item(store, item)

def get_wishlist(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    items = [item for item in store[WISHLIST_COLLECTION].values() if item["user_id"] == user_id]

    # Sort by added_at desc
    items.sort(key=lambda i: i.get("added_at") or "", reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Enrich with course data
    enriched = [_enrich_wishlist_item(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total
    }

def remove_from_wishlist(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store[WISHLIST_COLLECTION]:
        return False
    del store[WISHLIST_COLLECTION][item_id]
    return True

def _enrich_wishlist_item(store: dict[str, Any], item: dict) -> dict:
    enriched = item.copy()
    course = store[COURSES_COLLECTION].get(item["course_id"])
    if course:
        course = course.copy()
        course["enrollment_count"] = _calculate_enrollment_count(store, course["id"])
    enriched["course"] = course
    return enriched

# Message operations
def get_messages(store: dict[str, Any], user_id: str, type: str = None, read: bool = None,
                page: int = 1, page_size: int = 20) -> dict:
    messages = [msg for msg in store[MESSAGES_COLLECTION].values() if msg["user_id"] == user_id]

    # Type filter
    if type:
        messages = [m for m in messages if m.get("type") == type]

    # Read filter
    if read is not None:
        messages = [m for m in messages if m.get("read") == read]

    # Sort by created_at desc
    messages.sort(key=lambda m: m.get("created_at") or "", reverse=True)

    # Calculate unread count
    unread_count = len([m for m in store[MESSAGES_COLLECTION].values() 
                       if m["user_id"] == user_id and not m.get("read", False)])

    # Paginate
    total = len(messages)
    start = (page - 1) * page_size
    paginated = messages[start : start + page_size]

    return {
        "messages": paginated,
        "total": total,
        "unread_count": unread_count
    }

def mark_message_read(store: dict[str, Any], message_id: str) -> Optional[dict]:
    message = store[MESSAGES_COLLECTION].get(message_id)
    if not message:
        return None
    
    if not message.get("read", False):
        message["read"] = True
        message["read_at"] = datetime.utcnow()
    
    return message

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        users_data = [
            {
                "name": "Alice Johnson",
                "email": "alice@example.com",
                "learning_goals": "Master Python and machine learning",
                "preferences": {"notifications": True, "theme": "dark"},
                "status": "active"
            },
            {
                "name": "Bob Smith",
                "email": "bob@example.com", 
                "learning_goals": "Learn web development",
                "preferences": {"notifications": False, "theme": "light"},
                "status": "active"
            },
            {
                "name": "Carol Davis",
                "email": "carol@example.com",
                "learning_goals": "Improve business skills",
                "preferences": {"notifications": True, "theme": "light"},
                "status": "active"
            },
        ]
        
        for user_data in users_data:
            user_id = str(uuid.uuid4())
            now = datetime.utcnow()
            user = {
                "id": user_id,
                **user_data,
                "created_at": now,
                "updated_at": now,
            }
            store[USERS_COLLECTION][user_id] = user
    
    # Seed courses
    if not store[COURSES_COLLECTION]:
        courses_data = [
            {
                "title": "Python Fundamentals",
                "description": "Learn the basics of Python programming language",
                "category": "technology",
                "level": "beginner",
                "price": 99.99,
                "duration_hours": 40,
                "prerequisites": "None",
                "status": "active",
                "enrollment_count": 0
            },
            {
                "title": "Web Development Bootcamp",
                "description": "Complete full-stack web development course",
                "category": "technology",
                "level": "intermediate",
                "price": 199.99,
                "duration_hours": 80,
                "prerequisites": "Basic HTML/CSS knowledge",
                "status": "active",
                "enrollment_count": 0
            },
            {
                "title": "Digital Marketing Strategy",
                "description": "Master digital marketing techniques and strategies",
                "category": "marketing",
                "level": "intermediate",
                "price": 149.99,
                "duration_hours": 30,
                "prerequisites": "Basic marketing knowledge",
                "status": "active",
                "enrollment_count": 0
            },
            {
                "title": "Data Analysis with Excel",
                "description": "Learn advanced data analysis techniques in Excel",
                "category": "data",
                "level": "beginner",
                "price": 79.99,
                "duration_hours": 25,
                "prerequisites": "None",
                "status": "active",
                "enrollment_count": 0
            },
        ]
        
        for course_data in courses_data:
            course_id = str(uuid.uuid4())
            now = datetime.utcnow()
            course = {
                "id": course_id,
                **course_data,
                "created_at": now,
                "updated_at": now,
            }
            store[COURSES_COLLECTION][course_id] = course
    
    # Seed enrollments
    if not store[ENROLLMENTS_COLLECTION]:
        users = list(store[USERS_COLLECTION].values())
        courses = list(store[COURSES_COLLECTION].values())
        
        if users and courses:
            enrollment_data = [
                {
                    "user_id": users[0]["id"],
                    "course_id": courses[0]["id"], 
                    "status": "in_progress",
                    "progress": 75
                },
                {
                    "user_id": users[1]["id"],
                    "course_id": courses[1]["id"],
                    "status": "enrolled", 
                    "progress": 0
                },
                {
                    "user_id": users[0]["id"],
                    "course_id": courses[2]["id"],
                    "status": "completed",
                    "progress": 100
                },
            ]
            
            for enrollment in enrollment_data:
                enrollment_id = str(uuid.uuid4())
                now = datetime.utcnow()
                completed_at = now - timedelta(days=7) if enrollment["status"] == "completed" else None
                
                record = {
                    "id": enrollment_id,
                    **enrollment,
                    "enrolled_at": now - timedelta(days=30),
                    "completed_at": completed_at,
                }
                store[ENROLLMENTS_COLLECTION][enrollment_id] = record
    
    # Seed wishlist
    if not store[WISHLIST_COLLECTION]:
        users = list(store[USERS_COLLECTION].values())
        courses = list(store[COURSES_COLLECTION].values())
        
        if users and courses:
            wishlist_data = [
                {
                    "user_id": users[1]["id"],
                    "course_id": courses[3]["id"],
                },
                {
                    "user_id": users[2]["id"], 
                    "course_id": courses[0]["id"],
                },
            ]
            
            for item_data in wishlist_data:
                item_id = str(uuid.uuid4())
                now = datetime.utcnow()
                item = {
                    "id": item_id,
                    **item_data,
                    "added_at": now - timedelta(days=5),
                }
                store[WISHLIST_COLLECTION][item_id] = item
    
    # Seed messages
    if not store[MESSAGES_COLLECTION]:
        users = list(store[USERS_COLLECTION].values())
        
        if users:
            messages_data = [
                {
                    "user_id": users[0]["id"],
                    "type": "course_update",
                    "title": "New lesson available",
                    "content": "A new lesson has been added to your Python Fundamentals course",
                    "read": False,
                    "read_at": None
                },
                {
                    "user_id": users[0]["id"],
                    "type": "notification", 
                    "title": "Course completion certificate",
                    "content": "Congratulations! Your certificate for Digital Marketing Strategy is ready",
                    "read": True,
                    "read_at": datetime.utcnow() - timedelta(days=2)
                },
                {
                    "user_id": users[1]["id"],
                    "type": "system",
                    "title": "Welcome to the platform",
                    "content": "Welcome to our learning platform! Start exploring courses today",
                    "read": False,
                    "read_at": None
                },
            ]
            
            for message_data in messages_data:
                message_id = str(uuid.uuid4())
                now = datetime.utcnow()
                message = {
                    "id": message_id,
                    **message_data,
                    "created_at": now - timedelta(days=3),
                }
                store[MESSAGES_COLLECTION][message_id] = message