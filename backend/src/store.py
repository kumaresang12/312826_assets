from datetime import datetime, timezone, date
from typing import Dict, List, Any
import uuid
import hashlib


def generate_id() -> str:
    return str(uuid.uuid4())


def generate_student_id(counter: int) -> str:
    return f"STU-2024-{counter:04d}"


def generate_teacher_id(counter: int) -> str:
    return f"TCH-2024-{counter:04d}"


# Simple password hash for seed data (will be replaced by proper bcrypt at runtime)
# This is a placeholder that will work with our auth module
_SEED_PASSWORD_HASH = None


def get_seed_password_hash():
    """Get or create the seed password hash lazily."""
    global _SEED_PASSWORD_HASH
    if _SEED_PASSWORD_HASH is None:
        try:
            from passlib.context import CryptContext
            pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
            _SEED_PASSWORD_HASH = pwd_context.hash("admin123")
        except Exception:
            # Fallback for tests - this won't actually work for auth
            _SEED_PASSWORD_HASH = "$2b$12$dummy"
    return _SEED_PASSWORD_HASH


# In-memory store structure
store: Dict[str, Dict[str, Any]] = {
    "users": {},
    "students": {},
    "teachers": {},
    "classes": {},
    "sections": {},
    "subjects": {},
    "class_subjects": {},
    "teacher_assignments": {},
    "attendance": {},
    "attendance_audits": {},
    "attendance_drafts": {},
    "timetables": {},
    "leaves": {},
    "holidays": {},
    "calendar_events": {},
    "notifications": {},
    "parents": {},
    "student_parents": {},
    "audit_logs": {},
    "settings": {},
    "counters": {
        "student": 0,
        "teacher": 0,
    },
    "sessions": {},
}


def seed_data():
    """Initialize the store with seed data."""
    now = datetime.now(timezone.utc)
    now_str = now.isoformat()
    today = date.today().isoformat()
    
    password_hash = get_seed_password_hash()

    # Clear existing data
    for key in store:
        if key != "counters":
            store[key] = {}
    store["counters"] = {"student": 0, "teacher": 0}

    # Admin user - password: admin123
    admin_id = generate_id()
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "admin@school.com",
        "password_hash": password_hash,
        "role": "ADMIN",
        "reference_id": None,
        "is_active": True,
        "last_login": None,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now_str,
        "updated_at": now_str,
    }

    # Create classes
    class_10_id = generate_id()
    store["classes"][class_10_id] = {
        "id": class_10_id,
        "name": "Grade 10",
        "academic_year": "2024-25",
        "status": "ACTIVE",
        "created_at": now_str,
        "updated_at": now_str,
    }

    class_9_id = generate_id()
    store["classes"][class_9_id] = {
        "id": class_9_id,
        "name": "Grade 9",
        "academic_year": "2024-25",
        "status": "ACTIVE",
        "created_at": now_str,
        "updated_at": now_str,
    }

    class_8_id = generate_id()
    store["classes"][class_8_id] = {
        "id": class_8_id,
        "name": "Grade 8",
        "academic_year": "2024-25",
        "status": "ACTIVE",
        "created_at": now_str,
        "updated_at": now_str,
    }

    # Create sections for Grade 10
    section_10a_id = generate_id()
    store["sections"][section_10a_id] = {
        "id": section_10a_id,
        "class_id": class_10_id,
        "name": "A",
        "class_teacher_id": None,
        "created_at": now_str,
        "updated_at": now_str,
    }

    section_10b_id = generate_id()
    store["sections"][section_10b_id] = {
        "id": section_10b_id,
        "class_id": class_10_id,
        "name": "B",
        "class_teacher_id": None,
        "created_at": now_str,
        "updated_at": now_str,
    }

    # Create sections for Grade 9
    section_9a_id = generate_id()
    store["sections"][section_9a_id] = {
        "id": section_9a_id,
        "class_id": class_9_id,
        "name": "A",
        "class_teacher_id": None,
        "created_at": now_str,
        "updated_at": now_str,
    }

    # Create sections for Grade 8
    section_8a_id = generate_id()
    store["sections"][section_8a_id] = {
        "id": section_8a_id,
        "class_id": class_8_id,
        "name": "A",
        "class_teacher_id": None,
        "created_at": now_str,
        "updated_at": now_str,
    }

    # Create subjects
    math_id = generate_id()
    store["subjects"][math_id] = {
        "id": math_id,
        "name": "Mathematics",
        "code": "MATH",
        "description": "Core mathematics curriculum",
        "weekly_periods": 6,
        "created_at": now_str,
        "updated_at": now_str,
    }

    science_id = generate_id()
    store["subjects"][science_id] = {
        "id": science_id,
        "name": "Science",
        "code": "SCI",
        "description": "General science curriculum",
        "weekly_periods": 5,
        "created_at": now_str,
        "updated_at": now_str,
    }

    english_id = generate_id()
    store["subjects"][english_id] = {
        "id": english_id,
        "name": "English",
        "code": "ENG",
        "description": "English language and literature",
        "weekly_periods": 5,
        "created_at": now_str,
        "updated_at": now_str,
    }

    history_id = generate_id()
    store["subjects"][history_id] = {
        "id": history_id,
        "name": "History",
        "code": "HIST",
        "description": "World and national history",
        "weekly_periods": 3,
        "created_at": now_str,
        "updated_at": now_str,
    }

    geography_id = generate_id()
    store["subjects"][geography_id] = {
        "id": geography_id,
        "name": "Geography",
        "code": "GEO",
        "description": "Physical and human geography",
        "weekly_periods": 3,
        "created_at": now_str,
        "updated_at": now_str,
    }

    # Create teachers - password: admin123 (same as admin for simplicity)
    teacher_names = [
        ("John", "Smith", "Mathematics", "M.Sc Mathematics"),
        ("Sarah", "Johnson", "Science", "Ph.D Physics"),
        ("Michael", "Williams", "English", "M.A English Literature"),
        ("Emily", "Brown", "History", "M.A History"),
        ("David", "Wilson", "Geography", "M.Sc Geography"),
    ]

    teacher_ids = []
    for i, (first_name, last_name, department, qualification) in enumerate(teacher_names, 1):
        store["counters"]["teacher"] += 1
        teacher_id = generate_id()
        teacher_ids.append(teacher_id)
        teacher_user_id = generate_id()

        store["teachers"][teacher_id] = {
            "id": teacher_id,
            "teacher_id": generate_teacher_id(store["counters"]["teacher"]),
            "first_name": first_name,
            "last_name": last_name,
            "email": f"{first_name.lower()}.{last_name.lower()}@school.com",
            "phone": f"987654321{i}",
            "department": department,
            "qualification": qualification,
            "joining_date": "2020-06-01",
            "status": "ACTIVE",
            "created_at": now_str,
            "updated_at": now_str,
        }

        store["users"][teacher_user_id] = {
            "id": teacher_user_id,
            "email": f"{first_name.lower()}.{last_name.lower()}@school.com",
            "password_hash": password_hash,
            "role": "TEACHER",
            "reference_id": teacher_id,
            "is_active": True,
            "last_login": None,
            "failed_login_attempts": 0,
            "locked_until": None,
            "created_at": now_str,
            "updated_at": now_str,
        }

    # Assign class teachers
    store["sections"][section_10a_id]["class_teacher_id"] = teacher_ids[0]
    store["sections"][section_10b_id]["class_teacher_id"] = teacher_ids[1]
    store["sections"][section_9a_id]["class_teacher_id"] = teacher_ids[2]
    store["sections"][section_8a_id]["class_teacher_id"] = teacher_ids[3]

    # Create students - password: admin123 (same for simplicity)
    student_names = [
        ("Aarav", "Sharma"), ("Priya", "Patel"), ("Arjun", "Singh"),
        ("Ananya", "Gupta"), ("Vihaan", "Kumar"), ("Diya", "Reddy"),
        ("Aditya", "Mehta"), ("Isha", "Joshi"), ("Reyansh", "Shah"),
        ("Kavya", "Verma"), ("Aryan", "Iyer"), ("Saanvi", "Rao"),
        ("Vivaan", "Nair"), ("Avni", "Menon"), ("Krishna", "Pillai"),
    ]

    section_assignments = [
        (section_10a_id, class_10_id, 5),
        (section_10b_id, class_10_id, 5),
        (section_9a_id, class_9_id, 3),
        (section_8a_id, class_8_id, 2),
    ]

    student_idx = 0
    for section_id, class_id, count in section_assignments:
        for roll in range(1, count + 1):
            if student_idx >= len(student_names):
                break
            first_name, last_name = student_names[student_idx]
            store["counters"]["student"] += 1
            student_id = generate_id()
            student_user_id = generate_id()

            store["students"][student_id] = {
                "id": student_id,
                "student_id": generate_student_id(store["counters"]["student"]),
                "admission_number": f"ADM-2024-{store['counters']['student']:03d}",
                "roll_number": str(roll),
                "first_name": first_name,
                "last_name": last_name,
                "photograph": None,
                "gender": "FEMALE" if student_idx % 2 == 1 else "MALE",
                "date_of_birth": f"2010-0{(student_idx % 9) + 1}-{(student_idx % 28) + 1:02d}",
                "class_id": class_id,
                "section_id": section_id,
                "father_name": f"{first_name}'s Father",
                "mother_name": f"{first_name}'s Mother",
                "parent_contact": f"98765{student_idx:05d}",
                "parent_email": f"parent.{first_name.lower()}@email.com",
                "address": f"{student_idx + 1} Education Street",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "emergency_contact": f"98766{student_idx:05d}",
                "academic_year": "2024-25",
                "admission_date": "2024-04-01",
                "previous_school": None,
                "status": "ACTIVE",
                "created_at": now_str,
                "updated_at": now_str,
            }

            store["users"][student_user_id] = {
                "id": student_user_id,
                "email": f"{first_name.lower()}.{last_name.lower()}@student.school.com",
                "password_hash": password_hash,
                "role": "STUDENT",
                "reference_id": student_id,
                "is_active": True,
                "last_login": None,
                "failed_login_attempts": 0,
                "locked_until": None,
                "created_at": now_str,
                "updated_at": now_str,
            }

            # Create parent user
            parent_user_id = generate_id()
            parent_id = generate_id()
            store["parents"][parent_id] = {
                "id": parent_id,
                "user_id": parent_user_id,
                "name": f"{first_name}'s Parent",
                "email": f"parent.{first_name.lower()}@email.com",
                "phone": f"98765{student_idx:05d}",
                "created_at": now_str,
                "updated_at": now_str,
            }

            store["users"][parent_user_id] = {
                "id": parent_user_id,
                "email": f"parent.{first_name.lower()}@email.com",
                "password_hash": password_hash,
                "role": "PARENT",
                "reference_id": parent_id,
                "is_active": True,
                "last_login": None,
                "failed_login_attempts": 0,
                "locked_until": None,
                "created_at": now_str,
                "updated_at": now_str,
            }

            # Link student to parent
            link_id = generate_id()
            store["student_parents"][link_id] = {
                "id": link_id,
                "student_id": student_id,
                "parent_id": parent_id,
                "relationship": "Parent",
                "created_at": now_str,
            }

            student_idx += 1

    # Create timetable entries
    subject_ids = [math_id, science_id, english_id, history_id, geography_id]
    periods = [
        ("08:00", "08:45"),
        ("08:45", "09:30"),
        ("09:45", "10:30"),
        ("10:30", "11:15"),
        ("11:30", "12:15"),
        ("12:15", "13:00"),
    ]

    for section_id, class_id, _ in section_assignments[:2]:  # Only for Grade 10
        for day in range(6):  # Monday to Saturday
            for period_num, (start, end) in enumerate(periods, 1):
                subject_id = subject_ids[(day + period_num) % len(subject_ids)]
                teacher_id = teacher_ids[(day + period_num) % len(teacher_ids)]
                timetable_id = generate_id()
                store["timetables"][timetable_id] = {
                    "id": timetable_id,
                    "class_id": class_id,
                    "section_id": section_id,
                    "subject_id": subject_id,
                    "teacher_id": teacher_id,
                    "day_of_week": day,
                    "period_number": period_num,
                    "start_time": start,
                    "end_time": end,
                    "created_at": now_str,
                    "updated_at": now_str,
                }

    # Create holidays
    holidays_data = [
        ("Independence Day", "NATIONAL", "2024-08-15", "2024-08-15", "National holiday"),
        ("Gandhi Jayanti", "NATIONAL", "2024-10-02", "2024-10-02", "Birth anniversary of Mahatma Gandhi"),
        ("Diwali", "REGIONAL", "2024-11-01", "2024-11-03", "Festival of lights"),
        ("Christmas", "NATIONAL", "2024-12-25", "2024-12-25", "Christmas Day"),
        ("Republic Day", "NATIONAL", "2025-01-26", "2025-01-26", "Republic Day of India"),
        ("Winter Break", "SCHOOL", "2024-12-23", "2025-01-01", "Winter vacation"),
    ]

    for name, h_type, start, end, desc in holidays_data:
        holiday_id = generate_id()
        store["holidays"][holiday_id] = {
            "id": holiday_id,
            "name": name,
            "type": h_type,
            "start_date": start,
            "end_date": end,
            "description": desc,
            "created_at": now_str,
            "updated_at": now_str,
        }

    # Create calendar events
    events_data = [
        ("Mid-Term Examinations", "EXAM", "2024-09-15", "2024-09-25", "Mid-term examination period"),
        ("Annual Sports Day", "EVENT", "2024-11-15", "2024-11-15", "Annual sports meet"),
        ("Parent-Teacher Meeting", "PARENT_MEETING", "2024-10-20", "2024-10-20", "PTM for all classes"),
        ("Annual Day Function", "FUNCTION", "2025-02-15", "2025-02-15", "School annual day celebration"),
        ("Final Examinations", "EXAM", "2025-03-01", "2025-03-15", "Final examination period"),
    ]

    for title, e_type, start, end, desc in events_data:
        event_id = generate_id()
        store["calendar_events"][event_id] = {
            "id": event_id,
            "title": title,
            "event_type": e_type,
            "start_date": start,
            "end_date": end,
            "description": desc,
            "applicable_classes": [class_10_id, class_9_id, class_8_id],
            "created_at": now_str,
            "updated_at": now_str,
        }

    # Create sample leave requests
    student_list = list(store["students"].values())
    if len(student_list) >= 2:
        leave_id = generate_id()
        store["leaves"][leave_id] = {
            "id": leave_id,
            "applicant_type": "STUDENT",
            "applicant_id": student_list[0]["id"],
            "start_date": "2024-10-10",
            "end_date": "2024-10-12",
            "reason": "Family function",
            "leave_type": "FAMILY",
            "status": "PENDING",
            "applied_at": now_str,
            "approved_by": None,
            "approved_at": None,
            "rejection_reason": None,
            "created_at": now_str,
            "updated_at": now_str,
        }

        leave_id2 = generate_id()
        store["leaves"][leave_id2] = {
            "id": leave_id2,
            "applicant_type": "STUDENT",
            "applicant_id": student_list[1]["id"],
            "start_date": "2024-10-05",
            "end_date": "2024-10-06",
            "reason": "Medical checkup",
            "leave_type": "SICK",
            "status": "APPROVED",
            "applied_at": now_str,
            "approved_by": admin_id,
            "approved_at": now_str,
            "rejection_reason": None,
            "created_at": now_str,
            "updated_at": now_str,
        }

    # Create sample attendance records for some students
    attendance_dates = ["2024-10-01", "2024-10-02", "2024-10-03", "2024-10-04", "2024-10-07"]
    statuses = ["PRESENT", "PRESENT", "ABSENT", "LATE", "PRESENT"]

    for student in student_list[:10]:  # First 10 students
        for date_str, status in zip(attendance_dates, statuses):
            attendance_id = generate_id()
            store["attendance"][attendance_id] = {
                "id": attendance_id,
                "student_id": student["id"],
                "class_id": student["class_id"],
                "section_id": student["section_id"],
                "subject_id": None,
                "date": date_str,
                "status": status,
                "marked_by": teacher_ids[0],
                "marked_at": now_str,
                "remarks": None,
                "is_locked": False,
                "is_draft": False,
                "created_at": now_str,
                "updated_at": now_str,
            }

    # Default settings
    store["settings"]["school"] = {
        "school_name": "Demo School",
        "logo_url": None,
        "address": "123 Education Lane",
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400001",
        "phone": "022-12345678",
        "email": "info@demoschool.com",
        "academic_year": "2024-25",
        "timezone": "Asia/Kolkata",
    }

    store["settings"]["attendance"] = {
        "lock_time_hours": 24,
        "late_threshold_minutes": 15,
        "low_attendance_threshold": 75,
        "working_days": [0, 1, 2, 3, 4, 5],
        "session_timeout_minutes": 30,
    }

    # Sample notifications
    for user_id in list(store["users"].keys())[:5]:
        notif_id = generate_id()
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": user_id,
            "title": "Welcome to Student Attendance System",
            "message": "Your account has been successfully created. Please explore the dashboard.",
            "type": "ANNOUNCEMENT",
            "is_read": False,
            "read_at": None,
            "created_at": now_str,
        }


# Initialize store with seed data
seed_data()
