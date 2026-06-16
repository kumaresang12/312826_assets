import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    GuardianCreate, GuardianUpdate,
    ClassCreate, ClassUpdate,
    EnrollmentCreate, EnrollmentUpdate,
    AttendanceCreate, AttendanceUpdate,
    BulkAttendanceCreate,
)


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    # Check for duplicate student_id
    for student in store["students"].values():
        if student["student_id"] == data.student_id:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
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
    page_size: int = 20,
) -> dict:
    items = list(store["students"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("student_id", "").lower()
        ]
    
    # Filter by enrollment_status
    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]
    
    # Filter by grade_level
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    # Filter by class_id (through enrollments)
    if class_id:
        enrolled_student_ids = {
            e["student_id"] for e in store["enrollments"].values()
            if e["class_id"] == class_id
        }
        items = [i for i in items if i["id"] in enrolled_student_ids]
    
    # Sort
    reverse = order == "desc"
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Cascade delete guardians
    guardian_ids_to_delete = [
        g_id for g_id, g in store["guardians"].items()
        if g["student_id"] == student_id
    ]
    for g_id in guardian_ids_to_delete:
        del store["guardians"][g_id]
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [
        e_id for e_id, e in store["enrollments"].items()
        if e["student_id"] == student_id
    ]
    for e_id in enrollment_ids_to_delete:
        del store["enrollments"][e_id]
    
    # Cascade delete attendance
    attendance_ids_to_delete = [
        a_id for a_id, a in store["attendance"].items()
        if a["student_id"] == student_id
    ]
    for a_id in attendance_ids_to_delete:
        del store["attendance"][a_id]
    
    del store["students"][student_id]
    return True


# Guardian functions
def create_guardian(store: dict[str, Any], student_id: str, data: GuardianCreate) -> dict:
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


def list_student_guardians(store: dict[str, Any], student_id: str) -> list:
    return [g for g in store["guardians"].values() if g["student_id"] == student_id]


def update_guardian(store: dict[str, Any], guardian_id: str, data: GuardianUpdate) -> Optional[dict]:
    record = store["guardians"].get(guardian_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_guardian(store: dict[str, Any], guardian_id: str) -> bool:
    if guardian_id not in store["guardians"]:
        return False
    del store["guardians"][guardian_id]
    return True


# Class functions
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    return _add_enrolled_count(store, record)


def _add_enrolled_count(store: dict[str, Any], class_record: dict) -> dict:
    """Add computed enrolled_count to class record."""
    count = sum(
        1 for e in store["enrollments"].values()
        if e["class_id"] == class_record["id"] and e["status"] in ("Enrolled", "Active")
    )
    return {**class_record, "enrolled_count": count}


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    return _add_enrolled_count(store, record)


def get_classes(
    store: dict[str, Any],
    academic_year: str = None,
    grade_level: str = None,
    is_active: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["classes"].values())
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add enrolled_count to each
    paginated = [_add_enrolled_count(store, c) for c in paginated]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _add_enrolled_count(store, record)


def delete_class(store: dict[str, Any], class_id: str) -> str:
    if class_id not in store["classes"]:
        return "not_found"
    
    # Check for enrollments
    has_enrollments = any(
        e["class_id"] == class_id for e in store["enrollments"].values()
    )
    if has_enrollments:
        return "has_enrollments"
    
    del store["classes"][class_id]
    return "deleted"


# Enrollment functions
def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store["students"].get(student_id)
    if not student:
        return ""
    return f"{student['first_name']} {student['last_name']}"


def _get_class_name(store: dict[str, Any], class_id: str) -> str:
    class_obj = store["classes"].get(class_id)
    return class_obj["name"] if class_obj else ""


def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> Optional[dict]:
    # Check for duplicate enrollment
    for e in store["enrollments"].values():
        if (e["student_id"] == data.student_id and
            e["class_id"] == data.class_id and
            e["academic_year"] == data.academic_year):
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    return _enrich_enrollment(store, record)


def _enrich_enrollment(store: dict[str, Any], enrollment: dict) -> dict:
    return {
        **enrollment,
        "student_name": _get_student_name(store, enrollment["student_id"]),
        "class_name": _get_class_name(store, enrollment["class_id"]),
    }


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    return _enrich_enrollment(store, record)


def get_enrollments(
    store: dict[str, Any],
    student_id: str = None,
    class_id: str = None,
    academic_year: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["enrollments"].values())
    
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    
    if class_id:
        items = [i for i in items if i["class_id"] == class_id]
    
    if academic_year:
        items = [i for i in items if i["academic_year"] == academic_year]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich
    paginated = [_enrich_enrollment(store, e) for e in paginated]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_enrollment(store, record)


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    return True


# Attendance functions
def _enrich_attendance(store: dict[str, Any], attendance: dict) -> dict:
    return {
        **attendance,
        "student_name": _get_student_name(store, attendance["student_id"]),
        "class_name": _get_class_name(store, attendance["class_id"]),
    }


def create_attendance(store: dict[str, Any], data: AttendanceCreate) -> Optional[dict]:
    # Check for duplicate
    for a in store["attendance"].values():
        if (a["student_id"] == data.student_id and
            a["class_id"] == data.class_id and
            a["date"] == data.date):
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    return _enrich_attendance(store, record)


def create_bulk_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    created_records = []
    
    for rec in data.records:
        # Find existing or create new
        existing_id = None
        for a_id, a in store["attendance"].items():
            if (a["student_id"] == rec.student_id and
                a["class_id"] == data.class_id and
                a["date"] == data.date):
                existing_id = a_id
                break
        
        now = datetime.utcnow()
        if existing_id:
            # Update existing
            store["attendance"][existing_id]["status"] = rec.status
            store["attendance"][existing_id]["notes"] = rec.notes
            store["attendance"][existing_id]["recorded_by"] = data.recorded_by
            store["attendance"][existing_id]["updated_at"] = now
            created_records.append(_enrich_attendance(store, store["attendance"][existing_id]))
        else:
            # Create new
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                "student_id": rec.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": rec.status,
                "notes": rec.notes,
                "recorded_by": data.recorded_by,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][record_id] = record
            created_records.append(_enrich_attendance(store, record))
    
    return {
        "created_count": len(created_records),
        "records": created_records,
    }


def get_attendance(
    store: dict[str, Any],
    student_id: str = None,
    class_id: str = None,
    date: date = None,
    date_from: date = None,
    date_to: date = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["attendance"].values())
    
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    
    if class_id:
        items = [i for i in items if i["class_id"] == class_id]
    
    if date:
        items = [i for i in items if i["date"] == date]
    
    if date_from:
        items = [i for i in items if i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i["date"] <= date_to]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Sort by date desc, then by created_at desc
    items.sort(key=lambda i: (i.get("date"), i.get("created_at") or datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich
    paginated = [_enrich_attendance(store, a) for a in paginated]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_attendance(store, record)


def delete_attendance(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], target_date: date = None) -> dict:
    if target_date is None:
        target_date = date.today()
    
    students = list(store["students"].values())
    classes = list(store["classes"].values())
    attendance_records = list(store["attendance"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("enrollment_status") == "Active")
    total_classes = sum(1 for c in classes if c.get("is_active", True))
    
    # Today's attendance
    today_attendance = [a for a in attendance_records if a["date"] == target_date]
    today_present = sum(1 for a in today_attendance if a["status"] == "Present")
    today_absent = sum(1 for a in today_attendance if a["status"] == "Absent")
    today_late = sum(1 for a in today_attendance if a["status"] == "Late")
    today_leave = sum(1 for a in today_attendance if a["status"] == "Leave")
    
    total_today = len(today_attendance)
    attendance_rate = 0.0
    if total_today > 0:
        attendance_rate = round((today_present + today_late) / total_today * 100, 2)
    
    # Classes without attendance
    active_class_ids = {c["id"] for c in classes if c.get("is_active", True)}
    classes_with_attendance = {a["class_id"] for a in today_attendance}
    classes_without_attendance = len(active_class_ids - classes_with_attendance)
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_classes": total_classes,
        "today_attendance_rate": attendance_rate,
        "today_present": today_present,
        "today_absent": today_absent,
        "today_late": today_late,
        "today_leave": today_leave,
        "classes_without_attendance": classes_without_attendance,
    }


def get_attendance_summary(store: dict[str, Any], target_date: date = None, class_id: str = None) -> list:
    if target_date is None:
        target_date = date.today()
    
    classes = list(store["classes"].values())
    if class_id:
        classes = [c for c in classes if c["id"] == class_id]
    
    result = []
    for cls in classes:
        # Count enrolled students
        enrolled_count = sum(
            1 for e in store["enrollments"].values()
            if e["class_id"] == cls["id"] and e["status"] in ("Enrolled", "Active")
        )
        
        # Get attendance for this class on target date
        class_attendance = [
            a for a in store["attendance"].values()
            if a["class_id"] == cls["id"] and a["date"] == target_date
        ]
        
        present = sum(1 for a in class_attendance if a["status"] == "Present")
        absent = sum(1 for a in class_attendance if a["status"] == "Absent")
        late = sum(1 for a in class_attendance if a["status"] == "Late")
        leave = sum(1 for a in class_attendance if a["status"] == "Leave")
        
        total_recorded = len(class_attendance)
        attendance_rate = 0.0
        if total_recorded > 0:
            attendance_rate = round((present + late) / total_recorded * 100, 2)
        
        result.append({
            "class_id": cls["id"],
            "class_name": cls["name"],
            "grade_level": cls["grade_level"],
            "total_students": enrolled_count,
            "present": present,
            "absent": absent,
            "late": late,
            "leave": leave,
            "attendance_rate": attendance_rate,
            "attendance_recorded": total_recorded > 0,
        })
    
    return result


# Report functions
def get_attendance_report(
    store: dict[str, Any],
    date_from: date,
    date_to: date,
    class_id: str = None,
    format: str = "json",
) -> dict:
    classes = list(store["classes"].values())
    if class_id:
        classes = [c for c in classes if c["id"] == class_id]
    
    # Calculate total days
    total_days = (date_to - date_from).days + 1
    
    # Get all attendance in range
    attendance_in_range = [
        a for a in store["attendance"].values()
        if date_from <= a["date"] <= date_to
    ]
    
    if class_id:
        attendance_in_range = [a for a in attendance_in_range if a["class_id"] == class_id]
    
    # Overall stats
    total_records = len(attendance_in_range)
    total_present = sum(1 for a in attendance_in_range if a["status"] in ("Present", "Late"))
    overall_rate = round(total_present / total_records * 100, 2) if total_records > 0 else 0.0
    
    # By class breakdown
    by_class = []
    for cls in classes:
        class_attendance = [a for a in attendance_in_range if a["class_id"] == cls["id"]]
        class_present = sum(1 for a in class_attendance if a["status"] in ("Present", "Late"))
        class_absent = sum(1 for a in class_attendance if a["status"] == "Absent")
        class_total = len(class_attendance)
        class_rate = round(class_present / class_total * 100, 2) if class_total > 0 else 0.0
        
        by_class.append({
            "class_id": cls["id"],
            "class_name": cls["name"],
            "attendance_rate": class_rate,
            "total_present": class_present,
            "total_absent": class_absent,
        })
    
    # Chronic absentees (>10% absence rate)
    student_absence_counts: dict[str, dict] = {}
    for a in attendance_in_range:
        if a["student_id"] not in student_absence_counts:
            student = store["students"].get(a["student_id"], {})
            class_obj = store["classes"].get(a["class_id"], {})
            student_absence_counts[a["student_id"]] = {
                "student_id": a["student_id"],
                "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}".strip(),
                "class_name": class_obj.get("name", ""),
                "total": 0,
                "absent": 0,
            }
        student_absence_counts[a["student_id"]]["total"] += 1
        if a["status"] == "Absent":
            student_absence_counts[a["student_id"]]["absent"] += 1
    
    chronic_absentees = []
    for sid, data in student_absence_counts.items():
        if data["total"] > 0:
            absence_rate = round(data["absent"] / data["total"] * 100, 2)
            if absence_rate > 10:
                chronic_absentees.append({
                    "student_id": data["student_id"],
                    "student_name": data["student_name"],
                    "class_name": data["class_name"],
                    "absence_count": data["absent"],
                    "absence_rate": absence_rate,
                })
    
    # Sort chronic absentees by absence rate desc
    chronic_absentees.sort(key=lambda x: x["absence_rate"], reverse=True)
    
    return {
        "date_from": date_from,
        "date_to": date_to,
        "total_days": total_days,
        "overall_attendance_rate": overall_rate,
        "by_class": by_class,
        "chronic_absentees": chronic_absentees,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["students"]:
        return  # Already seeded
    
    # Create sample students
    student1 = create_student(store, StudentCreate(
        student_id="STU-001",
        first_name="Emma",
        last_name="Johnson",
        date_of_birth=date(2015, 3, 15),
        gender="Female",
        email="emma.j@school.edu",
        phone="555-0101",
        address="123 Oak Street, Springfield",
        enrollment_status="Active",
        grade_level="3rd Grade",
        notes="Excellent student, participates in chess club",
    ))
    
    student2 = create_student(store, StudentCreate(
        student_id="STU-002",
        first_name="Liam",
        last_name="Williams",
        date_of_birth=date(2014, 7, 22),
        gender="Male",
        email="liam.w@school.edu",
        phone="555-0102",
        address="456 Maple Avenue, Springfield",
        enrollment_status="Active",
        grade_level="4th Grade",
        notes="Member of soccer team",
    ))
    
    student3 = create_student(store, StudentCreate(
        student_id="STU-003",
        first_name="Sophia",
        last_name="Brown",
        date_of_birth=date(2015, 11, 8),
        gender="Female",
        email="sophia.b@school.edu",
        phone="555-0103",
        address="789 Pine Road, Springfield",
        enrollment_status="Active",
        grade_level="3rd Grade",
    ))
    
    student4 = create_student(store, StudentCreate(
        student_id="STU-004",
        first_name="Noah",
        last_name="Davis",
        date_of_birth=date(2013, 5, 30),
        gender="Male",
        phone="555-0104",
        address="321 Elm Street, Springfield",
        enrollment_status="Enrolled",
        grade_level="5th Grade",
    ))
    
    # Create guardians
    create_guardian(store, student1["id"], GuardianCreate(
        first_name="Sarah",
        last_name="Johnson",
        relationship="Mother",
        email="sarah.johnson@email.com",
        phone="555-1001",
        is_primary=True,
        is_emergency_contact=True,
    ))
    
    create_guardian(store, student2["id"], GuardianCreate(
        first_name="Michael",
        last_name="Williams",
        relationship="Father",
        email="michael.williams@email.com",
        phone="555-1002",
        is_primary=True,
        is_emergency_contact=True,
    ))
    
    create_guardian(store, student3["id"], GuardianCreate(
        first_name="Jennifer",
        last_name="Brown",
        relationship="Mother",
        phone="555-1003",
        is_primary=True,
        is_emergency_contact=True,
    ))
    
    # Create classes
    class1 = create_class(store, ClassCreate(
        name="Grade 3A - Homeroom",
        grade_level="3rd Grade",
        academic_year="2024-2025",
        teacher_name="Mrs. Emily Parker",
        room_number="101",
        capacity=25,
        is_active=True,
    ))
    
    class2 = create_class(store, ClassCreate(
        name="Grade 4A - Homeroom",
        grade_level="4th Grade",
        academic_year="2024-2025",
        teacher_name="Mr. David Chen",
        room_number="102",
        capacity=28,
        is_active=True,
    ))
    
    class3 = create_class(store, ClassCreate(
        name="Grade 5A - Homeroom",
        grade_level="5th Grade",
        academic_year="2024-2025",
        teacher_name="Ms. Rachel Green",
        room_number="103",
        capacity=30,
        is_active=True,
    ))
    
    class4 = create_class(store, ClassCreate(
        name="Art Class",
        grade_level="All Grades",
        academic_year="2024-2025",
        teacher_name="Mrs. Lisa Turner",
        room_number="Art Studio",
        capacity=20,
        is_active=True,
    ))
    
    # Create enrollments
    today = date.today()
    enrollment_date = today - timedelta(days=30)
    
    create_enrollment(store, EnrollmentCreate(
        student_id=student1["id"],
        class_id=class1["id"],
        academic_year="2024-2025",
        status="Active",
        enrollment_date=enrollment_date,
    ))
    
    create_enrollment(store, EnrollmentCreate(
        student_id=student2["id"],
        class_id=class2["id"],
        academic_year="2024-2025",
        status="Active",
        enrollment_date=enrollment_date,
    ))
    
    create_enrollment(store, EnrollmentCreate(
        student_id=student3["id"],
        class_id=class1["id"],
        academic_year="2024-2025",
        status="Active",
        enrollment_date=enrollment_date,
    ))
    
    create_enrollment(store, EnrollmentCreate(
        student_id=student4["id"],
        class_id=class3["id"],
        academic_year="2024-2025",
        status="Enrolled",
        enrollment_date=enrollment_date,
    ))
    
    # Art class enrollments
    create_enrollment(store, EnrollmentCreate(
        student_id=student1["id"],
        class_id=class4["id"],
        academic_year="2024-2025",
        status="Active",
        enrollment_date=enrollment_date,
    ))
    
    create_enrollment(store, EnrollmentCreate(
        student_id=student2["id"],
        class_id=class4["id"],
        academic_year="2024-2025",
        status="Active",
        enrollment_date=enrollment_date,
    ))
    
    # Create attendance records for past days
    for days_ago in range(5):
        att_date = today - timedelta(days=days_ago)
        if att_date.weekday() < 5:  # Skip weekends
            # Class 1 attendance
            create_attendance(store, AttendanceCreate(
                student_id=student1["id"],
                class_id=class1["id"],
                date=att_date,
                status="Present" if days_ago != 2 else "Absent",
                recorded_by="Mrs. Emily Parker",
            ))
            
            create_attendance(store, AttendanceCreate(
                student_id=student3["id"],
                class_id=class1["id"],
                date=att_date,
                status="Present" if days_ago != 3 else "Late",
                recorded_by="Mrs. Emily Parker",
            ))
            
            # Class 2 attendance
            create_attendance(store, AttendanceCreate(
                student_id=student2["id"],
                class_id=class2["id"],
                date=att_date,
                status="Present",
                recorded_by="Mr. David Chen",
            ))