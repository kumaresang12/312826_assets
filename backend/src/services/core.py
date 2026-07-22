"""In-memory store and seed data for the Student Attendance Tracking System."""

from uuid import uuid4
from datetime import date, datetime, timedelta

DB: dict = {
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
    """Seed initial data into the in-memory store."""
    if DB["users"]:
        return  # Already seeded

    # IDs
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
            "email": "sarah@school.com",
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
            "email": "mike@school.com",
            "password": "student123",
            "name": "Mike Wilson",
            "role": "student",
            "status": "active",
            "student_profile_id": student2_id,
        },
        student3_id: {
            "id": student3_id,
            "email": "emma@school.com",
            "password": "student123",
            "name": "Emma Brown",
            "role": "student",
            "status": "active",
            "student_profile_id": student3_id,
        },
        student4_id: {
            "id": student4_id,
            "email": "alex@school.com",
            "password": "student123",
            "name": "Alex Taylor",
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
            "email": "wilson.parent@school.com",
            "password": "parent123",
            "name": "Robert Wilson",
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
            "sections": ["A", "B", "C"],
            "class_teacher_id": teacher2_id,
            "academic_year": "2024-25",
        },
        class3_id: {
            "id": class3_id,
            "name": "Class 8",
            "sections": ["A", "B"],
            "class_teacher_id": None,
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
            "assigned_classes": [class1_id, class2_id, class3_id],
            "assigned_teachers": [teacher2_id],
            "weekly_periods": 5,
        },
        subject3_id: {
            "id": subject3_id,
            "name": "Science",
            "code": "SCI101",
            "assigned_classes": [class1_id, class2_id],
            "assigned_teachers": [teacher1_id, teacher2_id],
            "weekly_periods": 6,
        },
        subject4_id: {
            "id": subject4_id,
            "name": "History",
            "code": "HIS101",
            "assigned_classes": [class2_id, class3_id],
            "assigned_teachers": [teacher2_id],
            "weekly_periods": 4,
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
            "assigned_classes": [class1_id, class2_id],
            "assigned_subjects": [subject1_id, subject3_id],
        },
        teacher2_id: {
            "id": teacher2_id,
            "user_id": teacher2_id,
            "name": "Sarah Johnson",
            "email": "sarah@school.com",
            "phone": "555-0102",
            "department": "Languages",
            "assigned_classes": [class1_id, class2_id, class3_id],
            "assigned_subjects": [subject2_id, subject3_id, subject4_id],
        },
    }

    # Students
    DB["students"] = {
        student1_id: {
            "id": student1_id,
            "user_id": student1_id,
            "name": "Jane Doe",
            "admission_number": "STU001",
            "class_id": class1_id,
            "section": "A",
            "date_of_birth": date(2008, 5, 15),
            "gender": "female",
            "parent_name": "Parent Doe",
            "parent_email": "parent@school.com",
            "parent_phone": "555-0201",
            "parent_id": parent1_id,
            "address": "123 Main Street, City",
            "status": "active",
        },
        student2_id: {
            "id": student2_id,
            "user_id": student2_id,
            "name": "Mike Wilson",
            "admission_number": "STU002",
            "class_id": class1_id,
            "section": "A",
            "date_of_birth": date(2008, 8, 22),
            "gender": "male",
            "parent_name": "Robert Wilson",
            "parent_email": "wilson.parent@school.com",
            "parent_phone": "555-0202",
            "parent_id": parent2_id,
            "address": "456 Oak Avenue, City",
            "status": "active",
        },
        student3_id: {
            "id": student3_id,
            "user_id": student3_id,
            "name": "Emma Brown",
            "admission_number": "STU003",
            "class_id": class1_id,
            "section": "B",
            "date_of_birth": date(2008, 3, 10),
            "gender": "female",
            "parent_name": "James Brown",
            "parent_email": "brown@email.com",
            "parent_phone": "555-0203",
            "parent_id": None,
            "address": "789 Pine Road, City",
            "status": "active",
        },
        student4_id: {
            "id": student4_id,
            "user_id": student4_id,
            "name": "Alex Taylor",
            "admission_number": "STU004",
            "class_id": class2_id,
            "section": "A",
            "date_of_birth": date(2009, 1, 25),
            "gender": "male",
            "parent_name": "Lisa Taylor",
            "parent_email": "taylor@email.com",
            "parent_phone": "555-0204",
            "parent_id": None,
            "address": "321 Elm Street, City",
            "status": "active",
        },
    }

    # Attendance records
    today = date.today()
    yesterday = today - timedelta(days=1)
    two_days_ago = today - timedelta(days=2)

    att1_id = str(uuid4())
    att2_id = str(uuid4())
    att3_id = str(uuid4())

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
            "is_locked": True,
        },
        att2_id: {
            "id": att2_id,
            "class_id": class1_id,
            "section": "A",
            "subject_id": subject2_id,
            "date": yesterday,
            "entries": [
                {"student_id": student1_id, "status": "present", "remarks": None},
                {"student_id": student2_id, "status": "late", "remarks": "Arrived 10 mins late"},
            ],
            "submitted_by": teacher2_id,
            "submitted_at": datetime.now() - timedelta(days=1),
            "is_locked": True,
        },
        att3_id: {
            "id": att3_id,
            "class_id": class1_id,
            "section": "B",
            "subject_id": subject1_id,
            "date": two_days_ago,
            "entries": [
                {"student_id": student3_id, "status": "absent", "remarks": "No prior notice"},
            ],
            "submitted_by": teacher1_id,
            "submitted_at": datetime.now() - timedelta(days=2),
            "is_locked": True,
        },
    }

    # Timetables
    timetable1_id = str(uuid4())
    timetable2_id = str(uuid4())

    DB["timetables"] = {
        timetable1_id: {
            "id": timetable1_id,
            "class_id": class1_id,
            "section": "A",
            "slots": [
                {"day": "monday", "start_time": "09:00", "end_time": "09:45", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "monday", "start_time": "09:45", "end_time": "10:30", "subject_id": subject2_id, "teacher_id": teacher2_id},
                {"day": "monday", "start_time": "10:45", "end_time": "11:30", "subject_id": subject3_id, "teacher_id": teacher1_id},
                {"day": "tuesday", "start_time": "09:00", "end_time": "09:45", "subject_id": subject2_id, "teacher_id": teacher2_id},
                {"day": "tuesday", "start_time": "09:45", "end_time": "10:30", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "wednesday", "start_time": "09:00", "end_time": "09:45", "subject_id": subject3_id, "teacher_id": teacher2_id},
                {"day": "thursday", "start_time": "09:00", "end_time": "09:45", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "friday", "start_time": "09:00", "end_time": "09:45", "subject_id": subject2_id, "teacher_id": teacher2_id},
            ],
        },
        timetable2_id: {
            "id": timetable2_id,
            "class_id": class1_id,
            "section": "B",
            "slots": [
                {"day": "monday", "start_time": "09:00", "end_time": "09:45", "subject_id": subject2_id, "teacher_id": teacher2_id},
                {"day": "monday", "start_time": "09:45", "end_time": "10:30", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "tuesday", "start_time": "09:00", "end_time": "09:45", "subject_id": subject1_id, "teacher_id": teacher1_id},
                {"day": "wednesday", "start_time": "09:00", "end_time": "09:45", "subject_id": subject3_id, "teacher_id": teacher1_id},
            ],
        },
    }

    # Holidays
    holiday1_id = str(uuid4())
    holiday2_id = str(uuid4())
    holiday3_id = str(uuid4())

    DB["holidays"] = {
        holiday1_id: {
            "id": holiday1_id,
            "name": "Winter Break",
            "type": "school",
            "start_date": date(2024, 12, 23),
            "end_date": date(2025, 1, 3),
        },
        holiday2_id: {
            "id": holiday2_id,
            "name": "Republic Day",
            "type": "national",
            "start_date": date(2025, 1, 26),
            "end_date": date(2025, 1, 26),
        },
        holiday3_id: {
            "id": holiday3_id,
            "name": "Spring Festival",
            "type": "religious",
            "start_date": date(2025, 3, 14),
            "end_date": date(2025, 3, 15),
        },
    }

    # Leaves
    leave1_id = str(uuid4())
    leave2_id = str(uuid4())

    DB["leaves"] = {
        leave1_id: {
            "id": leave1_id,
            "student_id": student1_id,
            "start_date": today + timedelta(days=5),
            "end_date": today + timedelta(days=7),
            "reason": "Family function",
            "type": "family",
            "status": "pending",
            "reviewed_by": None,
            "review_remarks": None,
            "created_at": today,
        },
        leave2_id: {
            "id": leave2_id,
            "student_id": student3_id,
            "start_date": today - timedelta(days=3),
            "end_date": today - timedelta(days=2),
            "reason": "Fever and cold",
            "type": "sick",
            "status": "approved",
            "reviewed_by": teacher1_id,
            "review_remarks": "Get well soon",
            "created_at": today - timedelta(days=4),
        },
    }

    # Notifications
    notif1_id = str(uuid4())
    notif2_id = str(uuid4())
    notif3_id = str(uuid4())

    DB["notifications"] = {
        notif1_id: {
            "id": notif1_id,
            "user_id": student1_id,
            "title": "Leave Application Submitted",
            "message": "Your leave application for family function has been submitted.",
            "type": "info",
            "is_read": False,
            "created_at": datetime.now() - timedelta(hours=2),
        },
        notif2_id: {
            "id": notif2_id,
            "user_id": teacher1_id,
            "title": "New Leave Request",
            "message": "Jane Doe has submitted a leave application pending your approval.",
            "type": "alert",
            "is_read": False,
            "created_at": datetime.now() - timedelta(hours=2),
        },
        notif3_id: {
            "id": notif3_id,
            "user_id": admin_id,
            "title": "Low Attendance Alert",
            "message": "Emma Brown's attendance has dropped below 75%.",
            "type": "warning",
            "is_read": True,
            "created_at": datetime.now() - timedelta(days=1),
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


# Run seed on module import
_seed()
