"""In-memory data store with seed data for the Student Attendance Tracking System."""

from uuid import uuid4
from datetime import date, datetime, timedelta
from typing import Any

# Main database store
DB: dict[str, dict[str, Any]] = {
    "users": {},
    "students": {},
    "teachers": {},
    "classes": {},
    "subjects": {},
    "attendance": {},
    "attendance_drafts": {},
    "attendance_audit": [],
    "timetables": {},
    "holidays": {},
    "leaves": {},
    "notifications": {},
    "settings": {},
    "sessions": {},
    "password_reset_tokens": {},
}


def _seed() -> None:
    """Seed the database with initial data. Idempotent."""
    if DB["users"]:
        return  # Already seeded

    # Create IDs
    admin_id = str(uuid4())
    teacher1_id = str(uuid4())
    teacher2_id = str(uuid4())
    student1_id = str(uuid4())
    student2_id = str(uuid4())
    student3_id = str(uuid4())
    student4_id = str(uuid4())
    parent1_id = str(uuid4())
    parent2_id = str(uuid4())
    class1_id = str(uuid4())
    class2_id = str(uuid4())
    class3_id = str(uuid4())
    subject1_id = str(uuid4())
    subject2_id = str(uuid4())
    subject3_id = str(uuid4())
    subject4_id = str(uuid4())

    # Users
    DB["users"] = {
        admin_id: {
            "id": admin_id,
            "email": "admin@school.com",
            "password": "admin123",
            "name": "Admin User",
            "role": "admin",
            "status": "active",
            "created_at": datetime.now().isoformat(),
        },
        teacher1_id: {
            "id": teacher1_id,
            "email": "teacher@school.com",
            "password": "teacher123",
            "name": "John Smith",
            "role": "teacher",
            "status": "active",
            "teacher_profile_id": teacher1_id,
            "created_at": datetime.now().isoformat(),
        },
        teacher2_id: {
            "id": teacher2_id,
            "email": "teacher2@school.com",
            "password": "teacher123",
            "name": "Sarah Johnson",
            "role": "teacher",
            "status": "active",
            "teacher_profile_id": teacher2_id,
            "created_at": datetime.now().isoformat(),
        },
        student1_id: {
            "id": student1_id,
            "email": "student@school.com",
            "password": "student123",
            "name": "Jane Doe",
            "role": "student",
            "status": "active",
            "student_profile_id": student1_id,
            "created_at": datetime.now().isoformat(),
        },
        student2_id: {
            "id": student2_id,
            "email": "student2@school.com",
            "password": "student123",
            "name": "Mike Wilson",
            "role": "student",
            "status": "active",
            "student_profile_id": student2_id,
            "created_at": datetime.now().isoformat(),
        },
        student3_id: {
            "id": student3_id,
            "email": "student3@school.com",
            "password": "student123",
            "name": "Emily Brown",
            "role": "student",
            "status": "active",
            "student_profile_id": student3_id,
            "created_at": datetime.now().isoformat(),
        },
        student4_id: {
            "id": student4_id,
            "email": "student4@school.com",
            "password": "student123",
            "name": "David Lee",
            "role": "student",
            "status": "active",
            "student_profile_id": student4_id,
            "created_at": datetime.now().isoformat(),
        },
        parent1_id: {
            "id": parent1_id,
            "email": "parent@school.com",
            "password": "parent123",
            "name": "Parent Doe",
            "role": "parent",
            "status": "active",
            "children_ids": [student1_id],
            "created_at": datetime.now().isoformat(),
        },
        parent2_id: {
            "id": parent2_id,
            "email": "parent2@school.com",
            "password": "parent123",
            "name": "Parent Wilson",
            "role": "parent",
            "status": "active",
            "children_ids": [student2_id],
            "created_at": datetime.now().isoformat(),
        },
    }

    # Classes
    DB["classes"] = {
        class1_id: {
            "id": class1_id,
            "name": "Class 10",
            "sections": ["A", "B"],
            "class_teacher_id": teacher1_id,
            "academic_year": "2024-25",
            "status": "active",
        },
        class2_id: {
            "id": class2_id,
            "name": "Class 9",
            "sections": ["A", "B", "C"],
            "class_teacher_id": teacher2_id,
            "academic_year": "2024-25",
            "status": "active",
        },
        class3_id: {
            "id": class3_id,
            "name": "Class 8",
            "sections": ["A", "B"],
            "class_teacher_id": None,
            "academic_year": "2024-25",
            "status": "active",
        },
    }

    # Subjects
    DB["subjects"] = {
        subject1_id: {
            "id": subject1_id,
            "name": "Mathematics",
            "code": "MATH101",
            "assigned_classes": [class1_id, class2_id],
            "assigned_teachers": [teacher1_id],
            "weekly_periods": 6,
            "status": "active",
        },
        subject2_id: {
            "id": subject2_id,
            "name": "English",
            "code": "ENG101",
            "assigned_classes": [class1_id, class2_id, class3_id],
            "assigned_teachers": [teacher2_id],
            "weekly_periods": 5,
            "status": "active",
        },
        subject3_id: {
            "id": subject3_id,
            "name": "Science",
            "code": "SCI101",
            "assigned_classes": [class1_id, class2_id],
            "assigned_teachers": [teacher1_id, teacher2_id],
            "weekly_periods": 6,
            "status": "active",
        },
        subject4_id: {
            "id": subject4_id,
            "name": "History",
            "code": "HIST101",
            "assigned_classes": [class2_id, class3_id],
            "assigned_teachers": [teacher2_id],
            "weekly_periods": 4,
            "status": "active",
        },
    }

    # Teachers
    DB["teachers"] = {
        teacher1_id: {
            "id": teacher1_id,
            "user_id": teacher1_id,
            "name": "John Smith",
            "email": "teacher@school.com",
            "phone": "+1-555-0101",
            "department": "Mathematics",
            "assigned_classes": [class1_id, class2_id],
            "assigned_subjects": [subject1_id, subject3_id],
            "is_class_teacher": True,
            "class_teacher_of": class1_id,
            "status": "active",
            "joining_date": "2020-01-15",
        },
        teacher2_id: {
            "id": teacher2_id,
            "user_id": teacher2_id,
            "name": "Sarah Johnson",
            "email": "teacher2@school.com",
            "phone": "+1-555-0102",
            "department": "English",
            "assigned_classes": [class1_id, class2_id, class3_id],
            "assigned_subjects": [subject2_id, subject3_id, subject4_id],
            "is_class_teacher": True,
            "class_teacher_of": class2_id,
            "status": "active",
            "joining_date": "2019-08-01",
        },
    }

    # Students
    DB["students"] = {
        student1_id: {
            "id": student1_id,
            "user_id": student1_id,
            "name": "Jane Doe",
            "admission_number": "STU2024001",
            "class_id": class1_id,
            "section": "A",
            "date_of_birth": "2008-05-15",
            "gender": "female",
            "parent_name": "Parent Doe",
            "parent_email": "parent@school.com",
            "parent_phone": "+1-555-0201",
            "parent_id": parent1_id,
            "address": "123 Main Street, City",
            "status": "active",
            "enrollment_date": "2020-04-01",
        },
        student2_id: {
            "id": student2_id,
            "user_id": student2_id,
            "name": "Mike Wilson",
            "admission_number": "STU2024002",
            "class_id": class1_id,
            "section": "A",
            "date_of_birth": "2008-08-22",
            "gender": "male",
            "parent_name": "Parent Wilson",
            "parent_email": "parent2@school.com",
            "parent_phone": "+1-555-0202",
            "parent_id": parent2_id,
            "address": "456 Oak Avenue, City",
            "status": "active",
            "enrollment_date": "2020-04-01",
        },
        student3_id: {
            "id": student3_id,
            "user_id": student3_id,
            "name": "Emily Brown",
            "admission_number": "STU2024003",
            "class_id": class1_id,
            "section": "B",
            "date_of_birth": "2008-11-10",
            "gender": "female",
            "parent_name": "Parent Brown",
            "parent_email": "parent3@school.com",
            "parent_phone": "+1-555-0203",
            "parent_id": None,
            "address": "789 Pine Road, City",
            "status": "active",
            "enrollment_date": "2020-04-01",
        },
        student4_id: {
            "id": student4_id,
            "user_id": student4_id,
            "name": "David Lee",
            "admission_number": "STU2024004",
            "class_id": class2_id,
            "section": "A",
            "date_of_birth": "2009-03-25",
            "gender": "male",
            "parent_name": "Parent Lee",
            "parent_email": "parent4@school.com",
            "parent_phone": "+1-555-0204",
            "parent_id": None,
            "address": "321 Elm Street, City",
            "status": "active",
            "enrollment_date": "2021-04-01",
        },
    }

    # Seed some attendance data
    today = date.today()
    yesterday = today - timedelta(days=1)
    attendance1_id = str(uuid4())
    attendance2_id = str(uuid4())

    DB["attendance"] = {
        attendance1_id: {
            "id": attendance1_id,
            "class_id": class1_id,
            "section": "A",
            "subject_id": subject1_id,
            "date": yesterday.isoformat(),
            "entries": [
                {"student_id": student1_id, "status": "present", "remarks": None},
                {"student_id": student2_id, "status": "present", "remarks": None},
            ],
            "submitted_by": teacher1_id,
            "submitted_at": datetime.now().isoformat(),
            "is_locked": False,
            "is_draft": False,
        },
        attendance2_id: {
            "id": attendance2_id,
            "class_id": class1_id,
            "section": "B",
            "subject_id": subject1_id,
            "date": yesterday.isoformat(),
            "entries": [
                {"student_id": student3_id, "status": "present", "remarks": None},
            ],
            "submitted_by": teacher1_id,
            "submitted_at": datetime.now().isoformat(),
            "is_locked": False,
            "is_draft": False,
        },
    }

    # Timetables
    timetable1_id = str(uuid4())
    DB["timetables"] = {
        timetable1_id: {
            "id": timetable1_id,
            "class_id": class1_id,
            "section": "A",
            "slots": [
                {
                    "day": "monday",
                    "start_time": "09:00",
                    "end_time": "09:45",
                    "subject_id": subject1_id,
                    "teacher_id": teacher1_id,
                },
                {
                    "day": "monday",
                    "start_time": "09:45",
                    "end_time": "10:30",
                    "subject_id": subject2_id,
                    "teacher_id": teacher2_id,
                },
                {
                    "day": "monday",
                    "start_time": "10:45",
                    "end_time": "11:30",
                    "subject_id": subject3_id,
                    "teacher_id": teacher1_id,
                },
                {
                    "day": "tuesday",
                    "start_time": "09:00",
                    "end_time": "09:45",
                    "subject_id": subject2_id,
                    "teacher_id": teacher2_id,
                },
                {
                    "day": "tuesday",
                    "start_time": "09:45",
                    "end_time": "10:30",
                    "subject_id": subject1_id,
                    "teacher_id": teacher1_id,
                },
                {
                    "day": "wednesday",
                    "start_time": "09:00",
                    "end_time": "09:45",
                    "subject_id": subject3_id,
                    "teacher_id": teacher1_id,
                },
                {
                    "day": "thursday",
                    "start_time": "09:00",
                    "end_time": "09:45",
                    "subject_id": subject1_id,
                    "teacher_id": teacher1_id,
                },
                {
                    "day": "friday",
                    "start_time": "09:00",
                    "end_time": "09:45",
                    "subject_id": subject2_id,
                    "teacher_id": teacher2_id,
                },
            ],
        },
    }

    # Holidays
    holiday1_id = str(uuid4())
    holiday2_id = str(uuid4())
    DB["holidays"] = {
        holiday1_id: {
            "id": holiday1_id,
            "name": "New Year's Day",
            "type": "national",
            "start_date": "2025-01-01",
            "end_date": "2025-01-01",
        },
        holiday2_id: {
            "id": holiday2_id,
            "name": "Winter Break",
            "type": "school",
            "start_date": "2024-12-23",
            "end_date": "2024-12-31",
        },
    }

    # Leaves
    leave1_id = str(uuid4())
    DB["leaves"] = {
        leave1_id: {
            "id": leave1_id,
            "student_id": student1_id,
            "start_date": (today + timedelta(days=5)).isoformat(),
            "end_date": (today + timedelta(days=7)).isoformat(),
            "reason": "Family function",
            "type": "family",
            "status": "pending",
            "applied_at": datetime.now().isoformat(),
            "reviewed_by": None,
            "review_remarks": None,
            "reviewed_at": None,
        },
    }

    # Notifications
    notif1_id = str(uuid4())
    notif2_id = str(uuid4())
    DB["notifications"] = {
        notif1_id: {
            "id": notif1_id,
            "user_id": admin_id,
            "title": "Welcome to Attendance System",
            "message": "Your account has been set up. You can now manage the school attendance system.",
            "type": "info",
            "is_read": False,
            "created_at": datetime.now().isoformat(),
        },
        notif2_id: {
            "id": notif2_id,
            "user_id": teacher1_id,
            "title": "Attendance Reminder",
            "message": "Please submit today's attendance before 6 PM.",
            "type": "warning",
            "is_read": False,
            "created_at": datetime.now().isoformat(),
        },
    }

    # Settings
    DB["settings"] = {
        "school_name": "Demo School",
        "school_address": "123 Education Street, Learning City, 12345",
        "academic_year": "2024-25",
        "attendance_lock_time": "18:00",
        "late_threshold_minutes": 15,
        "low_attendance_threshold": 75.0,
        "weekend_days": ["saturday", "sunday"],
    }


# Seed on module load
_seed()
