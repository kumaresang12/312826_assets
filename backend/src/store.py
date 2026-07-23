"""In-memory store with seed data for the Student Attendance Tracking System."""

from uuid import uuid4
from datetime import date, datetime, timedelta
from typing import Any

DB: dict[str, Any] = {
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
    """Seed initial data. Idempotent - only seeds if DB is empty."""
    if DB["users"]:
        return

    # IDs for linking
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
    subject1_id = str(uuid4())
    subject2_id = str(uuid4())
    subject3_id = str(uuid4())

    # Users
    DB["users"] = {
        admin_id: {
            "id": admin_id,
            "email": "admin@school.com",
            "password": "admin123",
            "name": "Admin User",
            "role": "admin",
            "status": "active",
        },
        teacher1_id: {
            "id": teacher1_id,
            "email": "teacher@school.com",
            "password": "teacher123",
            "name": "John Smith",
            "role": "teacher",
            "status": "active",
            "teacher_profile_id": teacher1_id,
        },
        teacher2_id: {
            "id": teacher2_id,
            "email": "teacher2@school.com",
            "password": "teacher123",
            "name": "Sarah Johnson",
            "role": "teacher",
            "status": "active",
            "teacher_profile_id": teacher2_id,
        },
        student1_id: {
            "id": student1_id,
            "email": "student@school.com",
            "password": "student123",
            "name": "Jane Doe",
            "role": "student",
            "status": "active",
            "student_profile_id": student1_id,
        },
        student2_id: {
            "id": student2_id,
            "email": "student2@school.com",
            "password": "student123",
            "name": "Mike Johnson",
            "role": "student",
            "status": "active",
            "student_profile_id": student2_id,
        },
        student3_id: {
            "id": student3_id,
            "email": "student3@school.com",
            "password": "student123",
            "name": "Emily Davis",
            "role": "student",
            "status": "active",
            "student_profile_id": student3_id,
        },
        student4_id: {
            "id": student4_id,
            "email": "student4@school.com",
            "password": "student123",
            "name": "Alex Wilson",
            "role": "student",
            "status": "active",
            "student_profile_id": student4_id,
        },
        parent1_id: {
            "id": parent1_id,
            "email": "parent@school.com",
            "password": "parent123",
            "name": "Parent Doe",
            "role": "parent",
            "status": "active",
            "children_ids": [student1_id],
        },
        parent2_id: {
            "id": parent2_id,
            "email": "parent2@school.com",
            "password": "parent123",
            "name": "Parent Johnson",
            "role": "parent",
            "status": "active",
            "children_ids": [student2_id],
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
        },
        class2_id: {
            "id": class2_id,
            "name": "Class 9",
            "sections": ["A", "B"],
            "class_teacher_id": teacher2_id,
            "academic_year": "2024-25",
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
        },
        subject2_id: {
            "id": subject2_id,
            "name": "English",
            "code": "ENG101",
            "assigned_classes": [class1_id, class2_id],
            "assigned_teachers": [teacher2_id],
            "weekly_periods": 5,
        },
        subject3_id: {
            "id": subject3_id,
            "name": "Science",
            "code": "SCI101",
            "assigned_classes": [class1_id, class2_id],
            "assigned_teachers": [teacher1_id, teacher2_id],
            "weekly_periods": 5,
        },
    }

    # Teachers
    DB["teachers"] = {
        teacher1_id: {
            "id": teacher1_id,
            "user_id": teacher1_id,
            "name": "John Smith",
            "email": "teacher@school.com",
            "phone": "555-0101",
            "department": "Mathematics",
            "assigned_classes": [class1_id],
            "assigned_subjects": [subject1_id, subject3_id],
            "is_class_teacher": True,
            "class_teacher_of": class1_id,
        },
        teacher2_id: {
            "id": teacher2_id,
            "user_id": teacher2_id,
            "name": "Sarah Johnson",
            "email": "teacher2@school.com",
            "phone": "555-0102",
            "department": "English",
            "assigned_classes": [class2_id],
            "assigned_subjects": [subject2_id, subject3_id],
            "is_class_teacher": True,
            "class_teacher_of": class2_id,
        },
    }

    # Students
    DB["students"] = {
        student1_id: {
            "id": student1_id,
            "user_id": student1_id,
            "name": "Jane Doe",
            "admission_number": "2024001",
            "class_id": class1_id,
            "section": "A",
            "date_of_birth": date(2009, 5, 15),
            "gender": "female",
            "parent_name": "Parent Doe",
            "parent_email": "parent@school.com",
            "parent_phone": "555-1001",
            "parent_id": parent1_id,
            "address": "123 Main St",
            "status": "active",
        },
        student2_id: {
            "id": student2_id,
            "user_id": student2_id,
            "name": "Mike Johnson",
            "admission_number": "2024002",
            "class_id": class1_id,
            "section": "A",
            "date_of_birth": date(2009, 8, 22),
            "gender": "male",
            "parent_name": "Parent Johnson",
            "parent_email": "parent2@school.com",
            "parent_phone": "555-1002",
            "parent_id": parent2_id,
            "address": "456 Oak Ave",
            "status": "active",
        },
        student3_id: {
            "id": student3_id,
            "user_id": student3_id,
            "name": "Emily Davis",
            "admission_number": "2024003",
            "class_id": class1_id,
            "section": "B",
            "date_of_birth": date(2009, 3, 10),
            "gender": "female",
            "parent_name": "David Davis",
            "parent_email": "davis@email.com",
            "parent_phone": "555-1003",
            "address": "789 Pine Rd",
            "status": "active",
        },
        student4_id: {
            "id": student4_id,
            "user_id": student4_id,
            "name": "Alex Wilson",
            "admission_number": "2024004",
            "class_id": class2_id,
            "section": "A",
            "date_of_birth": date(2010, 1, 5),
            "gender": "male",
            "parent_name": "Wilson Parent",
            "parent_email": "wilson@email.com",
            "parent_phone": "555-1004",
            "address": "321 Elm St",
            "status": "active",
        },
    }

    # Sample Attendance Records
    today = date.today()
    yesterday = today - timedelta(days=1)
    
    att1_id = str(uuid4())
    att2_id = str(uuid4())
    
    DB["attendance"] = {
        att1_id: {
            "id": att1_id,
            "class_id": class1_id,
            "section": "A",
            "subject_id": subject1_id,
            "date": yesterday,
            "entries": [
                {"student_id": student1_id, "status": "present", "remarks": None},
                {"student_id": student2_id, "status": "present", "remarks": None},
            ],
            "submitted_by": teacher1_id,
            "submitted_at": datetime.now() - timedelta(days=1),
            "is_locked": False,
            "is_draft": False,
        },
        att2_id: {
            "id": att2_id,
            "class_id": class1_id,
            "section": "A",
            "subject_id": subject2_id,
            "date": yesterday,
            "entries": [
                {"student_id": student1_id, "status": "present", "remarks": None},
                {"student_id": student2_id, "status": "late", "remarks": "Arrived 10 min late"},
            ],
            "submitted_by": teacher2_id,
            "submitted_at": datetime.now() - timedelta(days=1),
            "is_locked": False,
            "is_draft": False,
        },
    }

    # Timetables
    tt1_id = str(uuid4())
    DB["timetables"] = {
        tt1_id: {
            "id": tt1_id,
            "class_id": class1_id,
            "section": "A",
            "slots": [
                {"day": "monday", "start_time": "08:00", "end_time": "08:45", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "monday", "start_time": "08:45", "end_time": "09:30", "subject_id": subject2_id, "teacher_id": teacher2_id},
                {"day": "monday", "start_time": "09:45", "end_time": "10:30", "subject_id": subject3_id, "teacher_id": teacher1_id},
                {"day": "tuesday", "start_time": "08:00", "end_time": "08:45", "subject_id": subject2_id, "teacher_id": teacher2_id},
                {"day": "tuesday", "start_time": "08:45", "end_time": "09:30", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "wednesday", "start_time": "08:00", "end_time": "08:45", "subject_id": subject3_id, "teacher_id": teacher1_id},
                {"day": "wednesday", "start_time": "08:45", "end_time": "09:30", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "thursday", "start_time": "08:00", "end_time": "08:45", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "thursday", "start_time": "08:45", "end_time": "09:30", "subject_id": subject2_id, "teacher_id": teacher2_id},
                {"day": "friday", "start_time": "08:00", "end_time": "08:45", "subject_id": subject2_id, "teacher_id": teacher2_id},
                {"day": "friday", "start_time": "08:45", "end_time": "09:30", "subject_id": subject3_id, "teacher_id": teacher1_id},
            ],
        },
    }

    # Holidays
    holiday1_id = str(uuid4())
    holiday2_id = str(uuid4())
    DB["holidays"] = {
        holiday1_id: {
            "id": holiday1_id,
            "name": "Republic Day",
            "type": "national",
            "start_date": date(2025, 1, 26),
            "end_date": date(2025, 1, 26),
        },
        holiday2_id: {
            "id": holiday2_id,
            "name": "Diwali Break",
            "type": "religious",
            "start_date": date(2024, 11, 1),
            "end_date": date(2024, 11, 5),
        },
    }

    # Leaves
    leave1_id = str(uuid4())
    DB["leaves"] = {
        leave1_id: {
            "id": leave1_id,
            "student_id": student1_id,
            "start_date": today + timedelta(days=2),
            "end_date": today + timedelta(days=3),
            "reason": "Family function",
            "type": "family",
            "status": "pending",
            "reviewed_by": None,
            "review_remarks": None,
            "created_at": today,
        },
    }

    # Notifications
    notif1_id = str(uuid4())
    notif2_id = str(uuid4())
    DB["notifications"] = {
        notif1_id: {
            "id": notif1_id,
            "user_id": admin_id,
            "title": "New Leave Request",
            "message": "Jane Doe has submitted a leave request for review.",
            "type": "info",
            "is_read": False,
            "created_at": datetime.now(),
        },
        notif2_id: {
            "id": notif2_id,
            "user_id": teacher1_id,
            "title": "Attendance Reminder",
            "message": "Please submit attendance for today's classes.",
            "type": "alert",
            "is_read": False,
            "created_at": datetime.now(),
        },
    }

    # Settings
    DB["settings"] = {
        "school_name": "Demo School",
        "school_address": "123 Education Street, Knowledge City",
        "academic_year": "2024-25",
        "attendance_lock_time": "18:00",
        "late_threshold_minutes": 15,
        "low_attendance_threshold": 75.0,
        "weekend_days": ["saturday", "sunday"],
    }


# Call seed on module import
_seed()
