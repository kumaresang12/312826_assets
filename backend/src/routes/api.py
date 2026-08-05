"""API routes for the Student Attendance application."""

from datetime import date, timedelta
from typing import Optional
import csv
import io

from fastapi import APIRouter, HTTPException, Header, Query, Response

from src.schemas import (
    User, UserRole, UserCreate, UserUpdate, UserLogin, LoginResponse, AuthUser,
    ClassModel, ClassCreate, ClassUpdate,
    Student, StudentCreate, StudentUpdate, StudentWithClass,
    Attendance, AttendanceCreate, AttendanceBulkCreate, AttendanceUpdate, AttendanceWithStudent,
    TeacherDashboard, AdminDashboard, TrendData,
    Setting, SettingUpdate,
    ReportSummary, Pagination, ApiResponse, ErrorResponse, ApiError, AttendanceStatus
)
from src.services import core

router = APIRouter()


# ===== HELPER FUNCTIONS =====

def get_current_user(authorization: str | None) -> tuple[dict, str]:
    """Extract and validate user from authorization header."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
    token_data = core.get_token_data(token)
    
    if not token_data:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    user_data = core._store["users"].get(token_data["user_id"])
    if not user_data:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user_data, token_data["current_role"]


def require_admin(current_role: str):
    """Require admin role for an operation."""
    if current_role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")


def get_teacher_class_ids(user_id: str) -> list[str]:
    """Get class IDs assigned to a teacher."""
    return core.get_class_ids_for_teacher(user_id)


# ===== HEALTH CHECK =====

@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "student-attendance-api"}


# ===== AUTHENTICATION ROUTES =====

@router.post("/api/auth/login", response_model=LoginResponse)
async def login(credentials: UserLogin):
    """Authenticate user and return JWT token."""
    user_data = core.get_user_by_email(credentials.email)
    
    if not user_data or user_data.get("password_hash") != credentials.password:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not user_data.get("is_active", True):
        raise HTTPException(status_code=401, detail="Account is deactivated")
    
    # Determine initial role
    role = user_data["role"]
    current_role = "admin" if role == "admin" else "teacher"
    
    # Create token
    token = core.create_token(user_data["id"], current_role)
    
    user = User(**{k: v for k, v in user_data.items() if k != "password_hash"})
    
    return LoginResponse(
        success=True,
        token=token,
        user=user,
        message="Login successful"
    )


@router.post("/api/auth/logout")
async def logout(authorization: str | None = Header(None)):
    """Logout user and invalidate token."""
    if authorization:
        token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
        core.delete_token(token)
    return {"success": True, "message": "Logged out successfully"}


@router.get("/api/auth/me")
async def get_current_user_info(authorization: str | None = Header(None)):
    """Get current authenticated user."""
    user_data, current_role = get_current_user(authorization)
    
    return {
        "success": True,
        "data": {
            "id": user_data["id"],
            "email": user_data["email"],
            "name": user_data["name"],
            "role": user_data["role"],
            "avatar_url": user_data.get("avatar_url"),
            "current_role": current_role,
        }
    }


@router.post("/api/auth/switch-role")
async def switch_role(
    new_role: str = Query(..., description="Role to switch to: 'teacher' or 'admin'"),
    authorization: str | None = Header(None)
):
    """Switch between teacher and admin roles (for users with 'both' role)."""
    user_data, current_role = get_current_user(authorization)
    
    if user_data["role"] != "both":
        raise HTTPException(status_code=403, detail="Role switching not allowed for single-role users")
    
    if new_role not in ["teacher", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid role. Must be 'teacher' or 'admin'")
    
    token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
    core.update_token_role(token, new_role)
    
    return {
        "success": True,
        "data": {"current_role": new_role},
        "message": f"Switched to {new_role} role"
    }


# ===== DASHBOARD ROUTES =====

@router.get("/api/dashboard/teacher")
async def get_teacher_dashboard(authorization: str | None = Header(None)):
    """Get teacher-specific dashboard metrics."""
    user_data, current_role = get_current_user(authorization)
    
    # Get teacher's classes
    class_ids = get_teacher_class_ids(user_data["id"])
    
    # Get students count
    students = []
    for cid in class_ids:
        students.extend(core.get_students_by_class(cid))
    total_students = len(students)
    
    # Get today's attendance stats
    today_stats = core.get_today_attendance_stats(class_ids)
    
    # Recent activity (last 5 attendance records)
    recent_attendance, _ = core.get_all_attendance(class_ids=class_ids, page=1, page_size=5)
    recent_activity = []
    for att in recent_attendance:
        student = core.get_student_by_id(att.student_id)
        if student:
            recent_activity.append({
                "id": att.id,
                "student_name": f"{student.first_name} {student.last_name}",
                "status": att.status,
                "date": att.date.isoformat(),
                "class_id": att.class_id,
            })
    
    return {
        "success": True,
        "data": TeacherDashboard(
            total_students=total_students,
            classes_count=len(class_ids),
            today_present=today_stats["present"],
            today_absent=today_stats["absent"],
            today_late=today_stats["late"],
            today_excused=today_stats["excused"],
            attendance_rate=today_stats["rate"],
            recent_activity=recent_activity,
        )
    }


@router.get("/api/dashboard/admin")
async def get_admin_dashboard(authorization: str | None = Header(None)):
    """Get admin dashboard with school-wide metrics."""
    user_data, current_role = get_current_user(authorization)
    
    # Count totals
    all_students, total_students = core.get_all_students(is_active=True, page=1, page_size=1)
    total_students = len([s for s in core._store["students"].values() if s.get("is_active", True)])
    total_teachers = len([u for u in core._store["users"].values() if u["role"] in ["teacher", "both"]])
    total_classes = len([c for c in core._store["classes"].values() if c.get("is_active", True)])
    
    # Today's stats
    today_stats = core.get_today_attendance_stats()
    
    # Class attendance comparison
    class_attendance = []
    for cls_data in core._store["classes"].values():
        if not cls_data.get("is_active", True):
            continue
        stats = core.get_today_attendance_stats([cls_data["id"]])
        class_attendance.append({
            "class_id": cls_data["id"],
            "class_name": cls_data["name"],
            "present": stats["present"],
            "absent": stats["absent"],
            "late": stats["late"],
            "excused": stats["excused"],
            "rate": stats["rate"],
        })
    
    return {
        "success": True,
        "data": AdminDashboard(
            total_students=total_students,
            total_teachers=total_teachers,
            total_classes=total_classes,
            today_present=today_stats["present"],
            today_absent=today_stats["absent"],
            today_late=today_stats["late"],
            today_excused=today_stats["excused"],
            attendance_rate=today_stats["rate"],
            class_attendance=class_attendance,
        )
    }


@router.get("/api/dashboard/trends")
async def get_attendance_trends(
    days: int = Query(7, description="Number of days for trend data"),
    class_ids: Optional[str] = Query(None, description="Comma-separated class IDs"),
    authorization: str | None = Header(None)
):
    """Get attendance trend data for charts."""
    get_current_user(authorization)
    
    class_id_list = class_ids.split(",") if class_ids else None
    today = date.today()
    trends = []
    
    for i in range(days - 1, -1, -1):
        day = today - timedelta(days=i)
        if day.weekday() >= 5:  # Skip weekends
            continue
        
        stats = core.get_attendance_stats(
            class_ids=class_id_list,
            start_date=day,
            end_date=day
        )
        
        trends.append(TrendData(
            date=day.isoformat(),
            present=stats["present"],
            absent=stats["absent"],
            late=stats["late"],
            excused=stats["excused"],
            rate=stats["rate"],
        ))
    
    return {"success": True, "data": trends}


# ===== ATTENDANCE ROUTES =====

@router.get("/api/attendance")
async def list_attendance(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    class_ids: Optional[str] = None,
    student_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    authorization: str | None = Header(None)
):
    """List attendance records with filters."""
    user_data, current_role = get_current_user(authorization)
    
    class_id_list = class_ids.split(",") if class_ids else None
    
    # Teachers can only see their classes
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if class_id_list:
            class_id_list = [c for c in class_id_list if c in teacher_classes]
        else:
            class_id_list = teacher_classes
    
    status_enum = AttendanceStatus(status) if status else None
    
    records, total = core.get_all_attendance(
        start_date=start_date,
        end_date=end_date,
        class_ids=class_id_list,
        student_id=student_id,
        status=status_enum,
        page=page,
        page_size=page_size
    )
    
    # Enrich with student names
    enriched = []
    for att in records:
        student = core.get_student_by_id(att.student_id)
        enriched.append({
            **att.model_dump(),
            "student_name": f"{student.first_name} {student.last_name}" if student else "Unknown",
            "student_photo": student.photo_url if student else None,
        })
    
    return {
        "success": True,
        "data": enriched,
        "pagination": Pagination(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=(total + page_size - 1) // page_size
        )
    }


@router.get("/api/attendance/{class_id}/{date_str}")
async def get_class_attendance(
    class_id: str,
    date_str: str,
    authorization: str | None = Header(None)
):
    """Get attendance for a specific class and date."""
    user_data, current_role = get_current_user(authorization)
    
    # Parse date
    try:
        att_date = date.fromisoformat(date_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    # Check access
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if class_id not in teacher_classes:
            raise HTTPException(status_code=403, detail="Access denied to this class")
    
    # Get class info
    class_info = core.get_class_by_id(class_id)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Get students in class
    students = core.get_students_by_class(class_id)
    
    # Get existing attendance records
    existing_records = core.get_attendance_for_class_date(class_id, att_date)
    attendance_map = {r.student_id: r for r in existing_records}
    
    # Build response
    roster = []
    for student in students:
        att = attendance_map.get(student.id)
        roster.append({
            "student_id": student.id,
            "student_code": student.student_id,
            "name": f"{student.first_name} {student.last_name}",
            "photo_url": student.photo_url,
            "status": att.status if att else None,
            "notes": att.notes if att else None,
            "attendance_id": att.id if att else None,
        })
    
    return {
        "success": True,
        "data": {
            "class_id": class_id,
            "class_name": class_info.name,
            "date": att_date.isoformat(),
            "roster": roster,
        }
    }


@router.post("/api/attendance")
async def save_attendance(
    data: AttendanceBulkCreate,
    authorization: str | None = Header(None)
):
    """Save attendance records for a class."""
    user_data, current_role = get_current_user(authorization)
    
    # Validate date is not in future
    if data.date > date.today():
        raise HTTPException(status_code=400, detail="Cannot mark attendance for future dates")
    
    # Check access
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if data.class_id not in teacher_classes:
            raise HTTPException(status_code=403, detail="Access denied to this class")
    
    # Save each record
    saved = []
    for record in data.records:
        att = core.create_attendance(
            student_id=record.student_id,
            class_id=data.class_id,
            date_val=data.date,
            status=record.status,
            marked_by=user_data["id"],
            notes=record.notes
        )
        saved.append(att)
    
    return {
        "success": True,
        "message": f"Saved attendance for {len(saved)} students",
        "data": {"count": len(saved)}
    }


@router.put("/api/attendance/{attendance_id}")
async def update_attendance_record(
    attendance_id: str,
    data: AttendanceUpdate,
    authorization: str | None = Header(None)
):
    """Update a single attendance record."""
    user_data, current_role = get_current_user(authorization)
    
    existing = core.get_attendance_by_id(attendance_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    # Check access
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if existing.class_id not in teacher_classes:
            raise HTTPException(status_code=403, detail="Access denied to this record")
    
    updates = {}
    if data.status is not None:
        updates["status"] = data.status
    if data.notes is not None:
        updates["notes"] = data.notes
    updates["marked_by"] = user_data["id"]
    
    updated = core.update_attendance(attendance_id, **updates)
    
    return {"success": True, "data": updated, "message": "Attendance updated"}


@router.get("/api/attendance/student/{student_id}")
async def get_student_attendance_history(
    student_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    authorization: str | None = Header(None)
):
    """Get attendance history for a specific student."""
    user_data, current_role = get_current_user(authorization)
    
    student = core.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check access for teachers
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if student.class_id not in teacher_classes:
            raise HTTPException(status_code=403, detail="Access denied to this student")
    
    records = core.get_attendance_for_student(student_id, start_date, end_date)
    
    # Calculate stats
    total = len(records)
    present = sum(1 for r in records if r.status == "present")
    absent = sum(1 for r in records if r.status == "absent")
    late = sum(1 for r in records if r.status == "late")
    excused = sum(1 for r in records if r.status == "excused")
    
    return {
        "success": True,
        "data": {
            "student": {
                "id": student.id,
                "student_id": student.student_id,
                "name": f"{student.first_name} {student.last_name}",
                "class_id": student.class_id,
            },
            "records": [r.model_dump() for r in records],
            "stats": {
                "total": total,
                "present": present,
                "absent": absent,
                "late": late,
                "excused": excused,
                "rate": round((present + late) / total * 100, 1) if total > 0 else 0
            }
        }
    }


# ===== STUDENT ROUTES =====

@router.get("/api/students")
async def list_students(
    search: Optional[str] = None,
    class_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    authorization: str | None = Header(None)
):
    """List students with search and filters."""
    user_data, current_role = get_current_user(authorization)
    
    # Teachers can only see their class students
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if class_id:
            if class_id not in teacher_classes:
                raise HTTPException(status_code=403, detail="Access denied to this class")
        else:
            # Get all students from teacher's classes
            all_students = []
            for cid in teacher_classes:
                students = core.get_students_by_class(cid)
                for s in students:
                    # Apply search filter
                    if search:
                        search_lower = search.lower()
                        if search_lower not in s.first_name.lower() and \
                           search_lower not in s.last_name.lower() and \
                           search_lower not in s.student_id.lower():
                            continue
                    all_students.append(s)
            
            # Sort and paginate
            all_students.sort(key=lambda s: (s.last_name, s.first_name))
            total = len(all_students)
            start = (page - 1) * page_size
            end = start + page_size
            paginated = all_students[start:end]
            
            # Enrich with class name
            enriched = []
            for s in paginated:
                cls = core.get_class_by_id(s.class_id)
                enriched.append({
                    **s.model_dump(),
                    "class_name": cls.name if cls else None
                })
            
            return {
                "success": True,
                "data": enriched,
                "pagination": Pagination(
                    page=page,
                    page_size=page_size,
                    total=total,
                    total_pages=(total + page_size - 1) // page_size
                )
            }
    
    students, total = core.get_all_students(
        search=search,
        class_id=class_id,
        is_active=is_active if is_active is not None else True,
        page=page,
        page_size=page_size
    )
    
    # Enrich with class name
    enriched = []
    for s in students:
        cls = core.get_class_by_id(s.class_id)
        enriched.append({
            **s.model_dump(),
            "class_name": cls.name if cls else None
        })
    
    return {
        "success": True,
        "data": enriched,
        "pagination": Pagination(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=(total + page_size - 1) // page_size
        )
    }


@router.get("/api/students/{student_id}")
async def get_student(
    student_id: str,
    authorization: str | None = Header(None)
):
    """Get student details."""
    user_data, current_role = get_current_user(authorization)
    
    student = core.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check access
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if student.class_id not in teacher_classes:
            raise HTTPException(status_code=403, detail="Access denied to this student")
    
    cls = core.get_class_by_id(student.class_id)
    
    return {
        "success": True,
        "data": {
            **student.model_dump(),
            "class_name": cls.name if cls else None
        }
    }


@router.post("/api/students")
async def create_student(
    data: StudentCreate,
    authorization: str | None = Header(None)
):
    """Create a new student (Admin only)."""
    user_data, current_role = get_current_user(authorization)
    require_admin(current_role)
    
    # Check if student_id already exists
    existing = core.get_student_by_student_id(data.student_id)
    if existing:
        raise HTTPException(status_code=400, detail="Student ID already exists")
    
    # Verify class exists
    cls = core.get_class_by_id(data.class_id)
    if not cls:
        raise HTTPException(status_code=400, detail="Class not found")
    
    student = core.create_student(**data.model_dump())
    
    return {
        "success": True,
        "data": {**student.model_dump(), "class_name": cls.name},
        "message": "Student created successfully"
    }


@router.put("/api/students/{student_id}")
async def update_student(
    student_id: str,
    data: StudentUpdate,
    authorization: str | None = Header(None)
):
    """Update student details (Admin only)."""
    user_data, current_role = get_current_user(authorization)
    require_admin(current_role)
    
    existing = core.get_student_by_id(student_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Student not found")
    
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    
    if "class_id" in updates:
        cls = core.get_class_by_id(updates["class_id"])
        if not cls:
            raise HTTPException(status_code=400, detail="Class not found")
    
    updated = core.update_student(student_id, **updates)
    
    cls = core.get_class_by_id(updated.class_id)
    
    return {
        "success": True,
        "data": {**updated.model_dump(), "class_name": cls.name if cls else None},
        "message": "Student updated successfully"
    }


@router.delete("/api/students/{student_id}")
async def deactivate_student(
    student_id: str,
    authorization: str | None = Header(None)
):
    """Deactivate a student (Admin only)."""
    user_data, current_role = get_current_user(authorization)
    require_admin(current_role)
    
    existing = core.get_student_by_id(student_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Student not found")
    
    core.delete_student(student_id)
    
    return {"success": True, "message": "Student deactivated successfully"}


# ===== CLASS ROUTES =====

@router.get("/api/classes")
async def list_classes(authorization: str | None = Header(None)):
    """List all classes."""
    user_data, current_role = get_current_user(authorization)
    
    if current_role == "teacher":
        teacher_class_ids = get_teacher_class_ids(user_data["id"])
        classes = [core.get_class_by_id(cid) for cid in teacher_class_ids]
        classes = [c for c in classes if c]
    else:
        classes = core.get_all_classes()
    
    return {"success": True, "data": [c.model_dump() for c in classes]}


@router.get("/api/classes/{class_id}")
async def get_class(
    class_id: str,
    authorization: str | None = Header(None)
):
    """Get class details."""
    user_data, current_role = get_current_user(authorization)
    
    cls = core.get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check access for teachers
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if class_id not in teacher_classes:
            raise HTTPException(status_code=403, detail="Access denied to this class")
    
    return {"success": True, "data": cls.model_dump()}


@router.get("/api/classes/{class_id}/students")
async def get_class_students(
    class_id: str,
    authorization: str | None = Header(None)
):
    """Get students in a class."""
    user_data, current_role = get_current_user(authorization)
    
    cls = core.get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check access for teachers
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if class_id not in teacher_classes:
            raise HTTPException(status_code=403, detail="Access denied to this class")
    
    students = core.get_students_by_class(class_id)
    
    return {
        "success": True,
        "data": {
            "class": cls.model_dump(),
            "students": [s.model_dump() for s in students],
            "count": len(students)
        }
    }


@router.post("/api/classes")
async def create_class(
    data: ClassCreate,
    authorization: str | None = Header(None)
):
    """Create a new class (Admin only)."""
    user_data, current_role = get_current_user(authorization)
    require_admin(current_role)
    
    cls = core.create_class(
        name=data.name,
        grade=data.grade,
        section=data.section,
        academic_year=data.academic_year
    )
    
    return {"success": True, "data": cls.model_dump(), "message": "Class created successfully"}


@router.put("/api/classes/{class_id}")
async def update_class(
    class_id: str,
    data: ClassUpdate,
    authorization: str | None = Header(None)
):
    """Update class details (Admin only)."""
    user_data, current_role = get_current_user(authorization)
    require_admin(current_role)
    
    existing = core.get_class_by_id(class_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Class not found")
    
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    updated = core.update_class(class_id, **updates)
    
    return {"success": True, "data": updated.model_dump(), "message": "Class updated successfully"}


# ===== REPORTS ROUTES =====

@router.get("/api/reports/attendance")
async def get_attendance_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    class_ids: Optional[str] = None,
    student_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    authorization: str | None = Header(None)
):
    """Get attendance report data."""
    user_data, current_role = get_current_user(authorization)
    
    class_id_list = class_ids.split(",") if class_ids else None
    
    # Teachers can only see their classes
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if class_id_list:
            class_id_list = [c for c in class_id_list if c in teacher_classes]
        else:
            class_id_list = teacher_classes
    
    status_enum = AttendanceStatus(status) if status else None
    
    records, total = core.get_all_attendance(
        start_date=start_date,
        end_date=end_date,
        class_ids=class_id_list,
        student_id=student_id,
        status=status_enum,
        page=page,
        page_size=page_size
    )
    
    # Enrich with student and class names
    enriched = []
    for att in records:
        student = core.get_student_by_id(att.student_id)
        cls = core.get_class_by_id(att.class_id)
        enriched.append({
            **att.model_dump(),
            "student_name": f"{student.first_name} {student.last_name}" if student else "Unknown",
            "student_code": student.student_id if student else "Unknown",
            "class_name": cls.name if cls else "Unknown",
        })
    
    return {
        "success": True,
        "data": enriched,
        "pagination": Pagination(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=(total + page_size - 1) // page_size
        )
    }


@router.get("/api/reports/summary")
async def get_report_summary(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    class_ids: Optional[str] = None,
    authorization: str | None = Header(None)
):
    """Get summary statistics for reports."""
    user_data, current_role = get_current_user(authorization)
    
    class_id_list = class_ids.split(",") if class_ids else None
    
    # Teachers can only see their classes
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if class_id_list:
            class_id_list = [c for c in class_id_list if c in teacher_classes]
        else:
            class_id_list = teacher_classes
    
    # Get overall stats
    stats = core.get_attendance_stats(
        class_ids=class_id_list,
        start_date=start_date,
        end_date=end_date
    )
    
    # Get by class
    by_class = []
    classes_to_check = class_id_list or [c["id"] for c in core._store["classes"].values()]
    for cid in classes_to_check:
        cls = core.get_class_by_id(cid)
        if not cls:
            continue
        class_stats = core.get_attendance_stats(
            class_ids=[cid],
            start_date=start_date,
            end_date=end_date
        )
        by_class.append({
            "class_id": cid,
            "class_name": cls.name,
            **class_stats
        })
    
    # Get by date (last 7 days if no range specified)
    by_date = []
    if start_date and end_date:
        current = start_date
        while current <= end_date:
            if current.weekday() < 5:  # Skip weekends
                day_stats = core.get_attendance_stats(
                    class_ids=class_id_list,
                    start_date=current,
                    end_date=current
                )
                by_date.append({
                    "date": current.isoformat(),
                    **day_stats
                })
            current += timedelta(days=1)
    else:
        today = date.today()
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            if day.weekday() < 5:
                day_stats = core.get_attendance_stats(
                    class_ids=class_id_list,
                    start_date=day,
                    end_date=day
                )
                by_date.append({
                    "date": day.isoformat(),
                    **day_stats
                })
    
    return {
        "success": True,
        "data": ReportSummary(
            total_records=stats["total"],
            present_count=stats["present"],
            absent_count=stats["absent"],
            late_count=stats["late"],
            excused_count=stats["excused"],
            attendance_rate=stats["rate"],
            by_class=by_class,
            by_date=by_date
        )
    }


@router.get("/api/reports/export")
async def export_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    class_ids: Optional[str] = None,
    student_id: Optional[str] = None,
    status: Optional[str] = None,
    authorization: str | None = Header(None)
):
    """Export attendance report to CSV."""
    user_data, current_role = get_current_user(authorization)
    
    class_id_list = class_ids.split(",") if class_ids else None
    
    # Teachers can only see their classes
    if current_role == "teacher":
        teacher_classes = get_teacher_class_ids(user_data["id"])
        if class_id_list:
            class_id_list = [c for c in class_id_list if c in teacher_classes]
        else:
            class_id_list = teacher_classes
    
    status_enum = AttendanceStatus(status) if status else None
    
    # Get all records (no pagination for export)
    records, _ = core.get_all_attendance(
        start_date=start_date,
        end_date=end_date,
        class_ids=class_id_list,
        student_id=student_id,
        status=status_enum,
        page=1,
        page_size=10000
    )
    
    # Build CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Student ID", "Student Name", "Class", "Status", "Notes"])
    
    for att in records:
        student = core.get_student_by_id(att.student_id)
        cls = core.get_class_by_id(att.class_id)
        writer.writerow([
            att.date.isoformat(),
            student.student_id if student else "Unknown",
            f"{student.first_name} {student.last_name}" if student else "Unknown",
            cls.name if cls else "Unknown",
            att.status,
            att.notes or ""
        ])
    
    content = output.getvalue()
    
    # Build filename
    filename_parts = ["attendance_report"]
    if start_date:
        filename_parts.append(start_date.isoformat())
    if end_date:
        filename_parts.append(end_date.isoformat())
    filename = "_".join(filename_parts) + ".csv"
    
    return Response(
        content=content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


# ===== SETTINGS ROUTES =====

@router.get("/api/settings")
async def get_settings(authorization: str | None = Header(None)):
    """Get system settings."""
    user_data, current_role = get_current_user(authorization)
    
    settings = core.get_all_settings()
    
    return {"success": True, "data": [s.model_dump() for s in settings]}


@router.put("/api/settings/{key}")
async def update_setting(
    key: str,
    data: SettingUpdate,
    authorization: str | None = Header(None)
):
    """Update a system setting (Admin only)."""
    user_data, current_role = get_current_user(authorization)
    require_admin(current_role)
    
    setting = core.update_setting(
        key=key,
        value=data.value,
        updated_by=user_data["id"],
        description=data.description
    )
    
    return {"success": True, "data": setting.model_dump(), "message": "Setting updated"}


# ===== USER MANAGEMENT ROUTES =====

@router.get("/api/users")
async def list_users(authorization: str | None = Header(None)):
    """List all users (Admin only)."""
    user_data, current_role = get_current_user(authorization)
    require_admin(current_role)
    
    users = core.get_all_users()
    
    return {"success": True, "data": [u.model_dump() for u in users]}


@router.post("/api/users")
async def create_user(
    data: UserCreate,
    authorization: str | None = Header(None)
):
    """Create a new user (Admin only)."""
    user_data, current_role = get_current_user(authorization)
    require_admin(current_role)
    
    # Check if email exists
    existing = core.get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    user = core.create_user(
        email=data.email,
        name=data.name,
        password_hash=data.password,  # In production, hash this
        role=data.role,
        avatar_url=data.avatar_url
    )
    
    return {"success": True, "data": user.model_dump(), "message": "User created successfully"}


@router.put("/api/users/{user_id}")
async def update_user(
    user_id: str,
    data: UserUpdate,
    authorization: str | None = Header(None)
):
    """Update user details (Admin only, or self for profile)."""
    auth_user_data, current_role = get_current_user(authorization)
    
    # Allow users to update their own profile
    if user_id != auth_user_data["id"]:
        require_admin(current_role)
    
    existing = core.get_user_by_id(user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    
    updates = {}
    if data.email is not None:
        updates["email"] = data.email
    if data.name is not None:
        updates["name"] = data.name
    if data.password is not None:
        updates["password_hash"] = data.password  # In production, hash this
    if data.role is not None and current_role == "admin":
        updates["role"] = data.role.value if isinstance(data.role, UserRole) else data.role
    if data.avatar_url is not None:
        updates["avatar_url"] = data.avatar_url
    if data.is_active is not None and current_role == "admin":
        updates["is_active"] = data.is_active
    
    updated = core.update_user(user_id, **updates)
    
    return {"success": True, "data": updated.model_dump(), "message": "User updated successfully"}
