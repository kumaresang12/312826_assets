import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CreateUserRequest, UpdateUserRequest,
    CreateClassRequest, UpdateClassRequest,
    CreateStudentRequest, UpdateStudentRequest,
    CreateAttendanceRequest, UpdateAttendanceRequest,
    BulkAttendanceRequest
)
from src.database import get_store

# Collection keys
USERS_COLLECTION = "users"
CLASSES_COLLECTION = "classes"
STUDENTS_COLLECTION = "students"
ATTENDANCE_COLLECTION = "attendance_records"

# User Functions
def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    record = {
        "id": record_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password_hash": password_hash,
        "role": data.role,
        "status": "ACTIVE",
        "phone": data.phone,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    
    # Remove password_hash from response
    response = record.copy()
    del response["password_hash"]
    return response

def get_users(store: dict[str, Any], role: str = None, status: str = None, 
              search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    for user in store[USERS_COLLECTION].values():
        user_copy = user.copy()
        if "password_hash" in user_copy:
            del user_copy["password_hash"]
        items.append(user_copy)
    
    # Filters
    if role:
        items = [i for i in items if i.get("role") == role]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower() or
                search_lower in str(i.get("email", "")).lower()]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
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

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if user:
        user_copy = user.copy()
        if "password_hash" in user_copy:
            del user_copy["password_hash"]
        return user_copy
    return None

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    # Check email uniqueness if updating email
    if data.email and data.email != record.get("email"):
        for uid, user in store[USERS_COLLECTION].items():
            if uid != user_id and user.get("email") == data.email:
                raise ValueError("Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Return without password_hash
    response = record.copy()
    del response["password_hash"]
    return response

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Soft delete by setting status to INACTIVE
    record = store[USERS_COLLECTION][user_id]
    record["status"] = "INACTIVE"
    record["updated_at"] = datetime.utcnow()
    return True

# Class Functions
def create_class(store: dict[str, Any], data: CreateClassRequest) -> dict:
    # Validate teacher exists and has TEACHER role
    teacher = store[USERS_COLLECTION].get(data.teacher_id)
    if not teacher or teacher.get("role") != "TEACHER":
        raise ValueError("Teacher not found or invalid role")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "grade": data.grade,
        "section": data.section,
        "teacher_id": data.teacher_id,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES_COLLECTION][record_id] = record
    
    # Add computed fields
    teacher_name = f"{teacher['first_name']} {teacher['last_name']}"
    student_count = len([s for s in store[STUDENTS_COLLECTION].values() 
                        if s.get("class_id") == record_id])
    
    response = record.copy()
    response["teacher_name"] = teacher_name
    response["student_count"] = student_count
    return response

def get_classes(store: dict[str, Any], teacher_id: str = None, grade: str = None,
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    for class_obj in store[CLASSES_COLLECTION].values():
        # Add computed fields
        teacher = store[USERS_COLLECTION].get(class_obj["teacher_id"])
        teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else "Unknown"
        student_count = len([s for s in store[STUDENTS_COLLECTION].values() 
                            if s.get("class_id") == class_obj["id"]])
        
        item = class_obj.copy()
        item["teacher_name"] = teacher_name
        item["student_count"] = student_count
        items.append(item)
    
    # Filters
    if teacher_id:
        items = [i for i in items if i.get("teacher_id") == teacher_id]
    if grade:
        items = [i for i in items if i.get("grade") == grade]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "classes": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if not class_obj:
        return None
    
    # Add computed fields
    teacher = store[USERS_COLLECTION].get(class_obj["teacher_id"])
    teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else "Unknown"
    student_count = len([s for s in store[STUDENTS_COLLECTION].values() 
                        if s.get("class_id") == class_id])
    
    response = class_obj.copy()
    response["teacher_name"] = teacher_name
    response["student_count"] = student_count
    return response

def update_class(store: dict[str, Any], class_id: str, data: UpdateClassRequest) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    
    # Validate teacher if updating teacher_id
    if data.teacher_id:
        teacher = store[USERS_COLLECTION].get(data.teacher_id)
        if not teacher or teacher.get("role") != "TEACHER":
            raise ValueError("Teacher not found or invalid role")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    teacher = store[USERS_COLLECTION].get(record["teacher_id"])
    teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else "Unknown"
    student_count = len([s for s in store[STUDENTS_COLLECTION].values() 
                        if s.get("class_id") == class_id])
    
    response = record.copy()
    response["teacher_name"] = teacher_name
    response["student_count"] = student_count
    return response

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store[CLASSES_COLLECTION]:
        return False
    
    # Delete the class
    del store[CLASSES_COLLECTION][class_id]
    
    # Update students to have no class
    for student in store[STUDENTS_COLLECTION].values():
        if student.get("class_id") == class_id:
            student["class_id"] = None
            student["updated_at"] = datetime.utcnow()
    
    # Delete attendance records
    to_delete = []
    for record_id, record in store[ATTENDANCE_COLLECTION].items():
        if record.get("class_id") == class_id:
            to_delete.append(record_id)
    
    for record_id in to_delete:
        del store[ATTENDANCE_COLLECTION][record_id]
    
    return True

# Student Functions  
def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[STUDENTS_COLLECTION])
    return f"STU-{count + 1:03d}"

def create_student(store: dict[str, Any], data: CreateStudentRequest) -> dict:
    # Validate class exists
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    if not class_obj:
        raise ValueError("Class not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "class_id": data.class_id,
        "date_of_birth": data.date_of_birth,
        "parent_email": data.parent_email,
        "parent_phone": data.parent_phone,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][record_id] = record
    
    # Add computed fields
    response = record.copy()
    response["class_name"] = class_obj["name"]
    response["grade"] = class_obj["grade"]
    return response

def get_students(store: dict[str, Any], class_id: str = None, grade: str = None,
                 search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    for student in store[STUDENTS_COLLECTION].values():
        # Add computed fields
        class_obj = store[CLASSES_COLLECTION].get(student["class_id"]) if student.get("class_id") else None
        class_name = class_obj["name"] if class_obj else "No Class"
        grade_value = class_obj["grade"] if class_obj else "Unknown"
        
        item = student.copy()
        item["class_name"] = class_name
        item["grade"] = grade_value
        items.append(item)
    
    # Filters
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    if grade:
        items = [i for i in items if i.get("grade") == grade]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower() or
                search_lower in str(i.get("student_number", "")).lower()]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "students": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Add computed fields
    class_obj = store[CLASSES_COLLECTION].get(student["class_id"]) if student.get("class_id") else None
    class_name = class_obj["name"] if class_obj else "No Class"
    grade = class_obj["grade"] if class_obj else "Unknown"
    
    response = student.copy()
    response["class_name"] = class_name
    response["grade"] = grade
    return response

def update_student(store: dict[str, Any], student_id: str, data: UpdateStudentRequest) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Validate class if updating class_id
    if data.class_id:
        class_obj = store[CLASSES_COLLECTION].get(data.class_id)
        if not class_obj:
            raise ValueError("Class not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    class_obj = store[CLASSES_COLLECTION].get(record["class_id"]) if record.get("class_id") else None
    class_name = class_obj["name"] if class_obj else "No Class"
    grade = class_obj["grade"] if class_obj else "Unknown"
    
    response = record.copy()
    response["class_name"] = class_name
    response["grade"] = grade
    return response

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS_COLLECTION]:
        return False
    
    # Delete student
    del store[STUDENTS_COLLECTION][student_id]
    
    # Delete attendance records
    to_delete = []
    for record_id, record in store[ATTENDANCE_COLLECTION].items():
        if record.get("student_id") == student_id:
            to_delete.append(record_id)
    
    for record_id in to_delete:
        del store[ATTENDANCE_COLLECTION][record_id]
    
    return True

# Attendance Functions
def create_attendance_record(store: dict[str, Any], data: CreateAttendanceRequest) -> dict:
    # Validate student exists
    student = store[STUDENTS_COLLECTION].get(data.student_id)
    if not student:
        raise ValueError("Student not found")
    
    # Validate marked_by exists and has appropriate role
    marker = store[USERS_COLLECTION].get(data.marked_by)
    if not marker or marker.get("role") not in ["ADMIN", "TEACHER"]:
        raise ValueError("Invalid user for marking attendance")
    
    # Check for existing attendance on same date
    for record in store[ATTENDANCE_COLLECTION].values():
        if (record.get("student_id") == data.student_id and 
            record.get("date") == data.date):
            raise ValueError("Attendance already exists for this student on this date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get class from student
    class_id = student.get("class_id")
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "class_id": class_id,
        "date": data.date,
        "status": data.status,
        "marked_by": data.marked_by,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_COLLECTION][record_id] = record
    
    # Add computed fields
    student_name = f"{student['first_name']} {student['last_name']}"
    class_obj = store[CLASSES_COLLECTION].get(class_id) if class_id else None
    class_name = class_obj["name"] if class_obj else "No Class"
    marked_by_name = f"{marker['first_name']} {marker['last_name']}"
    
    response = record.copy()
    response["student_name"] = student_name
    response["class_name"] = class_name
    response["marked_by_name"] = marked_by_name
    return response

def get_attendance_records(store: dict[str, Any], class_id: str = None, student_id: str = None,
                          date: date = None, date_from: date = None, date_to: date = None,
                          status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    for record in store[ATTENDANCE_COLLECTION].values():
        # Add computed fields
        student = store[STUDENTS_COLLECTION].get(record["student_id"])
        student_name = f"{student['first_name']} {student['last_name']}" if student else "Unknown"
        
        class_obj = store[CLASSES_COLLECTION].get(record["class_id"]) if record.get("class_id") else None
        class_name = class_obj["name"] if class_obj else "No Class"
        
        marker = store[USERS_COLLECTION].get(record["marked_by"])
        marked_by_name = f"{marker['first_name']} {marker['last_name']}" if marker else "Unknown"
        
        item = record.copy()
        item["student_name"] = student_name
        item["class_name"] = class_name
        item["marked_by_name"] = marked_by_name
        items.append(item)
    
    # Filters
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if date:
        items = [i for i in items if i.get("date") == date]
    if date_from:
        items = [i for i in items if i.get("date") >= date_from]
    if date_to:
        items = [i for i in items if i.get("date") <= date_to]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by date desc, then student name
    items.sort(key=lambda i: (i.get("date") or date.min, i.get("student_name", "")), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "records": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_attendance_record(store: dict[str, Any], record_id: str, data: UpdateAttendanceRequest) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    student = store[STUDENTS_COLLECTION].get(record["student_id"])
    student_name = f"{student['first_name']} {student['last_name']}" if student else "Unknown"
    
    class_obj = store[CLASSES_COLLECTION].get(record["class_id"]) if record.get("class_id") else None
    class_name = class_obj["name"] if class_obj else "No Class"
    
    marker = store[USERS_COLLECTION].get(record["marked_by"])
    marked_by_name = f"{marker['first_name']} {marker['last_name']}" if marker else "Unknown"
    
    response = record.copy()
    response["student_name"] = student_name
    response["class_name"] = class_name
    response["marked_by_name"] = marked_by_name
    return response

def delete_attendance_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[ATTENDANCE_COLLECTION]:
        return False
    del store[ATTENDANCE_COLLECTION][record_id]
    return True

def bulk_mark_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    # Validate class exists
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    if not class_obj:
        raise ValueError("Class not found")
    
    # Validate marked_by
    marker = store[USERS_COLLECTION].get(data.marked_by)
    if not marker or marker.get("role") not in ["ADMIN", "TEACHER"]:
        raise ValueError("Invalid user for marking attendance")
    
    created_count = 0
    updated_count = 0
    results = []
    
    for record_data in data.records:
        student_id = record_data["student_id"]
        
        # Validate student exists and belongs to class
        student = store[STUDENTS_COLLECTION].get(student_id)
        if not student or student.get("class_id") != data.class_id:
            continue  # Skip invalid students
        
        # Check for existing record
        existing_record = None
        for record in store[ATTENDANCE_COLLECTION].values():
            if (record.get("student_id") == student_id and 
                record.get("date") == data.date):
                existing_record = record
                break
        
        if existing_record:
            # Update existing
            existing_record["status"] = record_data["status"]
            existing_record["notes"] = record_data.get("notes")
            existing_record["updated_at"] = datetime.utcnow()
            
            # Add computed fields
            student_name = f"{student['first_name']} {student['last_name']}"
            class_name = class_obj["name"]
            marked_by_name = f"{marker['first_name']} {marker['last_name']}"
            
            result = existing_record.copy()
            result["student_name"] = student_name
            result["class_name"] = class_name
            result["marked_by_name"] = marked_by_name
            results.append(result)
            updated_count += 1
        else:
            # Create new
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            new_record = {
                "id": record_id,
                "student_id": student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": record_data["status"],
                "marked_by": data.marked_by,
                "notes": record_data.get("notes"),
                "created_at": now,
                "updated_at": now,
            }
            store[ATTENDANCE_COLLECTION][record_id] = new_record
            
            # Add computed fields
            student_name = f"{student['first_name']} {student['last_name']}"
            class_name = class_obj["name"]
            marked_by_name = f"{marker['first_name']} {marker['last_name']}"
            
            result = new_record.copy()
            result["student_name"] = student_name
            result["class_name"] = class_name
            result["marked_by_name"] = marked_by_name
            results.append(result)
            created_count += 1
    
    return {
        "created_count": created_count,
        "updated_count": updated_count,
        "records": results
    }

# Report Functions
def get_daily_report(store: dict[str, Any], report_date: date, class_id: str = None) -> dict:
    # Get attendance records for the date
    attendance_records = []
    for record in store[ATTENDANCE_COLLECTION].values():
        if record.get("date") == report_date:
            if not class_id or record.get("class_id") == class_id:
                attendance_records.append(record)
    
    # Get classes to report on
    classes_to_report = []
    if class_id:
        class_obj = store[CLASSES_COLLECTION].get(class_id)
        if class_obj:
            classes_to_report.append(class_obj)
    else:
        classes_to_report = list(store[CLASSES_COLLECTION].values())
    
    class_reports = []
    total_students = 0
    total_present = 0
    total_absent = 0
    
    for class_obj in classes_to_report:
        # Get students in this class
        students_in_class = [s for s in store[STUDENTS_COLLECTION].values() 
                            if s.get("class_id") == class_obj["id"]]
        
        # Get attendance for this class
        class_attendance = [r for r in attendance_records 
                           if r.get("class_id") == class_obj["id"]]
        
        present_count = len([r for r in class_attendance if r.get("status") == "PRESENT"])
        absent_count = len([r for r in class_attendance if r.get("status") == "ABSENT"])
        student_count = len(students_in_class)
        
        # Calculate attendance rate
        attendance_rate = (present_count / student_count * 100) if student_count > 0 else 0
        
        # Get teacher name
        teacher = store[USERS_COLLECTION].get(class_obj["teacher_id"])
        teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else "Unknown"
        
        class_reports.append({
            "class_id": class_obj["id"],
            "class_name": class_obj["name"],
            "teacher_name": teacher_name,
            "total_students": student_count,
            "present_count": present_count,
            "absent_count": absent_count,
            "attendance_rate": attendance_rate
        })
        
        total_students += student_count
        total_present += present_count
        total_absent += absent_count
    
    overall_rate = (total_present / total_students * 100) if total_students > 0 else 0
    
    return {
        "date": report_date,
        "summary": {
            "total_students": total_students,
            "present_count": total_present,
            "absent_count": total_absent,
            "attendance_rate": overall_rate
        },
        "class_reports": class_reports
    }

def get_summary_report(store: dict[str, Any], date_from: date, date_to: date, 
                      class_id: str = None, student_id: str = None) -> dict:
    # Calculate total school days (assuming weekdays only)
    current_date = date_from
    school_days = 0
    while current_date <= date_to:
        if current_date.weekday() < 5:  # Monday = 0, Friday = 4
            school_days += 1
        current_date += timedelta(days=1)
    
    # Get students to report on
    students_to_report = []
    if student_id:
        student = store[STUDENTS_COLLECTION].get(student_id)
        if student:
            students_to_report.append(student)
    elif class_id:
        students_to_report = [s for s in store[STUDENTS_COLLECTION].values() 
                             if s.get("class_id") == class_id]
    else:
        students_to_report = list(store[STUDENTS_COLLECTION].values())
    
    student_summaries = []
    total_students = len(students_to_report)
    total_attendance_rates = []
    
    for student in students_to_report:
        # Get attendance records for this student in date range
        student_records = []
        for record in store[ATTENDANCE_COLLECTION].values():
            if (record.get("student_id") == student["id"] and
                date_from <= record.get("date") <= date_to):
                student_records.append(record)
        
        present_days = len([r for r in student_records if r.get("status") == "PRESENT"])
        absent_days = len([r for r in student_records if r.get("status") == "ABSENT"])
        total_days = present_days + absent_days
        
        attendance_rate = (present_days / school_days * 100) if school_days > 0 else 0
        total_attendance_rates.append(attendance_rate)
        
        # Get class info
        class_obj = store[CLASSES_COLLECTION].get(student["class_id"]) if student.get("class_id") else None
        class_name = class_obj["name"] if class_obj else "No Class"
        
        student_summaries.append({
            "student_id": student["id"],
            "student_name": f"{student['first_name']} {student['last_name']}",
            "class_name": class_name,
            "total_days": total_days,
            "present_days": present_days,
            "absent_days": absent_days,
            "attendance_rate": attendance_rate
        })
    
    # Calculate average attendance rate
    avg_attendance_rate = (sum(total_attendance_rates) / len(total_attendance_rates)) if total_attendance_rates else 0
    
    return {
        "date_from": date_from,
        "date_to": date_to,
        "summary": {
            "total_school_days": school_days,
            "total_students": total_students,
            "average_attendance_rate": avg_attendance_rate
        },
        "student_summaries": student_summaries
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return  # Already seeded
    
    # Create sample users
    admin_data = CreateUserRequest(
        first_name="Admin",
        last_name="User", 
        email="admin@school.edu",
        role="ADMIN",
        password="password123",
        phone="+1234567890"
    )
    admin = create_user(store, admin_data)
    
    teacher1_data = CreateUserRequest(
        first_name="John",
        last_name="Smith",
        email="j.smith@school.edu", 
        role="TEACHER",
        password="password123",
        phone="+1234567891"
    )
    teacher1 = create_user(store, teacher1_data)
    
    teacher2_data = CreateUserRequest(
        first_name="Sarah",
        last_name="Johnson",
        email="s.johnson@school.edu",
        role="TEACHER", 
        password="password123",
        phone="+1234567892"
    )
    teacher2 = create_user(store, teacher2_data)
    
    # Create sample classes
    class1_data = CreateClassRequest(
        name="Mathematics 101",
        grade="9",
        section="A",
        teacher_id=teacher1["id"],
        description="Introduction to Algebra"
    )
    class1 = create_class(store, class1_data)
    
    class2_data = CreateClassRequest(
        name="English Literature",
        grade="10", 
        section="B",
        teacher_id=teacher2["id"],
        description="Classic Literature Studies"
    )
    class2 = create_class(store, class2_data)
    
    # Create sample students
    student1_data = CreateStudentRequest(
        first_name="Alice",
        last_name="Brown",
        class_id=class1["id"],
        date_of_birth=date(2008, 5, 15),
        parent_email="parent1@email.com",
        parent_phone="+1234567800"
    )
    student1 = create_student(store, student1_data)
    
    student2_data = CreateStudentRequest(
        first_name="Bob", 
        last_name="Davis",
        class_id=class1["id"],
        date_of_birth=date(2008, 8, 22),
        parent_email="parent2@email.com",
        parent_phone="+1234567801"
    )
    student2 = create_student(store, student2_data)
    
    student3_data = CreateStudentRequest(
        first_name="Carol",
        last_name="Wilson",
        class_id=class2["id"], 
        date_of_birth=date(2007, 12, 3),
        parent_email="parent3@email.com",
        parent_phone="+1234567802"
    )
    student3 = create_student(store, student3_data)
    
    # Create sample attendance records
    today = date.today()
    yesterday = today - timedelta(days=1)
    
    attendance1_data = CreateAttendanceRequest(
        student_id=student1["id"],
        date=yesterday,
        status="PRESENT",
        marked_by=teacher1["id"],
        notes="On time"
    )
    create_attendance_record(store, attendance1_data)
    
    attendance2_data = CreateAttendanceRequest(
        student_id=student2["id"],
        date=yesterday,
        status="ABSENT", 
        marked_by=teacher1["id"],
        notes="Sick leave"
    )
    create_attendance_record(store, attendance2_data)
    
    attendance3_data = CreateAttendanceRequest(
        student_id=student3["id"],
        date=yesterday,
        status="PRESENT",
        marked_by=teacher2["id"], 
        notes="Participated well"
    )
    create_attendance_record(store, attendance3_data)