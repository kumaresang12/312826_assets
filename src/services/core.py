import uuid
import hashlib
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from fastapi.responses import Response

from src.schemas import *
from src.database import get_store

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check for unique email
    for user in store["users"].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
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
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = user
    return user

def get_users(store: dict[str, Any], role: str = None, search: str = None, 
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if role:
        items = [u for u in items if u.get("role") == role]
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if (
            search_lower in u.get("first_name", "").lower() or
            search_lower in u.get("last_name", "").lower() or
            search_lower in u.get("email", "").lower()
        )]
    
    items.sort(key=lambda u: u.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    # Check email uniqueness if email is being updated
    if data.email and data.email != user["email"]:
        for other_user in store["users"].values():
            if other_user["id"] != user_id and other_user["email"] == data.email:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    user = store["users"].get(user_id)
    if not user:
        return False
    
    # Check if user has classes assigned
    for class_data in store["classes"].values():
        if class_data.get("teacher_id") == user_id:
            raise HTTPException(status_code=422, detail="Cannot delete user with assigned classes")
    
    user["status"] = "inactive"
    user["updated_at"] = datetime.utcnow()
    return True

# Class functions
def create_class(store: dict[str, Any], data: CreateClassRequest) -> dict:
    # Verify teacher exists and has teacher role
    teacher = store["users"].get(data.teacher_id)
    if not teacher or teacher.get("role") != "teacher":
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    class_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    class_data = {
        "id": class_id,
        "name": data.name,
        "grade": data.grade,
        "teacher_id": data.teacher_id,
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][class_id] = class_data
    
    # Add computed fields
    class_data["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}"
    class_data["student_count"] = _get_student_count(store, class_id)
    
    return class_data

def get_classes(store: dict[str, Any], teacher_id: str = None, grade: str = None,
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["classes"].values())
    
    if teacher_id:
        items = [c for c in items if c.get("teacher_id") == teacher_id]
    
    if grade:
        items = [c for c in items if c.get("grade") == grade]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if (
            search_lower in c.get("name", "").lower() or
            search_lower in c.get("grade", "").lower()
        )]
    
    items.sort(key=lambda c: c.get("created_at") or "", reverse=True)
    
    # Add computed fields
    for item in items:
        teacher = store["users"].get(item["teacher_id"])
        item["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}" if teacher else ""
        item["student_count"] = _get_student_count(store, item["id"])
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_data = store["classes"].get(class_id)
    if not class_data:
        return None
    
    # Add computed fields
    teacher = store["users"].get(class_data["teacher_id"])
    class_data["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}" if teacher else ""
    class_data["student_count"] = _get_student_count(store, class_id)
    
    return class_data

def update_class(store: dict[str, Any], class_id: str, data: UpdateClassRequest) -> Optional[dict]:
    class_data = store["classes"].get(class_id)
    if not class_data:
        return None
    
    # Verify teacher if teacher_id is being updated
    if data.teacher_id:
        teacher = store["users"].get(data.teacher_id)
        if not teacher or teacher.get("role") != "teacher":
            raise HTTPException(status_code=404, detail="Teacher not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        class_data[field] = value
    class_data["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    teacher = store["users"].get(class_data["teacher_id"])
    class_data["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}" if teacher else ""
    class_data["student_count"] = _get_student_count(store, class_id)
    
    return class_data

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store["classes"]:
        return False
    
    # Set students' class_id to null
    for student in store["students"].values():
        if student.get("class_id") == class_id:
            student["class_id"] = None
            student["updated_at"] = datetime.utcnow()
    
    # Delete attendance records for this class
    attendance_to_delete = []
    for att_id, attendance in store["attendance"].items():
        if attendance.get("class_id") == class_id:
            attendance_to_delete.append(att_id)
    
    for att_id in attendance_to_delete:
        del store["attendance"][att_id]
    
    del store["classes"][class_id]
    return True

# Student functions
def create_student(store: dict[str, Any], data: CreateStudentRequest) -> dict:
    # Check for unique student_number and email
    for student in store["students"].values():
        if student["student_number"] == data.student_number:
            raise HTTPException(status_code=422, detail="Student number already exists")
        if student["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Verify class exists
    class_data = store["classes"].get(data.class_id)
    if not class_data:
        raise HTTPException(status_code=404, detail="Class not found")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student = {
        "id": student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "student_number": data.student_number,
        "email": data.email,
        "class_id": data.class_id,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][student_id] = student
    
    # Add computed fields
    student["class_name"] = class_data["name"]
    student["grade"] = class_data["grade"]
    student["attendance_rate"] = _get_attendance_rate(store, student_id)
    
    return student

def get_students(store: dict[str, Any], class_id: str = None, search: str = None,
                 grade: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if class_id:
        items = [s for s in items if s.get("class_id") == class_id]
    
    if status:
        items = [s for s in items if s.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [s for s in items if (
            search_lower in s.get("first_name", "").lower() or
            search_lower in s.get("last_name", "").lower() or
            search_lower in s.get("email", "").lower() or
            search_lower in s.get("student_number", "").lower()
        )]
    
    if grade:
        items = [s for s in items if _get_student_grade(store, s) == grade]
    
    items.sort(key=lambda s: s.get("created_at") or "", reverse=True)
    
    # Add computed fields
    for item in items:
        class_data = store["classes"].get(item["class_id"]) if item.get("class_id") else None
        item["class_name"] = class_data["name"] if class_data else ""
        item["grade"] = class_data["grade"] if class_data else ""
        item["attendance_rate"] = _get_attendance_rate(store, item["id"])
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    
    # Add computed fields
    class_data = store["classes"].get(student["class_id"]) if student.get("class_id") else None
    student["class_name"] = class_data["name"] if class_data else ""
    student["grade"] = class_data["grade"] if class_data else ""
    student["attendance_rate"] = _get_attendance_rate(store, student_id)
    
    return student

def update_student(store: dict[str, Any], student_id: str, data: UpdateStudentRequest) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    
    # Check email uniqueness if email is being updated
    if data.email and data.email != student["email"]:
        for other_student in store["students"].values():
            if other_student["id"] != student_id and other_student["email"] == data.email:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Verify class if class_id is being updated
    if data.class_id:
        class_data = store["classes"].get(data.class_id)
        if not class_data:
            raise HTTPException(status_code=404, detail="Class not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    class_data = store["classes"].get(student["class_id"]) if student.get("class_id") else None
    student["class_name"] = class_data["name"] if class_data else ""
    student["grade"] = class_data["grade"] if class_data else ""
    student["attendance_rate"] = _get_attendance_rate(store, student_id)
    
    return student

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Delete all attendance records for this student
    attendance_to_delete = []
    for att_id, attendance in store["attendance"].items():
        if attendance.get("student_id") == student_id:
            attendance_to_delete.append(att_id)
    
    for att_id in attendance_to_delete:
        del store["attendance"][att_id]
    
    del store["students"][student_id]
    return True

# Attendance functions
def mark_attendance(store: dict[str, Any], data: MarkAttendanceRequest) -> dict:
    # Verify class exists
    class_data = store["classes"].get(data.class_id)
    if not class_data:
        raise HTTPException(status_code=404, detail="Class not found")
    
    created_records = []
    
    for record in data.attendance_records:
        # Verify student exists
        student = store["students"].get(record.student_id)
        if not student:
            raise HTTPException(status_code=404, detail=f"Student {record.student_id} not found")
        
        # Check if attendance already exists for this student and date (upsert logic)
        existing_id = None
        for att_id, attendance in store["attendance"].items():
            if (attendance.get("student_id") == record.student_id and 
                attendance.get("date") == data.date):
                existing_id = att_id
                break
        
        if existing_id:
            # Update existing record
            attendance = store["attendance"][existing_id]
            attendance["status"] = record.status
            attendance["notes"] = record.notes
            attendance["updated_at"] = datetime.utcnow()
        else:
            # Create new record
            att_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            attendance = {
                "id": att_id,
                "student_id": record.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": record.status,
                "marked_by": "system",  # Would be from auth token in real implementation
                "notes": record.notes,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][att_id] = attendance
        
        # Add computed fields
        attendance["student_name"] = f"{student['first_name']} {student['last_name']}"
        attendance["class_name"] = class_data["name"]
        
        created_records.append(attendance)
    
    return {
        "items": created_records,
        "total": len(created_records),
        "page": 1,
        "page_size": len(created_records)
    }

def get_attendance_records(store: dict[str, Any], class_id: str = None, student_id: str = None,
                          date_from: date = None, date_to: date = None, status: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance"].values())
    
    if class_id:
        items = [a for a in items if a.get("class_id") == class_id]
    
    if student_id:
        items = [a for a in items if a.get("student_id") == student_id]
    
    if date_from:
        items = [a for a in items if a.get("date") >= date_from]
    
    if date_to:
        items = [a for a in items if a.get("date") <= date_to]
    
    if status:
        items = [a for a in items if a.get("status") == status]
    
    items.sort(key=lambda a: (a.get("date") or date.min, a.get("created_at") or datetime.min), reverse=True)
    
    # Add computed fields
    for item in items:
        student = store["students"].get(item["student_id"])
        class_data = store["classes"].get(item["class_id"])
        item["student_name"] = f"{student['first_name']} {student['last_name']}" if student else ""
        item["class_name"] = class_data["name"] if class_data else ""
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_attendance_summary(store: dict[str, Any], class_id: str = None, date_from: date = None,
                          date_to: date = None, format: str = "json"):
    # Filter attendance records
    items = list(store["attendance"].values())
    
    if class_id:
        items = [a for a in items if a.get("class_id") == class_id]
    
    if date_from:
        items = [a for a in items if a.get("date") >= date_from]
    
    if date_to:
        items = [a for a in items if a.get("date") <= date_to]
    
    # Calculate summary stats
    unique_students = set(a["student_id"] for a in items)
    unique_dates = set(a["date"] for a in items)
    
    total_students = len(unique_students)
    total_days = len(unique_dates)
    
    present_records = [a for a in items if a.get("status") in ["present", "late"]]
    overall_attendance_rate = (len(present_records) / len(items) * 100) if items else 0.0
    
    # Calculate per-student summaries
    student_summaries = []
    for student_id in unique_students:
        student = store["students"].get(student_id)
        if not student:
            continue
            
        student_records = [a for a in items if a["student_id"] == student_id]
        present_days = len([a for a in student_records if a["status"] == "present"])
        absent_days = len([a for a in student_records if a["status"] == "absent"])
        late_days = len([a for a in student_records if a["status"] == "late"])
        
        attendance_rate = ((present_days + late_days) / len(student_records) * 100) if student_records else 0.0
        
        student_summaries.append({
            "student_id": student_id,
            "student_name": f"{student['first_name']} {student['last_name']}",
            "present_days": present_days,
            "absent_days": absent_days,
            "late_days": late_days,
            "attendance_rate": round(attendance_rate, 2)
        })
    
    summary_data = {
        "summary_stats": {
            "total_students": total_students,
            "total_days": total_days,
            "overall_attendance_rate": round(overall_attendance_rate, 2)
        },
        "student_summaries": student_summaries
    }
    
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Write headers
        writer.writerow(["Student ID", "Student Name", "Present Days", "Absent Days", "Late Days", "Attendance Rate"])
        
        # Write data
        for summary in student_summaries:
            writer.writerow([
                summary["student_id"],
                summary["student_name"],
                summary["present_days"],
                summary["absent_days"],
                summary["late_days"],
                summary["attendance_rate"]
            ])
        
        csv_content = output.getvalue()
        output.close()
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=attendance_summary.csv"}
        )
    
    return summary_data

# Auth functions
def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    # Find user by email
    user = None
    for u in store["users"].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    if user["password_hash"] != password_hash:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if user["status"] != "active":
        raise HTTPException(status_code=401, detail="Account is inactive")
    
    # Generate simple token (in real app would use JWT)
    token = hashlib.sha256(f"{user['id']}{user['email']}{datetime.utcnow()}".encode()).hexdigest()
    
    return {
        "user": user,
        "token": token
    }

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str = None, date_range: str = None) -> dict:
    # Calculate date range
    today = date.today()
    if date_range == "today":
        start_date = today
        end_date = today
    elif date_range == "week":
        start_date = today - timedelta(days=7)
        end_date = today
    elif date_range == "month":
        start_date = today - timedelta(days=30)
        end_date = today
    else:
        start_date = today - timedelta(days=7)
        end_date = today
    
    # Filter classes by user if provided
    classes = list(store["classes"].values())
    if user_id:
        user = store["users"].get(user_id)
        if user and user.get("role") == "teacher":
            classes = [c for c in classes if c.get("teacher_id") == user_id]
    
    # Get students in filtered classes
    class_ids = [c["id"] for c in classes]
    students = [s for s in store["students"].values() if s.get("class_id") in class_ids]
    
    # Get recent attendance
    attendance_records = [
        a for a in store["attendance"].values()
        if a.get("date") >= start_date and a.get("date") <= end_date
        and a.get("class_id") in class_ids
    ]
    
    # Calculate attendance rate
    present_records = [a for a in attendance_records if a.get("status") in ["present", "late"]]
    attendance_rate = (len(present_records) / len(attendance_records) * 100) if attendance_records else 0.0
    
    # Add computed fields to recent attendance
    recent_attendance = sorted(attendance_records, key=lambda a: a.get("date") or date.min, reverse=True)[:10]
    for item in recent_attendance:
        student = store["students"].get(item["student_id"])
        class_data = store["classes"].get(item["class_id"])
        item["student_name"] = f"{student['first_name']} {student['last_name']}" if student else ""
        item["class_name"] = class_data["name"] if class_data else ""
    
    return {
        "total_students": len(students),
        "total_classes": len(classes),
        "attendance_rate": round(attendance_rate, 2),
        "recent_attendance": recent_attendance
    }

# Helper functions
def _get_student_count(store: dict[str, Any], class_id: str) -> int:
    return len([s for s in store["students"].values() if s.get("class_id") == class_id and s.get("status") == "active"])

def _get_attendance_rate(store: dict[str, Any], student_id: str) -> float:
    attendance_records = [a for a in store["attendance"].values() if a.get("student_id") == student_id]
    if not attendance_records:
        return 0.0
    
    present_records = [a for a in attendance_records if a.get("status") in ["present", "late"]]
    return round(len(present_records) / len(attendance_records) * 100, 2)

def _get_student_grade(store: dict[str, Any], student: dict) -> str:
    class_data = store["classes"].get(student["class_id"]) if student.get("class_id") else None
    return class_data["grade"] if class_data else ""

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store["users"]:
        admin_data = UserCreate(
            email="admin@school.edu",
            password="admin123",
            first_name="John",
            last_name="Administrator",
            role="admin",
            status="active"
        )
        create_user(store, admin_data)
        
        teacher1_data = UserCreate(
            email="sarah.johnson@school.edu", 
            password="teacher123",
            first_name="Sarah",
            last_name="Johnson",
            role="teacher",
            status="active"
        )
        teacher1 = create_user(store, teacher1_data)
        
        teacher2_data = UserCreate(
            email="mike.davis@school.edu",
            password="teacher123", 
            first_name="Mike",
            last_name="Davis",
            role="teacher",
            status="active"
        )
        teacher2 = create_user(store, teacher2_data)
        
        # Seed classes
        class1_data = CreateClassRequest(
            name="Mathematics 101",
            grade="Grade 9",
            teacher_id=teacher1["id"]
        )
        class1 = create_class(store, class1_data)
        
        class2_data = CreateClassRequest(
            name="English Literature",
            grade="Grade 10", 
            teacher_id=teacher2["id"]
        )
        class2 = create_class(store, class2_data)
        
        class3_data = CreateClassRequest(
            name="Physics Advanced",
            grade="Grade 11",
            teacher_id=teacher1["id"]
        )
        class3 = create_class(store, class3_data)
        
        # Seed students
        student1_data = CreateStudentRequest(
            first_name="Alice",
            last_name="Williams",
            student_number="STU001",
            email="alice.williams@student.edu",
            class_id=class1["id"],
            status="active"
        )
        student1 = create_student(store, student1_data)
        
        student2_data = CreateStudentRequest(
            first_name="Bob",
            last_name="Smith", 
            student_number="STU002",
            email="bob.smith@student.edu",
            class_id=class1["id"],
            status="active"
        )
        student2 = create_student(store, student2_data)
        
        student3_data = CreateStudentRequest(
            first_name="Carol",
            last_name="Brown",
            student_number="STU003", 
            email="carol.brown@student.edu",
            class_id=class2["id"],
            status="active"
        )
        student3 = create_student(store, student3_data)
        
        student4_data = CreateStudentRequest(
            first_name="David",
            last_name="Wilson",
            student_number="STU004",
            email="david.wilson@student.edu", 
            class_id=class2["id"],
            status="active"
        )
        student4 = create_student(store, student4_data)
        
        student5_data = CreateStudentRequest(
            first_name="Emma",
            last_name="Taylor",
            student_number="STU005",
            email="emma.taylor@student.edu",
            class_id=class3["id"], 
            status="active"
        )
        student5 = create_student(store, student5_data)
        
        # Seed attendance records
        today = date.today()
        
        # Last week attendance
        for i in range(5):
            attendance_date = today - timedelta(days=i+1)
            
            attendance_data = MarkAttendanceRequest(
                class_id=class1["id"],
                date=attendance_date,
                attendance_records=[
                    AttendanceRecord(student_id=student1["id"], status="present", notes=None),
                    AttendanceRecord(student_id=student2["id"], status="present" if i < 3 else "absent", notes=None)
                ]
            )
            mark_attendance(store, attendance_data)
            
            attendance_data = MarkAttendanceRequest(
                class_id=class2["id"],
                date=attendance_date, 
                attendance_records=[
                    AttendanceRecord(student_id=student3["id"], status="present", notes=None),
                    AttendanceRecord(student_id=student4["id"], status="late" if i == 2 else "present", notes="Traffic" if i == 2 else None)
                ]
            )
            mark_attendance(store, attendance_data)
            
            attendance_data = MarkAttendanceRequest(
                class_id=class3["id"],
                date=attendance_date,
                attendance_records=[
                    AttendanceRecord(student_id=student5["id"], status="present", notes=None)
                ]
            )
            mark_attendance(store, attendance_data)