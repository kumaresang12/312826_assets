"""In-memory store and CRUD operations for SRAMS."""
import uuid
from datetime import datetime
from typing import Any, Optional

# In-memory database store
_store: dict[str, dict[str, Any]] = {
    "students": {},
    "teachers": {},
    "classes": {},
    "sections": {},
    "subjects": {},
    "attendance": {},
    "leaves": {},
}


def _now() -> datetime:
    """Return current UTC datetime."""
    return datetime.utcnow()


def _uuid() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


# === Generic CRUD helpers ===
def get_all(collection: str) -> list[dict[str, Any]]:
    """Get all items from a collection."""
    return list(_store[collection].values())


def get_by_id(collection: str, item_id: str) -> Optional[dict[str, Any]]:
    """Get single item by ID."""
    return _store[collection].get(item_id)


def create_item(collection: str, data: dict[str, Any]) -> dict[str, Any]:
    """Create a new item in collection."""
    item_id = _uuid()
    now = _now()
    item = {
        "id": item_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    _store[collection][item_id] = item
    return item


def update_item(
    collection: str, item_id: str, data: dict[str, Any]
) -> Optional[dict[str, Any]]:
    """Update an existing item."""
    if item_id not in _store[collection]:
        return None
    item = _store[collection][item_id]
    for key, value in data.items():
        if value is not None:
            item[key] = value
    item["updated_at"] = _now()
    return item


def delete_item(collection: str, item_id: str) -> bool:
    """Delete an item from collection."""
    if item_id not in _store[collection]:
        return False
    del _store[collection][item_id]
    return True


def filter_items(
    collection: str, filters: dict[str, Any]
) -> list[dict[str, Any]]:
    """Filter items by matching field values."""
    items = get_all(collection)
    result = []
    for item in items:
        match = True
        for key, value in filters.items():
            if value is not None and item.get(key) != value:
                match = False
                break
        if match:
            result.append(item)
    return result


# === Seed Data ===
def _seed() -> None:
    """Seed the database with initial data if empty."""
    if _store["classes"]:
        return  # Already seeded

    # Seed classes
    classes_data = [
        {"name": "Grade 9", "code": "G9"},
        {"name": "Grade 10", "code": "G10"},
        {"name": "Grade 11", "code": "G11"},
        {"name": "Grade 12", "code": "G12"},
    ]
    class_id_map = {}
    for cls in classes_data:
        item = create_item("classes", cls)
        class_id_map[cls["code"]] = item["id"]

    # Seed subjects
    subjects_data = [
        {"name": "Mathematics", "code": "MATH"},
        {"name": "Physics", "code": "PHY"},
        {"name": "Chemistry", "code": "CHEM"},
        {"name": "English", "code": "ENG"},
        {"name": "Biology", "code": "BIO"},
        {"name": "History", "code": "HIST"},
    ]
    subject_id_map = {}
    for subj in subjects_data:
        item = create_item("subjects", subj)
        subject_id_map[subj["code"]] = item["id"]

    # Seed sections for Grade 10 and 11
    sections_data = [
        {"name": "A", "class_id": class_id_map["G10"]},
        {"name": "B", "class_id": class_id_map["G10"]},
        {"name": "C", "class_id": class_id_map["G10"]},
        {"name": "A", "class_id": class_id_map["G11"]},
        {"name": "B", "class_id": class_id_map["G11"]},
    ]
    section_id_map = {}
    for sec in sections_data:
        item = create_item("sections", sec)
        class_code = [k for k, v in class_id_map.items() if v == sec["class_id"]][0]
        section_id_map[f"{class_code}-{sec['name']}"] = item["id"]

    # Seed teachers
    teachers_data = [
        {
            "employee_id": "T001",
            "first_name": "Anita",
            "last_name": "Desai",
            "email": "anita.desai@school.edu",
            "phone": "+91-9876543210",
            "department": "Science",
            "subject_ids": [subject_id_map["MATH"], subject_id_map["PHY"]],
        },
        {
            "employee_id": "T002",
            "first_name": "Rajesh",
            "last_name": "Kumar",
            "email": "rajesh.kumar@school.edu",
            "phone": "+91-9876543211",
            "department": "Science",
            "subject_ids": [subject_id_map["CHEM"], subject_id_map["BIO"]],
        },
        {
            "employee_id": "T003",
            "first_name": "Priya",
            "last_name": "Sharma",
            "email": "priya.sharma@school.edu",
            "phone": "+91-9876543212",
            "department": "Humanities",
            "subject_ids": [subject_id_map["ENG"], subject_id_map["HIST"]],
        },
    ]
    teacher_id_map = {}
    for teacher in teachers_data:
        item = create_item("teachers", teacher)
        teacher_id_map[teacher["employee_id"]] = item["id"]

    # Seed students
    students_data = [
        {
            "admission_number": "2024001",
            "first_name": "Arjun",
            "last_name": "Patel",
            "email": "arjun.patel@school.edu",
            "phone": "+91-9123456701",
            "class_id": class_id_map["G10"],
            "section_id": section_id_map["G10-A"],
            "guardian_name": "Meena Patel",
            "guardian_phone": "+91-9876543001",
        },
        {
            "admission_number": "2024002",
            "first_name": "Sneha",
            "last_name": "Reddy",
            "email": "sneha.reddy@school.edu",
            "phone": "+91-9123456702",
            "class_id": class_id_map["G10"],
            "section_id": section_id_map["G10-A"],
            "guardian_name": "Ramesh Reddy",
            "guardian_phone": "+91-9876543002",
        },
        {
            "admission_number": "2024003",
            "first_name": "Vikram",
            "last_name": "Singh",
            "email": "vikram.singh@school.edu",
            "phone": "+91-9123456703",
            "class_id": class_id_map["G10"],
            "section_id": section_id_map["G10-B"],
            "guardian_name": "Harpreet Singh",
            "guardian_phone": "+91-9876543003",
        },
        {
            "admission_number": "2024004",
            "first_name": "Kavya",
            "last_name": "Nair",
            "email": "kavya.nair@school.edu",
            "phone": "+91-9123456704",
            "class_id": class_id_map["G11"],
            "section_id": section_id_map["G11-A"],
            "guardian_name": "Suresh Nair",
            "guardian_phone": "+91-9876543004",
        },
        {
            "admission_number": "2024005",
            "first_name": "Rohan",
            "last_name": "Gupta",
            "email": "rohan.gupta@school.edu",
            "phone": "+91-9123456705",
            "class_id": class_id_map["G11"],
            "section_id": section_id_map["G11-A"],
            "guardian_name": "Anita Gupta",
            "guardian_phone": "+91-9876543005",
        },
    ]
    student_id_map = {}
    for student in students_data:
        item = create_item("students", student)
        student_id_map[student["admission_number"]] = item["id"]

    # Seed some attendance records
    from datetime import date, timedelta

    today = date.today()
    statuses = ["P", "P", "P", "A", "L"]  # Mostly present
    for i, (admission, student_id) in enumerate(student_id_map.items()):
        student = get_by_id("students", student_id)
        if student:
            for day_offset in range(5):
                attendance_date = today - timedelta(days=day_offset + 1)
                status_idx = (i + day_offset) % len(statuses)
                create_item(
                    "attendance",
                    {
                        "student_id": student_id,
                        "subject_id": subject_id_map["MATH"],
                        "class_id": student["class_id"],
                        "section_id": student["section_id"],
                        "date": attendance_date,
                        "status": statuses[status_idx],
                        "remarks": None,
                        "marked_by": teacher_id_map["T001"],
                    },
                )

    # Seed a leave request
    create_item(
        "leaves",
        {
            "student_id": list(student_id_map.values())[0],
            "leave_type": "sick",
            "start_date": today + timedelta(days=1),
            "end_date": today + timedelta(days=3),
            "reason": "Fever and cold",
            "status": "pending",
            "reviewer_remarks": None,
        },
    )


# Run seed on module import
_seed()
