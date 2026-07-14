from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    UserCreate, UserUpdate, UserResponse,
    CourseCreate, CourseUpdate, CourseResponse,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse,
    WishlistItemCreate, WishlistItemResponse,
    MessageResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Users endpoints
@router.get("/users")
def get_users(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_users(store, search, status, sort_by, order, page, page_size)
    return {
        "users": result["users"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# Courses endpoints
@router.get("/courses")
def get_courses(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    level: Optional[str] = Query(None),
    status: str = Query("active"),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_courses(store, search, category, level, status, sort_by, order, page, page_size)
    return {
        "courses": result["courses"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_course(store, body)

@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(course_id: str, body: CourseUpdate, store: dict[str, Any] = Depends(get_store)):
    course = core.update_course(store, course_id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_course(store, course_id)
    if not success:
        raise HTTPException(status_code=404, detail="Course not found")

# Enrollments endpoints
@router.get("/enrollments")
def get_enrollments(
    user_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("enrolled_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_enrollments(store, user_id, status, sort_by, order, page, page_size)
    return {
        "enrollments": result["enrollments"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_enrollment(store, body)

@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    enrollment = core.get_enrollment(store, enrollment_id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdate, store: dict[str, Any] = Depends(get_store)):
    enrollment = core.update_enrollment(store, enrollment_id, body)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

# Wishlist endpoints
@router.get("/wishlist")
def get_wishlist(
    user_id: str = Query(...),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_wishlist(store, user_id, page, page_size)
    return {
        "items": result["items"],
        "total": result["total"]
    }

@router.post("/wishlist", response_model=WishlistItemResponse, status_code=201)
def add_to_wishlist(body: WishlistItemCreate, store: dict[str, Any] = Depends(get_store)):
    return core.add_to_wishlist(store, body)

@router.delete("/wishlist/{item_id}", status_code=204)
def remove_from_wishlist(item_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_from_wishlist(store, item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Wishlist item not found")

# Messages endpoints
@router.get("/messages")
def get_messages(
    user_id: str = Query(...),
    type: Optional[str] = Query(None),
    read: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_messages(store, user_id, type, read, page, page_size)
    return {
        "messages": result["messages"],
        "total": result["total"],
        "unread_count": result["unread_count"]
    }

@router.put("/messages/{message_id}/read", response_model=MessageResponse)
def mark_message_read(message_id: str, store: dict[str, Any] = Depends(get_store)):
    message = core.mark_message_read(store, message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    return message