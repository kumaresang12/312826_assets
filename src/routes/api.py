from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional

from src.database import get_store
from src.schemas import (
    UserCreate, UserUpdate, UserResponse,
    CourseCreate, CourseUpdate, CourseResponse,
    ModuleCreate, ModuleUpdate, ModuleResponse,
    LessonCreate, LessonUpdate, LessonResponse
)
from src.services import core

router = APIRouter()

# Users endpoints
@router.get("/users")
def get_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    sort_by: str = Query("name"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_users(
        store, search=search, role=role, sort_by=sort_by, 
        order=order, page=page, page_size=page_size
    )
    return result

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")

# Courses endpoints
@router.get("/courses")
def get_courses(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    instructor_id: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_courses(
        store, search=search, status=status, instructor_id=instructor_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return result

@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_course(store, body)

@router.get("/courses/{id}", response_model=CourseResponse)
def get_course(id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.put("/courses/{id}", response_model=CourseResponse)
def update_course(id: str, body: CourseUpdate, store: dict[str, Any] = Depends(get_store)):
    course = core.update_course(store, id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.delete("/courses/{id}", status_code=204)
def delete_course(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_course(store, id):
        raise HTTPException(status_code=404, detail="Course not found")

# Modules endpoints
@router.get("/modules")
def get_modules(
    course_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("order_index"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_modules(
        store, course_id=course_id, search=search, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )
    return result

@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(body: ModuleCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_module(store, body)

@router.get("/modules/{id}", response_model=ModuleResponse)
def get_module(id: str, store: dict[str, Any] = Depends(get_store)):
    module = core.get_module(store, id)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

@router.put("/modules/{id}", response_model=ModuleResponse)
def update_module(id: str, body: ModuleUpdate, store: dict[str, Any] = Depends(get_store)):
    module = core.update_module(store, id, body)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

@router.delete("/modules/{id}", status_code=204)
def delete_module(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_module(store, id):
        raise HTTPException(status_code=404, detail="Module not found")

# Lessons endpoints
@router.get("/lessons")
def get_lessons(
    module_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("order_index"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_lessons(
        store, module_id=module_id, course_id=course_id, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return result

@router.post("/lessons", response_model=LessonResponse, status_code=201)
def create_lesson(body: LessonCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_lesson(store, body)

@router.get("/lessons/{id}", response_model=LessonResponse)
def get_lesson(id: str, store: dict[str, Any] = Depends(get_store)):
    lesson = core.get_lesson(store, id)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson

@router.put("/lessons/{id}", response_model=LessonResponse)
def update_lesson(id: str, body: LessonUpdate, store: dict[str, Any] = Depends(get_store)):
    lesson = core.update_lesson(store, id, body)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson

@router.delete("/lessons/{id}", status_code=204)
def delete_lesson(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_lesson(store, id):
        raise HTTPException(status_code=404, detail="Lesson not found")