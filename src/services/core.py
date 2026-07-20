import uuid
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    UserCreate, UserUpdate, CourseCreate, CourseUpdate,
    ModuleCreate, ModuleUpdate, LessonCreate, LessonUpdate
)
from src.database import get_store

# Collection keys
_USERS = "users"
_COURSES = "courses"
_MODULES = "modules"
_LESSONS = "lessons"

# User CRUD
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    for user in store[_USERS].values():
        if user["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[_USERS].get(user_id)

def get_users(store: dict[str, Any], search: str = None, role: str = None,
              sort_by: str = "name", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_USERS].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("email", "")).lower()]

    # Role filter
    if role:
        items = [i for i in items if i.get("role") == role]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "users": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[_USERS].get(user_id)
    if not record:
        return None
    
    # Check email uniqueness if email is being updated
    if data.email and data.email.lower() != record["email"].lower():
        for user in store[_USERS].values():
            if user["id"] != user_id and user["email"].lower() == data.email.lower():
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[_USERS]:
        return False
    
    # Check if user is instructor of any course
    for course in store[_COURSES].values():
        if course.get("instructor_id") == user_id:
            raise HTTPException(status_code=422, detail="Cannot delete user: instructor of existing courses")
    
    del store[_USERS][user_id]
    return True

# Course CRUD
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    # Validate instructor exists and is an instructor
    instructor = store[_USERS].get(data.instructor_id)
    if not instructor:
        raise HTTPException(status_code=404, detail="Instructor not found")
    if instructor.get("role") != "instructor":
        raise HTTPException(status_code=422, detail="User is not an instructor")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_COURSES][record_id] = record
    
    # Add computed fields
    record["instructor_name"] = instructor["name"]
    record["module_count"] = 0
    record["lesson_count"] = 0
    
    return record

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store[_COURSES].get(course_id)
    if not course:
        return None
    
    # Add computed fields
    instructor = store[_USERS].get(course["instructor_id"])
    course["instructor_name"] = instructor["name"] if instructor else "Unknown"
    
    # Count modules
    course["module_count"] = len([m for m in store[_MODULES].values() 
                                 if m.get("course_id") == course_id])
    
    # Count lessons through modules
    module_ids = [m["id"] for m in store[_MODULES].values() 
                  if m.get("course_id") == course_id]
    course["lesson_count"] = len([l for l in store[_LESSONS].values() 
                                 if l.get("module_id") in module_ids])
    
    return course

def get_courses(store: dict[str, Any], search: str = None, status: str = None,
                instructor_id: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COURSES].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("title", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Instructor filter
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]

    # Add computed fields to each course
    for course in items:
        instructor = store[_USERS].get(course["instructor_id"])
        course["instructor_name"] = instructor["name"] if instructor else "Unknown"
        
        # Count modules
        course["module_count"] = len([m for m in store[_MODULES].values() 
                                     if m.get("course_id") == course["id"]])
        
        # Count lessons through modules
        module_ids = [m["id"] for m in store[_MODULES].values() 
                      if m.get("course_id") == course["id"]]
        course["lesson_count"] = len([l for l in store[_LESSONS].values() 
                                     if l.get("module_id") in module_ids])

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "courses": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store[_COURSES].get(course_id)
    if not record:
        return None
    
    # Validate instructor if being changed
    if data.instructor_id:
        instructor = store[_USERS].get(data.instructor_id)
        if not instructor:
            raise HTTPException(status_code=404, detail="Instructor not found")
        if instructor.get("role") != "instructor":
            raise HTTPException(status_code=422, detail="User is not an instructor")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    instructor = store[_USERS].get(record["instructor_id"])
    record["instructor_name"] = instructor["name"] if instructor else "Unknown"
    
    # Count modules
    record["module_count"] = len([m for m in store[_MODULES].values() 
                                 if m.get("course_id") == course_id])
    
    # Count lessons through modules
    module_ids = [m["id"] for m in store[_MODULES].values() 
                  if m.get("course_id") == course_id]
    record["lesson_count"] = len([l for l in store[_LESSONS].values() 
                                 if l.get("module_id") in module_ids])
    
    return record

def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store[_COURSES]:
        return False
    
    # Delete all modules and lessons in this course
    module_ids = [m["id"] for m in store[_MODULES].values() 
                  if m.get("course_id") == course_id]
    
    # Delete lessons in modules
    for lesson_id in list(store[_LESSONS].keys()):
        if store[_LESSONS][lesson_id].get("module_id") in module_ids:
            del store[_LESSONS][lesson_id]
    
    # Delete modules
    for module_id in module_ids:
        if module_id in store[_MODULES]:
            del store[_MODULES][module_id]
    
    # Delete course
    del store[_COURSES][course_id]
    return True

# Module CRUD
def create_module(store: dict[str, Any], data: ModuleCreate) -> dict:
    # Validate course exists
    course = store[_COURSES].get(data.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Auto-assign order_index if not provided
    order_index = data.order_index
    if order_index == 0:  # Default value, calculate next
        existing_modules = [m for m in store[_MODULES].values() 
                           if m.get("course_id") == data.course_id]
        if existing_modules:
            max_order = max(m.get("order_index", 0) for m in existing_modules)
            order_index = max_order + 1
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    
    # Add computed fields
    record["course_title"] = course["title"]
    record["lesson_count"] = 0
    
    return record

def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    module = store[_MODULES].get(module_id)
    if not module:
        return None
    
    # Add computed fields
    course = store[_COURSES].get(module["course_id"])
    module["course_title"] = course["title"] if course else "Unknown"
    
    # Count lessons
    module["lesson_count"] = len([l for l in store[_LESSONS].values() 
                                 if l.get("module_id") == module_id])
    
    return module

def get_modules(store: dict[str, Any], course_id: str = None, search: str = None,
                sort_by: str = "order_index", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MODULES].values())

    # Course filter
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("title", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]

    # Add computed fields to each module
    for module in items:
        course = store[_COURSES].get(module["course_id"])
        module["course_title"] = course["title"] if course else "Unknown"
        
        # Count lessons
        module["lesson_count"] = len([l for l in store[_LESSONS].values() 
                                     if l.get("module_id") == module["id"]])

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "modules": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    # Validate course if being changed
    if data.course_id:
        course = store[_COURSES].get(data.course_id)
        if not course:
            raise HTTPException(status_code=404, detail="Course not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    course = store[_COURSES].get(record["course_id"])
    record["course_title"] = course["title"] if course else "Unknown"
    
    # Count lessons
    record["lesson_count"] = len([l for l in store[_LESSONS].values() 
                                 if l.get("module_id") == module_id])
    
    return record

def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES]:
        return False
    
    # Delete all lessons in this module
    for lesson_id in list(store[_LESSONS].keys()):
        if store[_LESSONS][lesson_id].get("module_id") == module_id:
            del store[_LESSONS][lesson_id]
    
    # Delete module
    del store[_MODULES][module_id]
    return True

# Lesson CRUD
def create_lesson(store: dict[str, Any], data: LessonCreate) -> dict:
    # Validate module exists
    module = store[_MODULES].get(data.module_id)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    
    # Auto-assign order_index if not provided
    order_index = data.order_index
    if order_index == 0:  # Default value, calculate next
        existing_lessons = [l for l in store[_LESSONS].values() 
                           if l.get("module_id") == data.module_id]
        if existing_lessons:
            max_order = max(l.get("order_index", 0) for l in existing_lessons)
            order_index = max_order + 1
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store[_LESSONS][record_id] = record
    
    # Add computed fields
    record["module_title"] = module["title"]
    course = store[_COURSES].get(module["course_id"])
    record["course_title"] = course["title"] if course else "Unknown"
    
    return record

def get_lesson(store: dict[str, Any], lesson_id: str) -> Optional[dict]:
    lesson = store[_LESSONS].get(lesson_id)
    if not lesson:
        return None
    
    # Add computed fields
    module = store[_MODULES].get(lesson["module_id"])
    lesson["module_title"] = module["title"] if module else "Unknown"
    
    if module:
        course = store[_COURSES].get(module["course_id"])
        lesson["course_title"] = course["title"] if course else "Unknown"
    else:
        lesson["course_title"] = "Unknown"
    
    return lesson

def get_lessons(store: dict[str, Any], module_id: str = None, course_id: str = None,
                search: str = None, sort_by: str = "order_index", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LESSONS].values())

    # Module filter
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Course filter (through module)
    if course_id:
        module_ids = [m["id"] for m in store[_MODULES].values() 
                      if m.get("course_id") == course_id]
        items = [i for i in items if i.get("module_id") in module_ids]

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("title", "")).lower() or
                search_lower in str(i.get("content", "")).lower()]

    # Add computed fields to each lesson
    for lesson in items:
        module = store[_MODULES].get(lesson["module_id"])
        lesson["module_title"] = module["title"] if module else "Unknown"
        
        if module:
            course = store[_COURSES].get(module["course_id"])
            lesson["course_title"] = course["title"] if course else "Unknown"
        else:
            lesson["course_title"] = "Unknown"

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "lessons": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_lesson(store: dict[str, Any], lesson_id: str, data: LessonUpdate) -> Optional[dict]:
    record = store[_LESSONS].get(lesson_id)
    if not record:
        return None
    
    # Validate module if being changed
    if data.module_id:
        module = store[_MODULES].get(data.module_id)
        if not module:
            raise HTTPException(status_code=404, detail="Module not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    module = store[_MODULES].get(record["module_id"])
    record["module_title"] = module["title"] if module else "Unknown"
    
    if module:
        course = store[_COURSES].get(module["course_id"])
        record["course_title"] = course["title"] if course else "Unknown"
    else:
        record["course_title"] = "Unknown"
    
    return record

def delete_lesson(store: dict[str, Any], lesson_id: str) -> bool:
    if lesson_id not in store[_LESSONS]:
        return False
    
    del store[_LESSONS][lesson_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_USERS]:
        return  # Already seeded

    # Create sample users
    admin_user = create_user(store, UserCreate(
        name="Admin User", 
        email="admin@example.com", 
        role="admin"
    ))
    
    instructor1 = create_user(store, UserCreate(
        name="Dr. Sarah Johnson", 
        email="sarah.johnson@example.com", 
        role="instructor"
    ))
    
    instructor2 = create_user(store, UserCreate(
        name="Prof. Michael Chen", 
        email="michael.chen@example.com", 
        role="instructor"
    ))
    
    student1 = create_user(store, UserCreate(
        name="Alice Smith", 
        email="alice.smith@example.com", 
        role="student"
    ))
    
    student2 = create_user(store, UserCreate(
        name="Bob Wilson", 
        email="bob.wilson@example.com", 
        role="student"
    ))

    # Create sample courses
    course1 = create_course(store, CourseCreate(
        title="Introduction to Python Programming",
        description="Learn Python from scratch with hands-on examples and projects.",
        instructor_id=instructor1["id"],
        status="published",
        duration_hours=40,
        price=199.99
    ))
    
    course2 = create_course(store, CourseCreate(
        title="Advanced Web Development",
        description="Build modern web applications with React and Node.js.",
        instructor_id=instructor2["id"],
        status="published",
        duration_hours=60,
        price=299.99
    ))
    
    course3 = create_course(store, CourseCreate(
        title="Data Science Fundamentals",
        description="Introduction to data analysis and machine learning.",
        instructor_id=instructor1["id"],
        status="draft",
        duration_hours=50,
        price=249.99
    ))

    # Create sample modules
    module1 = create_module(store, ModuleCreate(
        title="Python Basics",
        description="Variables, data types, and basic operations",
        course_id=course1["id"],
        order_index=1
    ))
    
    module2 = create_module(store, ModuleCreate(
        title="Control Flow",
        description="Conditionals and loops in Python",
        course_id=course1["id"],
        order_index=2
    ))
    
    module3 = create_module(store, ModuleCreate(
        title="Functions and Modules",
        description="Creating reusable code with functions",
        course_id=course1["id"],
        order_index=3
    ))
    
    module4 = create_module(store, ModuleCreate(
        title="React Fundamentals",
        description="Components, props, and state management",
        course_id=course2["id"],
        order_index=1
    ))

    # Create sample lessons
    create_lesson(store, LessonCreate(
        title="Introduction to Python",
        content="Welcome to Python programming! In this lesson, we'll cover what Python is and why it's popular.",
        module_id=module1["id"],
        order_index=1,
        duration_minutes=15
    ))
    
    create_lesson(store, LessonCreate(
        title="Variables and Data Types",
        content="Learn about Python's built-in data types: strings, numbers, booleans, and more.",
        module_id=module1["id"],
        order_index=2,
        duration_minutes=25
    ))
    
    create_lesson(store, LessonCreate(
        title="Working with Numbers",
        content="Mathematical operations and numeric functions in Python.",
        module_id=module1["id"],
        order_index=3,
        duration_minutes=20
    ))
    
    create_lesson(store, LessonCreate(
        title="If Statements",
        content="Making decisions in your code with conditional statements.",
        module_id=module2["id"],
        order_index=1,
        duration_minutes=30
    ))
    
    create_lesson(store, LessonCreate(
        title="For Loops",
        content="Iterating over sequences with for loops.",
        module_id=module2["id"],
        order_index=2,
        duration_minutes=35
    ))
    
    create_lesson(store, LessonCreate(
        title="Creating Components",
        content="Building your first React component with JSX.",
        module_id=module4["id"],
        order_index=1,
        duration_minutes=40
    ))