import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from collections import defaultdict

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate,
    GuardianCreate, GuardianUpdate,
    ClassCreate, ClassUpdate,
    EnrollmentCreate, EnrollmentUpdate,
    AttendanceCreate, AttendanceUpdate, BulkAttendanceCreate
)


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    # Check for duplicate student_id
    for existing in store["students"].values():
        if existing["student_id"] == data.student_id:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "date_of_birth": data.date_of_birth,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store["students"].get(student_id)


def get_students(
    store: dict[str, Any],
    search: str = None,
    enrollment_status: str = None,
    class_id: str = None,
    grade_level: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["students"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("student_id", "").lower()
        ]
    
    # Enrollment status filter
    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]
    
    # Grade level filter
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    # Class filter - get students enrolled in specific class
    if class_id:
        enrolled_student_ids = {
            e["student_id"] for e in store["enrollments"].values()
            if e["class_id"] == class_id and e["status"] in ["Enrolled", "Active"]
        }
        items = [i for i in items if i["id"] in enrolled_student_ids]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    del store["students"][student_id]
    
    # Cascade delete guardians
    guardian_ids = [g["id"] for g in store["guardians"].values() if g["student_id"] == student_id]
    for gid in guardian_ids:
        del store["guardians"][gid]
    
    # Cascade delete enrollments
    enrollment_ids = [e["id"] for e in store["enrollments"].values() if e["student_id"] == student_id]
    for eid in enrollment_ids:
        del store["enrollments"][eid]
    
    # Cascade delete attendance
    attendance_ids = [a["id"] for a in store["attendance"].values() if a["student_id"] == student_id]
    for aid in attendance_ids:
        del store["attendance"][aid]
    
    return True


# Guardian Functions
def create_guardian(store: dict[str, Any], student_id: str, data: GuardianCreate) -> dict:
    # If is_primary, set others to false
    if data.is_primary:
        for g in store["guardians"].values():
            if g["student_id"] == student_id:
                g["is_primary"] = False
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["guardians"][record_id] = record
    return record


def list_guardians_for_student(store: dict[str, Any], student_id: str) -> list:
    return [g for g in store["guardians"].values() if g["student_id"] == student_id]


def update_guardian(store: dict[str, Any], guardian_id: str, data: GuardianUpdate) -> Optional[dict]:
    record = store["guardians"].get(guardian_id)
    if not record:
        return None
    
    # If setting is_primary to true, set others to false
    if data.is_primary:
        student_id = record["student_id"]
        for g in store["guardians"].values():
            if g["student_id"] == student_id and g["id"] != guardian_id:
                g["is_primary"] = False
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_guardian(store: dict[str, Any], guardian_id: str) -> bool:
    if guardian_id not in store["guardians"]:
        return False
    del store["guardians"][guardian_id]
    return True


# Class Functions
def create_class(store: dict[str, Any], data: ClassCreate) -> Optional[dict]:
    # Check for duplicate code
    for existing in store["classes"].values():
        if existing["code"] == data.code:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "enrolled_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    return record


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    cls = store["classes"].get(class_id)
    if cls:
        # Calculate enrolled_count
        cls["enrolled_count"] = sum(
            1 for e in store["enrollments"].values()
            if e["class_id"] == class_id and e["status"] in ["Enrolled", "Active"]
        )
    return cls


def get_classes(
    store: dict[str, Any],
    academic_year: str = None,
    grade_level: str = None,
    search: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["classes"].values())
    
    # Calculate enrolled_count for each class
    for cls in items:
        cls["enrolled_count"] = sum(
            1 for e in store["enrollments"].values()
            if e["class_id"] == cls["id"] and e["status"] in ["Enrolled", "Active"]
        )
    
    # Academic year filter
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    # Grade level filter
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("code", "").lower()
        ]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate enrolled_count
    record["enrolled_count"] = sum(
        1 for e in store["enrollments"].values()
        if e["class_id"] == class_id and e["status"] in ["Enrolled", "Active"]
    )
    return record


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store["classes"]:
        return False
    del store["classes"][class_id]
    
    # Cascade delete enrollments
    enrollment_ids = [e["id"] for e in store["enrollments"].values() if e["class_id"] == class_id]
    for eid in enrollment_ids:
        del store["enrollments"][eid]
    
    # Cascade delete attendance
    attendance_ids = [a["id"] for a in store["attendance"].values() if a["class_id"] == class_id]
    for aid in attendance_ids:
        del store["attendance"][aid]
    
    return True


def get_class_roster(store: dict[str, Any], class_id: str) -> list:
    enrollments = [
        e for e in store["enrollments"].values()
        if e["class_id"] == class_id and e["status"] in ["Enrolled", "Active"]
    ]
    
    result = []
    for e in enrollments:
        student = store["students"].get(e["student_id"])
        if student:
            result.append({
                "id": e["id"],
                "student_id": e["student_id"],
                "class_id": e["class_id"],
                "academic_year": e["academic_year"],
                "status": e["status"],
                "enrolled_date": e["enrolled_date"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "student_code": student["student_id"],
                "grade_level": student["grade_level"]
            })
    return result


# Enrollment Functions
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> Optional[dict]:
    # Check for duplicate enrollment
    for existing in store["enrollments"].values():
        if (existing["student_id"] == data.student_id and
            existing["class_id"] == data.class_id and
            existing["academic_year"] == data.academic_year):
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "enrolled_date": data.enrolled_date,
        "withdrawn_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    return record


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    return store["enrollments"].get(enrollment_id)


def get_enrollments(
    store: dict[str, Any],
    student_id: str = None,
    class_id: str = None,
    status: str = None,
    academic_year: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["enrollments"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    
    enrollment = store["enrollments"][enrollment_id]
    # Cascade delete related attendance
    attendance_ids = [
        a["id"] for a in store["attendance"].values()
        if a["student_id"] == enrollment["student_id"] and a["class_id"] == enrollment["class_id"]
    ]
    for aid in attendance_ids:
        del store["attendance"][aid]
    
    del store["enrollments"][enrollment_id]
    return True


# Attendance Functions
def create_attendance(store: dict[str, Any], data: AttendanceCreate) -> Optional[dict]:
    # Check for duplicate attendance
    for existing in store["attendance"].values():
        if (existing["student_id"] == data.student_id and
            existing["class_id"] == data.class_id and
            existing["date"] == data.date):
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get student name
    student = store["students"].get(data.student_id)
    student_name = f"{student['first_name']} {student['last_name']}" if student else ""
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "date": data.date,
        "student_name": student_name,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    return record


def bulk_create_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    created = []
    for rec in data.records:
        # Check for existing record
        existing = None
        for a in store["attendance"].values():
            if (a["student_id"] == rec.student_id and
                a["class_id"] == data.class_id and
                a["date"] == data.date):
                existing = a
                break
        
        if existing:
            # Update existing record
            existing["status"] = rec.status
            existing["notes"] = rec.notes
            existing["marked_by"] = data.marked_by
            existing["updated_at"] = datetime.utcnow()
            created.append(existing)
        else:
            # Create new record
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            student = store["students"].get(rec.student_id)
            student_name = f"{student['first_name']} {student['last_name']}" if student else ""
            
            record = {
                "id": record_id,
                "student_id": rec.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": rec.status,
                "notes": rec.notes,
                "marked_by": data.marked_by,
                "student_name": student_name,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][record_id] = record
            created.append(record)
    
    return {
        "created_count": len(created),
        "records": created
    }


def get_attendance_records(
    store: dict[str, Any],
    class_id: str = None,
    student_id: str = None,
    date_filter: date = None,
    date_from: date = None,
    date_to: date = None,
    status: str = None,
    page: int = 1,
    page_size: int = 50
) -> dict:
    items = list(store["attendance"].values())
    
    # Ensure student_name is populated
    for item in items:
        if not item.get("student_name"):
            student = store["students"].get(item["student_id"])
            item["student_name"] = f"{student['first_name']} {student['last_name']}" if student else ""
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if date_filter:
        items = [i for i in items if i.get("date") == date_filter]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by date desc
    items.sort(key=lambda i: i.get("date", date.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_attendance(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


def get_attendance_summary(
    store: dict[str, Any],
    class_id: str = None,
    date_filter: date = None,
    date_from: date = None,
    date_to: date = None
) -> dict:
    items = list(store["attendance"].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if date_filter:
        items = [i for i in items if i.get("date") == date_filter]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    present_count = sum(1 for i in items if i.get("status") == "Present")
    absent_count = sum(1 for i in items if i.get("status") == "Absent")
    late_count = sum(1 for i in items if i.get("status") == "Late")
    leave_count = sum(1 for i in items if i.get("status") == "Leave")
    total = len(items)
    
    attendance_rate = ((present_count + late_count) / total * 100) if total > 0 else 0.0
    
    # Group by class
    by_class = []
    class_groups = defaultdict(list)
    for item in items:
        class_groups[item["class_id"]].append(item)
    
    for cid, class_items in class_groups.items():
        cls = store["classes"].get(cid)
        class_name = cls["name"] if cls else "Unknown"
        
        c_present = sum(1 for i in class_items if i.get("status") == "Present")
        c_absent = sum(1 for i in class_items if i.get("status") == "Absent")
        c_late = sum(1 for i in class_items if i.get("status") == "Late")
        c_leave = sum(1 for i in class_items if i.get("status") == "Leave")
        c_total = len(class_items)
        c_rate = ((c_present + c_late) / c_total * 100) if c_total > 0 else 0.0
        
        by_class.append({
            "class_id": cid,
            "class_name": class_name,
            "present": c_present,
            "absent": c_absent,
            "late": c_late,
            "leave": c_leave,
            "rate": round(c_rate, 2)
        })
    
    return {
        "total_students": total,
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "leave_count": leave_count,
        "attendance_rate": round(attendance_rate, 2),
        "by_class": by_class
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    classes = list(store["classes"].values())
    enrollments = list(store["enrollments"].values())
    attendance = list(store["attendance"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("enrollment_status") == "Active")
    total_classes = len(classes)
    active_classes = sum(1 for c in classes if c.get("is_active"))
    
    # Today's attendance rate
    today = date.today()
    today_attendance = [a for a in attendance if a.get("date") == today]
    today_present = sum(1 for a in today_attendance if a.get("status") in ["Present", "Late"])
    today_rate = (today_present / len(today_attendance) * 100) if today_attendance else 0.0
    
    # Students by status
    status_counts = defaultdict(int)
    for s in students:
        status_counts[s.get("enrollment_status", "Unknown")] += 1
    students_by_status = [{"status": k, "count": v} for k, v in status_counts.items()]
    
    # Recent enrollments (last 30 days)
    thirty_days_ago = today - timedelta(days=30)
    recent_enrollments = sum(
        1 for e in enrollments
        if e.get("enrolled_date") and e["enrolled_date"] >= thirty_days_ago
    )
    
    # Chronic absentees (>20% absence rate over last 30 days)
    student_absences = defaultdict(lambda: {"absent": 0, "total": 0})
    recent_attendance = [
        a for a in attendance
        if a.get("date") and a["date"] >= thirty_days_ago
    ]
    for a in recent_attendance:
        student_absences[a["student_id"]]["total"] += 1
        if a.get("status") == "Absent":
            student_absences[a["student_id"]]["absent"] += 1
    
    chronic_absentees = sum(
        1 for sid, data in student_absences.items()
        if data["total"] > 0 and (data["absent"] / data["total"]) > 0.2
    )
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_classes": total_classes,
        "active_classes": active_classes,
        "today_attendance_rate": round(today_rate, 2),
        "students_by_status": students_by_status,
        "recent_enrollments": recent_enrollments,
        "chronic_absentees": chronic_absentees
    }


def get_today_attendance(store: dict[str, Any], class_id: str = None) -> dict:
    today = date.today()
    
    # Get expected students (those with active enrollments)
    enrollments = list(store["enrollments"].values())
    if class_id:
        enrollments = [e for e in enrollments if e["class_id"] == class_id]
    
    active_enrollments = [e for e in enrollments if e["status"] in ["Enrolled", "Active"]]
    total_expected = len(active_enrollments)
    
    # Get today's attendance
    attendance = [
        a for a in store["attendance"].values()
        if a.get("date") == today
    ]
    if class_id:
        attendance = [a for a in attendance if a["class_id"] == class_id]
    
    marked_count = len(attendance)
    present_count = sum(1 for a in attendance if a.get("status") == "Present")
    absent_count = sum(1 for a in attendance if a.get("status") == "Absent")
    late_count = sum(1 for a in attendance if a.get("status") == "Late")
    leave_count = sum(1 for a in attendance if a.get("status") == "Leave")
    
    attendance_rate = ((present_count + late_count) / marked_count * 100) if marked_count > 0 else 0.0
    
    # Get absent and late students
    absent_students = []
    late_students = []
    
    for a in attendance:
        student = store["students"].get(a["student_id"])
        cls = store["classes"].get(a["class_id"])
        if student and cls:
            student_info = {
                "student_id": a["student_id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "class_name": cls["name"]
            }
            if a.get("status") == "Absent":
                absent_students.append(student_info)
            elif a.get("status") == "Late":
                late_students.append(student_info)
    
    return {
        "date": today,
        "total_expected": total_expected,
        "marked_count": marked_count,
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "leave_count": leave_count,
        "attendance_rate": round(attendance_rate, 2),
        "absent_students": absent_students,
        "late_students": late_students
    }


# Report Functions
def get_enrollment_report(store: dict[str, Any], academic_year: str = None, class_id: str = None) -> dict:
    enrollments = list(store["enrollments"].values())
    
    if academic_year:
        enrollments = [e for e in enrollments if e.get("academic_year") == academic_year]
    
    if class_id:
        enrollments = [e for e in enrollments if e.get("class_id") == class_id]
    
    total_enrollments = len(enrollments)
    
    # By status
    status_counts = defaultdict(int)
    for e in enrollments:
        status_counts[e.get("status", "Unknown")] += 1
    by_status = [{"status": k, "count": v} for k, v in status_counts.items()]
    
    # By class
    class_counts = defaultdict(int)
    for e in enrollments:
        if e.get("status") in ["Enrolled", "Active"]:
            class_counts[e["class_id"]] += 1
    
    by_class = []
    for cid, count in class_counts.items():
        cls = store["classes"].get(cid)
        if cls:
            fill_rate = (count / cls["capacity"] * 100) if cls["capacity"] > 0 else 0.0
            by_class.append({
                "class_id": cid,
                "class_name": cls["name"],
                "enrolled": count,
                "capacity": cls["capacity"],
                "fill_rate": round(fill_rate, 2)
            })
    
    return {
        "academic_year": academic_year,
        "generated_at": datetime.utcnow(),
        "total_enrollments": total_enrollments,
        "by_status": by_status,
        "by_class": by_class
    }


def get_attendance_report(
    store: dict[str, Any],
    class_id: str = None,
    student_id: str = None,
    date_from: date = None,
    date_to: date = None
) -> dict:
    items = list(store["attendance"].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    total_records = len(items)
    present_count = sum(1 for i in items if i.get("status") in ["Present", "Late"])
    overall_rate = (present_count / total_records * 100) if total_records > 0 else 0.0
    
    # By day
    day_groups = defaultdict(lambda: {"present": 0, "absent": 0, "late": 0, "leave": 0})
    for item in items:
        d = item.get("date")
        if d:
            status = item.get("status")
            if status == "Present":
                day_groups[d]["present"] += 1
            elif status == "Absent":
                day_groups[d]["absent"] += 1
            elif status == "Late":
                day_groups[d]["late"] += 1
            elif status == "Leave":
                day_groups[d]["leave"] += 1
    
    by_day = []
    for d, counts in sorted(day_groups.items()):
        total = counts["present"] + counts["absent"] + counts["late"] + counts["leave"]
        rate = ((counts["present"] + counts["late"]) / total * 100) if total > 0 else 0.0
        by_day.append({
            "date": d,
            "present": counts["present"],
            "absent": counts["absent"],
            "late": counts["late"],
            "leave": counts["leave"],
            "rate": round(rate, 2)
        })
    
    # Chronic absentees (>20% absence rate)
    student_stats = defaultdict(lambda: {"absent": 0, "total": 0})
    for item in items:
        student_stats[item["student_id"]]["total"] += 1
        if item.get("status") == "Absent":
            student_stats[item["student_id"]]["absent"] += 1
    
    chronic_absentees = []
    for sid, stats in student_stats.items():
        if stats["total"] > 0:
            absence_rate = stats["absent"] / stats["total"]
            if absence_rate > 0.2:
                student = store["students"].get(sid)
                student_name = f"{student['first_name']} {student['last_name']}" if student else "Unknown"
                chronic_absentees.append({
                    "student_id": sid,
                    "student_name": student_name,
                    "absence_count": stats["absent"],
                    "absence_rate": round(absence_rate * 100, 2)
                })
    
    # Sort by absence rate desc
    chronic_absentees.sort(key=lambda x: x["absence_rate"], reverse=True)
    
    return {
        "date_from": date_from,
        "date_to": date_to,
        "generated_at": datetime.utcnow(),
        "total_records": total_records,
        "overall_rate": round(overall_rate, 2),
        "by_day": by_day,
        "chronic_absentees": chronic_absentees
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["students"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create students
    students_data = [
        StudentCreate(
            student_id="STU-001",
            first_name="Emma",
            last_name="Johnson",
            date_of_birth=date(2010, 5, 15),
            gender="Female",
            email="emma.johnson@school.edu",
            phone="555-0101",
            address="123 Oak Street, Springfield",
            enrollment_status="Active",
            grade_level="Grade 5",
            notes="Excellent student"
        ),
        StudentCreate(
            student_id="STU-002",
            first_name="Liam",
            last_name="Williams",
            date_of_birth=date(2011, 8, 22),
            gender="Male",
            email="liam.williams@school.edu",
            phone="555-0102",
            address="456 Maple Avenue, Springfield",
            enrollment_status="Active",
            grade_level="Grade 4",
            notes=None
        ),
        StudentCreate(
            student_id="STU-003",
            first_name="Sophia",
            last_name="Brown",
            date_of_birth=date(2010, 3, 10),
            gender="Female",
            email="sophia.brown@school.edu",
            phone="555-0103",
            address="789 Pine Road, Springfield",
            enrollment_status="Active",
            grade_level="Grade 5",
            notes="Needs extra math support"
        ),
        StudentCreate(
            student_id="STU-004",
            first_name="Noah",
            last_name="Davis",
            date_of_birth=date(2012, 11, 5),
            gender="Male",
            email=None,
            phone="555-0104",
            address="321 Elm Street, Springfield",
            enrollment_status="Enrolled",
            grade_level="Grade 3",
            notes=None
        ),
        StudentCreate(
            student_id="STU-005",
            first_name="Olivia",
            last_name="Miller",
            date_of_birth=date(2009, 7, 18),
            gender="Female",
            email="olivia.miller@school.edu",
            phone="555-0105",
            address="654 Cedar Lane, Springfield",
            enrollment_status="Graduated",
            grade_level="Grade 6",
            notes="Class valedictorian 2024"
        )
    ]
    
    student_ids = []
    for student_data in students_data:
        student = create_student(store, student_data)
        if student:
            student_ids.append(student["id"])
    
    # Create guardians for first two students
    if len(student_ids) >= 2:
        guardian_data = [
            (student_ids[0], GuardianCreate(
                first_name="Robert",
                last_name="Johnson",
                relationship="Father",
                email="robert.johnson@email.com",
                phone="555-1001",
                is_primary=True,
                is_emergency_contact=True
            )),
            (student_ids[0], GuardianCreate(
                first_name="Sarah",
                last_name="Johnson",
                relationship="Mother",
                email="sarah.johnson@email.com",
                phone="555-1002",
                is_primary=False,
                is_emergency_contact=True
            )),
            (student_ids[1], GuardianCreate(
                first_name="Michael",
                last_name="Williams",
                relationship="Father",
                email="michael.williams@email.com",
                phone="555-1003",
                is_primary=True,
                is_emergency_contact=True
            ))
        ]
        
        for sid, g_data in guardian_data:
            create_guardian(store, sid, g_data)
    
    # Create classes
    classes_data = [
        ClassCreate(
            name="Mathematics 5A",
            code="MATH-5A",
            grade_level="Grade 5",
            academic_year="2024-2025",
            teacher_name="Mr. Anderson",
            room="Room 101",
            capacity=30,
            is_active=True
        ),
        ClassCreate(
            name="Science 5A",
            code="SCI-5A",
            grade_level="Grade 5",
            academic_year="2024-2025",
            teacher_name="Ms. Thompson",
            room="Room 102",
            capacity=25,
            is_active=True
        ),
        ClassCreate(
            name="Mathematics 4A",
            code="MATH-4A",
            grade_level="Grade 4",
            academic_year="2024-2025",
            teacher_name="Mrs. Garcia",
            room="Room 103",
            capacity=28,
            is_active=True
        ),
        ClassCreate(
            name="English 3A",
            code="ENG-3A",
            grade_level="Grade 3",
            academic_year="2024-2025",
            teacher_name="Mr. Wilson",
            room="Room 104",
            capacity=26,
            is_active=True
        )
    ]
    
    class_ids = []
    for class_data in classes_data:
        cls = create_class(store, class_data)
        if cls:
            class_ids.append(cls["id"])
    
    # Create enrollments
    if len(student_ids) >= 4 and len(class_ids) >= 4:
        enrollments_data = [
            EnrollmentCreate(
                student_id=student_ids[0],
                class_id=class_ids[0],
                academic_year="2024-2025",
                status="Active",
                enrolled_date=today - timedelta(days=60),
                notes=None
            ),
            EnrollmentCreate(
                student_id=student_ids[0],
                class_id=class_ids[1],
                academic_year="2024-2025",
                status="Active",
                enrolled_date=today - timedelta(days=60),
                notes=None
            ),
            EnrollmentCreate(
                student_id=student_ids[1],
                class_id=class_ids[2],
                academic_year="2024-2025",
                status="Active",
                enrolled_date=today - timedelta(days=45),
                notes=None
            ),
            EnrollmentCreate(
                student_id=student_ids[2],
                class_id=class_ids[0],
                academic_year="2024-2025",
                status="Active",
                enrolled_date=today - timedelta(days=60),
                notes=None
            ),
            EnrollmentCreate(
                student_id=student_ids[3],
                class_id=class_ids[3],
                academic_year="2024-2025",
                status="Enrolled",
                enrolled_date=today - timedelta(days=10),
                notes="New student"
            )
        ]
        
        enrollment_ids = []
        for enroll_data in enrollments_data:
            enrollment = create_enrollment(store, enroll_data)
            if enrollment:
                enrollment_ids.append(enrollment["id"])
        
        # Create attendance records for the past week
        attendance_statuses = ["Present", "Present", "Present", "Present", "Late", "Absent"]
        
        for days_ago in range(7):
            attendance_date = today - timedelta(days=days_ago)
            # Skip weekends
            if attendance_date.weekday() >= 5:
                continue
            
            # Student 0 in Math 5A
            create_attendance(store, AttendanceCreate(
                student_id=student_ids[0],
                class_id=class_ids[0],
                date=attendance_date,
                status=attendance_statuses[days_ago % len(attendance_statuses)],
                notes=None,
                marked_by="Mr. Anderson"
            ))
            
            # Student 0 in Science 5A
            create_attendance(store, AttendanceCreate(
                student_id=student_ids[0],
                class_id=class_ids[1],
                date=attendance_date,
                status="Present",
                notes=None,
                marked_by="Ms. Thompson"
            ))
            
            # Student 1 in Math 4A
            create_attendance(store, AttendanceCreate(
                student_id=student_ids[1],
                class_id=class_ids[2],
                date=attendance_date,
                status="Present" if days_ago != 2 else "Absent",
                notes="Doctor's appointment" if days_ago == 2 else None,
                marked_by="Mrs. Garcia"
            ))
            
            # Student 2 in Math 5A
            create_attendance(store, AttendanceCreate(
                student_id=student_ids[2],
                class_id=class_ids[0],
                date=attendance_date,
                status="Present" if days_ago % 3 != 0 else "Late",
                notes=None,
                marked_by="Mr. Anderson"
            ))