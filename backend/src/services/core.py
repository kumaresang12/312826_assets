"""In-memory data store with seed data and index structures."""

import hashlib
import uuid
from datetime import date, datetime, timedelta
from typing import Any

# Primary data stores
_store: dict[str, dict[str, Any]] = {
    "users": {},
    "students": {},
    "teachers": {},
    "parents": {},
    "classes": {},
    "sections": {},
    "subjects": {},
    "attendance": {},
    "attendance_records": {},
    "leave_requests": {},
    "holidays": {},
    "timetable_entries": {},
    "period_config": {},
    "audit_logs": {},
    "sessions": {},
    "password_reset_tokens": {},
    "subject_assignments": {},  # {class_id-section_id-subject_id: teacher_id}
}

# Index structures for efficient queries
_indexes: dict[str, dict[str, list[str]]] = {
    "students_by_class": {},
    "students_by_section": {},
    "attendance_by_date": {},
    "attendance_by_student": {},
    "attendance_by_class_date": {},
    "timetable_by_class": {},
    "timetable_by_teacher": {},
    "leave_by_student": {},
    "children_by_parent": {},
    "teachers_by_subject": {},
}


def _hash_password(password: str) -> str:
    """Simple password hashing for demo purposes."""
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_id(prefix: str) -> str:
    """Generate a prefixed UUID."""
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def _add_to_index(index_name: str, key: str, value: str) -> None:
    """Add a value to an index."""
    if key not in _indexes[index_name]:
        _indexes[index_name][key] = []
    if value not in _indexes[index_name][key]:
        _indexes[index_name][key].append(value)


def _remove_from_index(index_name: str, key: str, value: str) -> None:
    """Remove a value from an index."""
    if key in _indexes[index_name] and value in _indexes[index_name][key]:
        _indexes[index_name][key].remove(value)


def _seed() -> None:
    """Seed initial data for demonstration."""
    if _store["users"]:
        return  # Already seeded

    now = datetime.utcnow()
    today = date.today()
    
    # =================== Users ===================
    users = [
        {
            "id": "usr_admin_001",
            "email": "admin@school.edu",
            "password_hash": _hash_password("admin123"),
            "name": "System Administrator",
            "role": "admin",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_teacher_001",
            "email": "john.smith@school.edu",
            "password_hash": _hash_password("teacher123"),
            "name": "John Smith",
            "role": "teacher",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_teacher_002",
            "email": "sarah.johnson@school.edu",
            "password_hash": _hash_password("teacher123"),
            "name": "Sarah Johnson",
            "role": "teacher",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_teacher_003",
            "email": "michael.chen@school.edu",
            "password_hash": _hash_password("teacher123"),
            "name": "Michael Chen",
            "role": "teacher",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_student_001",
            "email": "alice.johnson@school.edu",
            "password_hash": _hash_password("student123"),
            "name": "Alice Johnson",
            "role": "student",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_student_002",
            "email": "bob.williams@school.edu",
            "password_hash": _hash_password("student123"),
            "name": "Bob Williams",
            "role": "student",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_student_003",
            "email": "charlie.brown@school.edu",
            "password_hash": _hash_password("student123"),
            "name": "Charlie Brown",
            "role": "student",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_student_004",
            "email": "diana.davis@school.edu",
            "password_hash": _hash_password("student123"),
            "name": "Diana Davis",
            "role": "student",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_student_005",
            "email": "emma.wilson@school.edu",
            "password_hash": _hash_password("student123"),
            "name": "Emma Wilson",
            "role": "student",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_parent_001",
            "email": "robert.johnson@email.com",
            "password_hash": _hash_password("parent123"),
            "name": "Robert Johnson",
            "role": "parent",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "usr_parent_002",
            "email": "jennifer.williams@email.com",
            "password_hash": _hash_password("parent123"),
            "name": "Jennifer Williams",
            "role": "parent",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
    ]
    for user in users:
        _store["users"][user["id"]] = user

    # =================== Classes ===================
    classes = [
        {"id": "cls_001", "name": "Class 10", "academic_year": "2024-2025", "status": "active"},
        {"id": "cls_002", "name": "Class 9", "academic_year": "2024-2025", "status": "active"},
        {"id": "cls_003", "name": "Class 8", "academic_year": "2024-2025", "status": "active"},
    ]
    for cls in classes:
        _store["classes"][cls["id"]] = cls

    # =================== Sections ===================
    sections = [
        {"id": "sec_001", "class_id": "cls_001", "name": "A", "capacity": 40, "class_teacher_id": "tch_001"},
        {"id": "sec_002", "class_id": "cls_001", "name": "B", "capacity": 40, "class_teacher_id": "tch_002"},
        {"id": "sec_003", "class_id": "cls_002", "name": "A", "capacity": 40, "class_teacher_id": "tch_003"},
        {"id": "sec_004", "class_id": "cls_002", "name": "B", "capacity": 40, "class_teacher_id": None},
        {"id": "sec_005", "class_id": "cls_003", "name": "A", "capacity": 40, "class_teacher_id": None},
    ]
    for sec in sections:
        _store["sections"][sec["id"]] = sec

    # =================== Teachers ===================
    teachers = [
        {
            "id": "tch_001",
            "user_id": "usr_teacher_001",
            "name": "John Smith",
            "email": "john.smith@school.edu",
            "phone": "+1-555-0101",
            "department": "Mathematics",
            "status": "active",
            "assigned_classes": ["cls_001", "cls_002"],
            "assigned_subjects": ["sub_001"],
        },
        {
            "id": "tch_002",
            "user_id": "usr_teacher_002",
            "name": "Sarah Johnson",
            "email": "sarah.johnson@school.edu",
            "phone": "+1-555-0102",
            "department": "Science",
            "status": "active",
            "assigned_classes": ["cls_001", "cls_002"],
            "assigned_subjects": ["sub_002", "sub_003"],
        },
        {
            "id": "tch_003",
            "user_id": "usr_teacher_003",
            "name": "Michael Chen",
            "email": "michael.chen@school.edu",
            "phone": "+1-555-0103",
            "department": "English",
            "status": "active",
            "assigned_classes": ["cls_001", "cls_002", "cls_003"],
            "assigned_subjects": ["sub_004"],
        },
    ]
    for teacher in teachers:
        _store["teachers"][teacher["id"]] = teacher

    # =================== Students ===================
    students = [
        {
            "id": "stu_001",
            "user_id": "usr_student_001",
            "admission_number": "2024001",
            "roll_number": "01",
            "name": "Alice Johnson",
            "class_id": "cls_001",
            "section_id": "sec_001",
            "gender": "female",
            "dob": "2008-05-15",
            "parent_name": "Robert Johnson",
            "parent_contact": "+1-555-0201",
            "email": "alice.johnson@school.edu",
            "status": "active",
            "created_at": now,
        },
        {
            "id": "stu_002",
            "user_id": "usr_student_002",
            "admission_number": "2024002",
            "roll_number": "02",
            "name": "Bob Williams",
            "class_id": "cls_001",
            "section_id": "sec_001",
            "gender": "male",
            "dob": "2008-08-22",
            "parent_name": "Jennifer Williams",
            "parent_contact": "+1-555-0202",
            "email": "bob.williams@school.edu",
            "status": "active",
            "created_at": now,
        },
        {
            "id": "stu_003",
            "user_id": "usr_student_003",
            "admission_number": "2024003",
            "roll_number": "03",
            "name": "Charlie Brown",
            "class_id": "cls_001",
            "section_id": "sec_001",
            "gender": "male",
            "dob": "2008-03-10",
            "parent_name": "Patricia Brown",
            "parent_contact": "+1-555-0203",
            "email": "charlie.brown@school.edu",
            "status": "active",
            "created_at": now,
        },
        {
            "id": "stu_004",
            "user_id": "usr_student_004",
            "admission_number": "2024004",
            "roll_number": "04",
            "name": "Diana Davis",
            "class_id": "cls_001",
            "section_id": "sec_002",
            "gender": "female",
            "dob": "2008-11-05",
            "parent_name": "David Davis",
            "parent_contact": "+1-555-0204",
            "email": "diana.davis@school.edu",
            "status": "active",
            "created_at": now,
        },
        {
            "id": "stu_005",
            "user_id": "usr_student_005",
            "admission_number": "2024005",
            "roll_number": "05",
            "name": "Emma Wilson",
            "class_id": "cls_002",
            "section_id": "sec_003",
            "gender": "female",
            "dob": "2009-02-14",
            "parent_name": "William Wilson",
            "parent_contact": "+1-555-0205",
            "email": "emma.wilson@school.edu",
            "status": "active",
            "created_at": now,
        },
    ]
    for student in students:
        _store["students"][student["id"]] = student
        _add_to_index("students_by_class", student["class_id"], student["id"])
        _add_to_index("students_by_section", student["section_id"], student["id"])

    # =================== Parents ===================
    parents = [
        {
            "id": "par_001",
            "user_id": "usr_parent_001",
            "name": "Robert Johnson",
            "email": "robert.johnson@email.com",
            "phone": "+1-555-0201",
            "relationship": "Father",
            "status": "active",
            "children_ids": ["stu_001"],
        },
        {
            "id": "par_002",
            "user_id": "usr_parent_002",
            "name": "Jennifer Williams",
            "email": "jennifer.williams@email.com",
            "phone": "+1-555-0202",
            "relationship": "Mother",
            "status": "active",
            "children_ids": ["stu_002"],
        },
    ]
    for parent in parents:
        _store["parents"][parent["id"]] = parent
        for child_id in parent["children_ids"]:
            _add_to_index("children_by_parent", parent["id"], child_id)

    # =================== Subjects ===================
    subjects = [
        {"id": "sub_001", "name": "Mathematics", "code": "MATH101", "description": "Advanced Mathematics", "weekly_periods": 6},
        {"id": "sub_002", "name": "Physics", "code": "PHY101", "description": "Physics with Lab", "weekly_periods": 5},
        {"id": "sub_003", "name": "Chemistry", "code": "CHEM101", "description": "Chemistry with Lab", "weekly_periods": 5},
        {"id": "sub_004", "name": "English", "code": "ENG101", "description": "English Language & Literature", "weekly_periods": 5},
        {"id": "sub_005", "name": "History", "code": "HIST101", "description": "World History", "weekly_periods": 3},
    ]
    for subject in subjects:
        _store["subjects"][subject["id"]] = subject

    # Subject assignments (class_id-section_id-subject_id -> teacher_id)
    _store["subject_assignments"] = {
        "cls_001-sec_001-sub_001": "tch_001",
        "cls_001-sec_002-sub_001": "tch_001",
        "cls_001-sec_001-sub_002": "tch_002",
        "cls_001-sec_002-sub_002": "tch_002",
        "cls_001-sec_001-sub_004": "tch_003",
        "cls_001-sec_002-sub_004": "tch_003",
        "cls_002-sec_003-sub_001": "tch_001",
        "cls_002-sec_003-sub_004": "tch_003",
    }

    # =================== Holidays ===================
    holidays = [
        {
            "id": "hol_001",
            "name": "Independence Day",
            "holiday_type": "national",
            "start_date": "2024-07-04",
            "end_date": "2024-07-04",
            "description": "National Independence Day",
            "affects_classes": None,
        },
        {
            "id": "hol_002",
            "name": "Winter Break",
            "holiday_type": "school",
            "start_date": "2024-12-23",
            "end_date": "2025-01-03",
            "description": "Winter holiday break",
            "affects_classes": None,
        },
        {
            "id": "hol_003",
            "name": "Spring Break",
            "holiday_type": "school",
            "start_date": "2025-03-17",
            "end_date": "2025-03-21",
            "description": "Spring holiday break",
            "affects_classes": None,
        },
    ]
    for holiday in holidays:
        _store["holidays"][holiday["id"]] = holiday

    # =================== Period Config ===================
    period_configs = [
        {"id": "prd_001", "period_number": 1, "start_time": "08:00", "end_time": "08:45", "period_type": "class"},
        {"id": "prd_002", "period_number": 2, "start_time": "08:45", "end_time": "09:30", "period_type": "class"},
        {"id": "prd_003", "period_number": 3, "start_time": "09:30", "end_time": "09:45", "period_type": "break"},
        {"id": "prd_004", "period_number": 4, "start_time": "09:45", "end_time": "10:30", "period_type": "class"},
        {"id": "prd_005", "period_number": 5, "start_time": "10:30", "end_time": "11:15", "period_type": "class"},
        {"id": "prd_006", "period_number": 6, "start_time": "11:15", "end_time": "12:00", "period_type": "class"},
        {"id": "prd_007", "period_number": 7, "start_time": "12:00", "end_time": "12:45", "period_type": "lunch"},
        {"id": "prd_008", "period_number": 8, "start_time": "12:45", "end_time": "13:30", "period_type": "class"},
        {"id": "prd_009", "period_number": 9, "start_time": "13:30", "end_time": "14:15", "period_type": "class"},
    ]
    for config in period_configs:
        _store["period_config"][config["id"]] = config

    # =================== Timetable Entries ===================
    timetable_entries = [
        # Class 10-A Monday
        {"id": "tt_001", "class_id": "cls_001", "section_id": "sec_001", "subject_id": "sub_001", "teacher_id": "tch_001", "day_of_week": "monday", "period_number": 1},
        {"id": "tt_002", "class_id": "cls_001", "section_id": "sec_001", "subject_id": "sub_002", "teacher_id": "tch_002", "day_of_week": "monday", "period_number": 2},
        {"id": "tt_003", "class_id": "cls_001", "section_id": "sec_001", "subject_id": "sub_004", "teacher_id": "tch_003", "day_of_week": "monday", "period_number": 4},
        {"id": "tt_004", "class_id": "cls_001", "section_id": "sec_001", "subject_id": "sub_001", "teacher_id": "tch_001", "day_of_week": "monday", "period_number": 5},
        # Class 10-A Tuesday
        {"id": "tt_005", "class_id": "cls_001", "section_id": "sec_001", "subject_id": "sub_002", "teacher_id": "tch_002", "day_of_week": "tuesday", "period_number": 1},
        {"id": "tt_006", "class_id": "cls_001", "section_id": "sec_001", "subject_id": "sub_004", "teacher_id": "tch_003", "day_of_week": "tuesday", "period_number": 2},
        {"id": "tt_007", "class_id": "cls_001", "section_id": "sec_001", "subject_id": "sub_001", "teacher_id": "tch_001", "day_of_week": "tuesday", "period_number": 4},
        # Class 10-B Monday
        {"id": "tt_008", "class_id": "cls_001", "section_id": "sec_002", "subject_id": "sub_004", "teacher_id": "tch_003", "day_of_week": "monday", "period_number": 1},
        {"id": "tt_009", "class_id": "cls_001", "section_id": "sec_002", "subject_id": "sub_001", "teacher_id": "tch_001", "day_of_week": "monday", "period_number": 2},
        {"id": "tt_010", "class_id": "cls_001", "section_id": "sec_002", "subject_id": "sub_002", "teacher_id": "tch_002", "day_of_week": "monday", "period_number": 4},
    ]
    for entry in timetable_entries:
        _store["timetable_entries"][entry["id"]] = entry
        _add_to_index("timetable_by_class", f"{entry['class_id']}-{entry['section_id']}", entry["id"])
        _add_to_index("timetable_by_teacher", entry["teacher_id"], entry["id"])

    # =================== Sample Attendance Data ===================
    # Create attendance for past few days
    for day_offset in range(7, 0, -1):
        att_date = today - timedelta(days=day_offset)
        if att_date.weekday() >= 5:  # Skip weekends
            continue
        
        att_id = f"att_{day_offset:03d}"
        attendance = {
            "id": att_id,
            "class_id": "cls_001",
            "section_id": "sec_001",
            "subject_id": "sub_001",
            "date": att_date.isoformat(),
            "submitted_by": "tch_001",
            "submitted_at": datetime.combine(att_date, datetime.min.time()),
            "is_locked": True,
            "is_draft": False,
        }
        _store["attendance"][att_id] = attendance
        _add_to_index("attendance_by_date", att_date.isoformat(), att_id)
        _add_to_index("attendance_by_class_date", f"cls_001-sec_001-{att_date.isoformat()}", att_id)

        # Create records for students
        statuses = ["present", "present", "present", "absent", "late"]
        for idx, stu_id in enumerate(["stu_001", "stu_002", "stu_003"]):
            rec_id = f"rec_{day_offset:03d}_{idx:02d}"
            status = statuses[idx % len(statuses)]
            record = {
                "id": rec_id,
                "attendance_id": att_id,
                "student_id": stu_id,
                "status": status,
                "arrival_time": "08:15" if status == "late" else None,
                "remarks": None,
            }
            _store["attendance_records"][rec_id] = record
            _add_to_index("attendance_by_student", stu_id, rec_id)

    # =================== Sample Leave Requests ===================
    leave_requests = [
        {
            "id": "lv_001",
            "student_id": "stu_001",
            "applicant_id": "usr_student_001",
            "leave_type": "sick",
            "start_date": (today + timedelta(days=2)).isoformat(),
            "end_date": (today + timedelta(days=3)).isoformat(),
            "reason": "Doctor appointment and recovery",
            "supporting_document_url": None,
            "status": "pending",
            "reviewed_by": None,
            "reviewed_at": None,
            "rejection_reason": None,
            "created_at": now,
        },
        {
            "id": "lv_002",
            "student_id": "stu_002",
            "applicant_id": "usr_parent_002",
            "leave_type": "family",
            "start_date": (today - timedelta(days=5)).isoformat(),
            "end_date": (today - timedelta(days=4)).isoformat(),
            "reason": "Family function",
            "supporting_document_url": None,
            "status": "approved",
            "reviewed_by": "tch_001",
            "reviewed_at": now - timedelta(days=6),
            "rejection_reason": None,
            "created_at": now - timedelta(days=7),
        },
    ]
    for leave in leave_requests:
        _store["leave_requests"][leave["id"]] = leave
        _add_to_index("leave_by_student", leave["student_id"], leave["id"])


# Initialize seed data on module load
_seed()
