import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ClassCreate,
    ClassUpdate,
    StudentCreate,
    StudentUpdate,
    TeacherCreate,
    TeacherUpdate,
    AttendanceCreate,
    AttendanceUpdate,
    BulkAttendanceCreate,
)
from src.database import get_store


# ==================== CLASS FUNCTIONS ====================
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    return _enrich_class(store, record)


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    return _enrich_class(store, record)


def get_classes(
    store: dict[str, Any],
    search: str = None,
    grade_level: str = None,
    status: str = None,
    teacher_id: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["classes"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]

    if status:
        items = [i for i in items if i.get("status") == status]

    if teacher_id:
        class_ids = {
            a["class_id"]
            for a in store["teacher_class_assignments"].values()
            if a["teacher_id"] == teacher_id
        }
        items = [i for i in items if i["id"] in class_ids]

    items.sort(key=lambda i: i.get("name", ""))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    enriched = [_enrich_class(store, c) for c in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_class(
    store: dict[str, Any], class_id: str, data: ClassUpdate
) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_class(store, record)


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    record = store["classes"].get(class_id)
    if not record:
        return False
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


def _enrich_class(store: dict[str, Any], record: dict) -> dict:
    student_count = sum(
        1
        for e in store["student_class_enrollments"].values()
        if e["class_id"] == record["id"]
    )
    teacher_count = sum(
        1
        for a in store["teacher_class_assignments"].values()
        if a["class_id"] == record["id"]
    )
    return {**record, "student_count": student_count, "teacher_count": teacher_count}


# ==================== STUDENT FUNCTIONS ====================
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    data_dict = data.model_dump()
    if data_dict.get("enrollment_date") is None:
        data_dict["enrollment_date"] = date.today()
    record = {
        "id": record_id,
        **data_dict,
        "enrollment_status": "enrolled",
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
    grade_level: str = None,
    enrollment_status: str = None,
    class_id: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["students"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
        ]

    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]

    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]

    if class_id:
        student_ids = {
            e["student_id"]
            for e in store["student_class_enrollments"].values()
            if e["class_id"] == class_id
        }
        items = [i for i in items if i["id"] in student_ids]

    items.sort(key=lambda i: i.get("last_name", ""))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_student(
    store: dict[str, Any], student_id: str, data: StudentUpdate
) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    record = store["students"].get(student_id)
    if not record:
        return False
    record["enrollment_status"] = "withdrawn"
    record["updated_at"] = datetime.utcnow()
    return True


# ==================== TEACHER FUNCTIONS ====================
def create_teacher(store: dict[str, Any], data: TeacherCreate) -> Any:
    email_lower = data.email.lower()
    for t in store["teachers"].values():
        if t.get("email", "").lower() == email_lower:
            return "email_exists"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["teachers"][record_id] = record
    return record


def get_teacher(store: dict[str, Any], teacher_id: str) -> Optional[dict]:
    return store["teachers"].get(teacher_id)


def get_teachers(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["teachers"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    items.sort(key=lambda i: i.get("last_name", ""))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_teacher(
    store: dict[str, Any], teacher_id: str, data: TeacherUpdate
) -> Any:
    record = store["teachers"].get(teacher_id)
    if not record:
        return None

    data_dict = data.model_dump(exclude_unset=True)
    if "email" in data_dict:
        email_lower = data_dict["email"].lower()
        for tid, t in store["teachers"].items():
            if tid != teacher_id and t.get("email", "").lower() == email_lower:
                return "email_exists"

    for field, value in data_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_teacher(store: dict[str, Any], teacher_id: str) -> bool:
    record = store["teachers"].get(teacher_id)
    if not record:
        return False
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# ==================== CLASS-STUDENT ENROLLMENT ====================
def get_class_students(store: dict[str, Any], class_id: str) -> Optional[dict]:
    if class_id not in store["classes"]:
        return None

    student_ids = [
        e["student_id"]
        for e in store["student_class_enrollments"].values()
        if e["class_id"] == class_id
    ]
    students = [store["students"][sid] for sid in student_ids if sid in store["students"]]
    students.sort(key=lambda s: s.get("last_name", ""))
    return {"items": students, "total": len(students)}


def assign_student_to_class(
    store: dict[str, Any], student_id: str, class_id: str
) -> Any:
    if student_id not in store["students"]:
        return None
    if class_id not in store["classes"]:
        return None

    for e in store["student_class_enrollments"].values():
        if e["student_id"] == student_id and e["class_id"] == class_id:
            return "already_enrolled"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        "class_id": class_id,
        "enrolled_at": now,
    }
    store["student_class_enrollments"][record_id] = record
    return record


def remove_student_from_class(
    store: dict[str, Any], student_id: str, class_id: str
) -> bool:
    for eid, e in list(store["student_class_enrollments"].items()):
        if e["student_id"] == student_id and e["class_id"] == class_id:
            del store["student_class_enrollments"][eid]
            return True
    return False


# ==================== CLASS-TEACHER ASSIGNMENT ====================
def get_class_teachers(store: dict[str, Any], class_id: str) -> Optional[dict]:
    if class_id not in store["classes"]:
        return None

    teacher_ids = [
        a["teacher_id"]
        for a in store["teacher_class_assignments"].values()
        if a["class_id"] == class_id
    ]
    teachers = [store["teachers"][tid] for tid in teacher_ids if tid in store["teachers"]]
    return {"items": teachers, "total": len(teachers)}


def get_teacher_classes(store: dict[str, Any], teacher_id: str) -> Optional[dict]:
    if teacher_id not in store["teachers"]:
        return None

    class_ids = [
        a["class_id"]
        for a in store["teacher_class_assignments"].values()
        if a["teacher_id"] == teacher_id
    ]
    classes = [_enrich_class(store, store["classes"][cid]) for cid in class_ids if cid in store["classes"]]
    return {"items": classes, "total": len(classes)}


def assign_teacher_to_class(
    store: dict[str, Any], teacher_id: str, class_id: str
) -> Any:
    if teacher_id not in store["teachers"]:
        return None
    if class_id not in store["classes"]:
        return None

    for a in store["teacher_class_assignments"].values():
        if a["teacher_id"] == teacher_id and a["class_id"] == class_id:
            return "already_assigned"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "teacher_id": teacher_id,
        "class_id": class_id,
        "assigned_at": now,
    }
    store["teacher_class_assignments"][record_id] = record
    return record


def remove_teacher_from_class(
    store: dict[str, Any], teacher_id: str, class_id: str
) -> bool:
    for aid, a in list(store["teacher_class_assignments"].items()):
        if a["teacher_id"] == teacher_id and a["class_id"] == class_id:
            del store["teacher_class_assignments"][aid]
            return True
    return False


# ==================== ATTENDANCE FUNCTIONS ====================
def create_attendance_record(store: dict[str, Any], data: AttendanceCreate) -> Any:
    if data.student_id not in store["students"]:
        return "student_not_found"
    if data.class_id not in store["classes"]:
        return "class_not_found"

    enrolled = any(
        e["student_id"] == data.student_id and e["class_id"] == data.class_id
        for e in store["student_class_enrollments"].values()
    )
    if not enrolled:
        return "student_not_enrolled"

    for r in store["attendance_records"].values():
        if (
            r["student_id"] == data.student_id
            and r["class_id"] == data.class_id
            and r["date"] == data.date
        ):
            return "record_exists"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "marked_at": now,
        "last_modified_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return _enrich_attendance(store, record)


def create_bulk_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> Any:
    if data.class_id not in store["classes"]:
        return "class_not_found"

    enrolled_students = {
        e["student_id"]
        for e in store["student_class_enrollments"].values()
        if e["class_id"] == data.class_id
    }

    for rec in data.records:
        if rec.student_id not in store["students"]:
            return {
                "error": "validation_error",
                "message": f"Student {rec.student_id} not found",
            }
        if rec.student_id not in enrolled_students:
            return {
                "error": "validation_error",
                "message": f"Student {rec.student_id} is not enrolled in this class",
            }

    created_records = []
    now = datetime.utcnow()

    for rec in data.records:
        existing = None
        for rid, r in store["attendance_records"].items():
            if (
                r["student_id"] == rec.student_id
                and r["class_id"] == data.class_id
                and r["date"] == data.date
            ):
                existing = (rid, r)
                break

        if existing:
            rid, r = existing
            r["status"] = rec.status
            r["last_modified_at"] = now
            r["updated_at"] = now
            created_records.append(_enrich_attendance(store, r))
        else:
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                "student_id": rec.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": rec.status,
                "marked_at": now,
                "last_modified_at": now,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance_records"][record_id] = record
            created_records.append(_enrich_attendance(store, record))

    return {"created_count": len(created_records), "records": created_records}


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    return _enrich_attendance(store, record)


def get_attendance_records(
    store: dict[str, Any],
    class_id: str,
    date: date = None,
    date_from: date = None,
    date_to: date = None,
    student_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = [
        r for r in store["attendance_records"].values() if r["class_id"] == class_id
    ]

    if date:
        items = [i for i in items if i["date"] == date]
    else:
        if date_from:
            items = [i for i in items if i["date"] >= date_from]
        if date_to:
            items = [i for i in items if i["date"] <= date_to]

    if student_id:
        items = [i for i in items if i["student_id"] == student_id]

    if status:
        items = [i for i in items if i["status"] == status]

    items.sort(key=lambda i: (i.get("date"), i.get("student_id")))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    enriched = [_enrich_attendance(store, r) for r in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_attendance_record(
    store: dict[str, Any], attendance_id: str, data: AttendanceUpdate
) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    record["status"] = data.status
    now = datetime.utcnow()
    record["last_modified_at"] = now
    record["updated_at"] = now
    return _enrich_attendance(store, record)


def get_attendance_summary(
    store: dict[str, Any],
    class_id: str = None,
    date_from: date = None,
    date_to: date = None,
) -> dict:
    if class_id:
        classes = [store["classes"].get(class_id)]
        classes = [c for c in classes if c and c.get("status") == "active"]
    else:
        classes = [c for c in store["classes"].values() if c.get("status") == "active"]

    summaries = []
    for cls in classes:
        cid = cls["id"]

        student_count = sum(
            1
            for e in store["student_class_enrollments"].values()
            if e["class_id"] == cid
        )

        records = [
            r
            for r in store["attendance_records"].values()
            if r["class_id"] == cid
            and (date_from is None or r["date"] >= date_from)
            and (date_to is None or r["date"] <= date_to)
        ]

        unique_dates = set(r["date"] for r in records)
        total_school_days = len(unique_dates)
        total_present = sum(1 for r in records if r["status"] == "present")
        total_absent = sum(1 for r in records if r["status"] == "absent")

        total_records = total_present + total_absent
        attendance_rate = (
            round((total_present / total_records) * 100, 2)
            if total_records > 0
            else 0.0
        )

        summaries.append(
            {
                "class_id": cid,
                "class_name": cls["name"],
                "total_students": student_count,
                "total_school_days": total_school_days,
                "total_present": total_present,
                "total_absent": total_absent,
                "attendance_rate": attendance_rate,
            }
        )

    return {"summaries": summaries, "date_from": date_from, "date_to": date_to}


def _enrich_attendance(store: dict[str, Any], record: dict) -> dict:
    student = store["students"].get(record["student_id"], {})
    cls = store["classes"].get(record["class_id"], {})
    return {
        **record,
        "student_first_name": student.get("first_name"),
        "student_last_name": student.get("last_name"),
        "class_name": cls.get("name"),
    }


# ==================== DASHBOARD FUNCTIONS ====================
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    total_students = sum(
        1
        for s in store["students"].values()
        if s.get("enrollment_status") == "enrolled"
    )
    total_teachers = sum(
        1 for t in store["teachers"].values() if t.get("status") == "active"
    )
    total_classes = sum(
        1 for c in store["classes"].values() if c.get("status") == "active"
    )

    today = date.today()
    today_records = [
        r for r in store["attendance_records"].values() if r["date"] == today
    ]

    today_present = sum(1 for r in today_records if r["status"] == "present")
    today_total = len(today_records)
    today_attendance_rate = (
        round((today_present / today_total) * 100, 2) if today_total > 0 else None
    )

    active_classes = [
        c for c in store["classes"].values() if c.get("status") == "active"
    ]
    classes_marked = set()
    for r in today_records:
        classes_marked.add(r["class_id"])

    classes_marked_today = len(
        [c for c in active_classes if c["id"] in classes_marked]
    )
    classes_pending_today = len(active_classes) - classes_marked_today

    return {
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_classes": total_classes,
        "today_attendance_rate": today_attendance_rate,
        "classes_marked_today": classes_marked_today,
        "classes_pending_today": classes_pending_today,
    }


def get_today_attendance_status(store: dict[str, Any]) -> dict:
    today = date.today()
    active_classes = [
        c for c in store["classes"].values() if c.get("status") == "active"
    ]

    class_statuses = []
    for cls in active_classes:
        cid = cls["id"]

        student_count = sum(
            1
            for e in store["student_class_enrollments"].values()
            if e["class_id"] == cid
        )

        today_records = [
            r
            for r in store["attendance_records"].values()
            if r["class_id"] == cid and r["date"] == today
        ]

        marked_count = len(today_records)
        present_count = sum(1 for r in today_records if r["status"] == "present")
        absent_count = sum(1 for r in today_records if r["status"] == "absent")
        is_complete = marked_count >= student_count and student_count > 0

        class_statuses.append(
            {
                "class_id": cid,
                "class_name": cls["name"],
                "grade_level": cls["grade_level"],
                "student_count": student_count,
                "marked_count": marked_count,
                "is_complete": is_complete,
                "present_count": present_count,
                "absent_count": absent_count,
            }
        )

    return {"date": today, "classes": class_statuses}


# ==================== SEED DATA ====================
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["classes"]:
        return

    from src.schemas import (
        ClassCreate,
        StudentCreate,
        TeacherCreate,
        AttendanceCreate,
    )
    from datetime import timedelta

    today = date.today()

    # Create teachers
    teacher1 = create_teacher(
        store,
        TeacherCreate(
            first_name="Sarah", last_name="Johnson", email="s.johnson@school.edu"
        ),
    )
    teacher2 = create_teacher(
        store,
        TeacherCreate(
            first_name="Michael", last_name="Chen", email="m.chen@school.edu"
        ),
    )
    teacher3 = create_teacher(
        store,
        TeacherCreate(
            first_name="Emily", last_name="Davis", email="e.davis@school.edu"
        ),
    )

    # Create classes
    class1 = create_class(
        store,
        ClassCreate(name="Math 101", grade_level="Grade 5", academic_year="2024-2025"),
    )
    class2 = create_class(
        store,
        ClassCreate(
            name="English Literature", grade_level="Grade 5", academic_year="2024-2025"
        ),
    )
    class3 = create_class(
        store,
        ClassCreate(
            name="Science Basics", grade_level="Grade 6", academic_year="2024-2025"
        ),
    )

    # Create students
    students_data = [
        ("Emma", "Wilson", "Grade 5"),
        ("James", "Brown", "Grade 5"),
        ("Olivia", "Taylor", "Grade 5"),
        ("Liam", "Anderson", "Grade 5"),
        ("Sophia", "Thomas", "Grade 6"),
        ("Noah", "Jackson", "Grade 6"),
        ("Ava", "White", "Grade 6"),
        ("Mason", "Harris", "Grade 6"),
    ]

    students = []
    for fn, ln, gl in students_data:
        s = create_student(
            store,
            StudentCreate(
                first_name=fn,
                last_name=ln,
                grade_level=gl,
                enrollment_date=today - timedelta(days=90),
            ),
        )
        students.append(s)

    # Assign teachers to classes
    assign_teacher_to_class(store, teacher1["id"], class1["id"])
    assign_teacher_to_class(store, teacher2["id"], class2["id"])
    assign_teacher_to_class(store, teacher3["id"], class3["id"])
    assign_teacher_to_class(store, teacher1["id"], class2["id"])

    # Enroll students in classes
    for s in students[:4]:
        assign_student_to_class(store, s["id"], class1["id"])
        assign_student_to_class(store, s["id"], class2["id"])

    for s in students[4:]:
        assign_student_to_class(store, s["id"], class3["id"])

    # Create some attendance records
    yesterday = today - timedelta(days=1)

    for s in students[:4]:
        create_attendance_record(
            store,
            AttendanceCreate(
                student_id=s["id"],
                class_id=class1["id"],
                date=yesterday,
                status="present" if students.index(s) < 3 else "absent",
            ),
        )

    for s in students[4:]:
        create_attendance_record(
            store,
            AttendanceCreate(
                student_id=s["id"],
                class_id=class3["id"],
                date=yesterday,
                status="present",
            ),
        )