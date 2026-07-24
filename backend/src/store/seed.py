"""Seed data initialization for the Student Records Management System."""

from datetime import date, datetime, timedelta
from src.store import store
from src.auth.utils import hash_password


def seed_data():
    """Initialize the store with sample data."""
    if store.users:
        # Already seeded
        return

    now = datetime.utcnow().isoformat()

    # School Settings
    store.school_settings = {
        "school_name": "Springfield Academy",
        "logo_url": None,
        "address": "123 Education Lane, Springfield",
        "timezone": "UTC",
        "late_threshold_minutes": 15,
        "half_day_threshold_time": "11:00",
        "attendance_lock_time": "18:00",
        "attendance_threshold_percentage": 75,
        "working_days": ["mon", "tue", "wed", "thu", "fri"],
    }

    # Academic Year
    current_year_id = store.generate_id()
    store.academic_years[current_year_id] = {
        "id": current_year_id,
        "name": "2024-2025",
        "start_date": date(2024, 4, 1).isoformat(),
        "end_date": date(2025, 3, 31).isoformat(),
        "is_current": True,
        "created_at": now,
        "updated_at": now,
    }

    # Admin User
    admin_user_id = store.generate_id()
    store.users[admin_user_id] = {
        "id": admin_user_id,
        "email": "admin@school.com",
        "password_hash": hash_password("Admin123!"),
        "role": "admin",
        "first_name": "System",
        "last_name": "Administrator",
        "phone": "+1234567890",
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Classes
    class_9_id = store.generate_id()
    store.classes[class_9_id] = {
        "id": class_9_id,
        "name": "Grade 9",
        "grade_level": 9,
        "academic_year_id": current_year_id,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    class_10_id = store.generate_id()
    store.classes[class_10_id] = {
        "id": class_10_id,
        "name": "Grade 10",
        "grade_level": 10,
        "academic_year_id": current_year_id,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    class_11_id = store.generate_id()
    store.classes[class_11_id] = {
        "id": class_11_id,
        "name": "Grade 11",
        "grade_level": 11,
        "academic_year_id": current_year_id,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    class_12_id = store.generate_id()
    store.classes[class_12_id] = {
        "id": class_12_id,
        "name": "Grade 12",
        "grade_level": 12,
        "academic_year_id": current_year_id,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Sections for Grade 10
    section_10a_id = store.generate_id()
    store.sections[section_10a_id] = {
        "id": section_10a_id,
        "class_id": class_10_id,
        "name": "A",
        "class_teacher_id": None,
        "capacity": 40,
        "created_at": now,
        "updated_at": now,
    }

    section_10b_id = store.generate_id()
    store.sections[section_10b_id] = {
        "id": section_10b_id,
        "class_id": class_10_id,
        "name": "B",
        "class_teacher_id": None,
        "capacity": 40,
        "created_at": now,
        "updated_at": now,
    }

    # Sections for Grade 9
    section_9a_id = store.generate_id()
    store.sections[section_9a_id] = {
        "id": section_9a_id,
        "class_id": class_9_id,
        "name": "A",
        "class_teacher_id": None,
        "capacity": 40,
        "created_at": now,
        "updated_at": now,
    }

    # Sections for Grade 11
    section_11a_id = store.generate_id()
    store.sections[section_11a_id] = {
        "id": section_11a_id,
        "class_id": class_11_id,
        "name": "A",
        "class_teacher_id": None,
        "capacity": 40,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Subjects
    math_id = store.generate_id()
    store.subjects[math_id] = {
        "id": math_id,
        "name": "Mathematics",
        "code": "MATH101",
        "type": "core",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    english_id = store.generate_id()
    store.subjects[english_id] = {
        "id": english_id,
        "name": "English",
        "code": "ENG101",
        "type": "core",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    science_id = store.generate_id()
    store.subjects[science_id] = {
        "id": science_id,
        "name": "Science",
        "code": "SCI101",
        "type": "core",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    physics_id = store.generate_id()
    store.subjects[physics_id] = {
        "id": physics_id,
        "name": "Physics",
        "code": "PHY101",
        "type": "core",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    history_id = store.generate_id()
    store.subjects[history_id] = {
        "id": history_id,
        "name": "History",
        "code": "HIS101",
        "type": "core",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Teacher 1
    teacher_user_id = store.generate_id()
    store.users[teacher_user_id] = {
        "id": teacher_user_id,
        "email": "teacher@school.com",
        "password_hash": hash_password("Teacher123!"),
        "role": "teacher",
        "first_name": "John",
        "last_name": "Smith",
        "phone": "+1234567891",
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    teacher_id = store.generate_id()
    store.teachers[teacher_id] = {
        "id": teacher_id,
        "user_id": teacher_user_id,
        "employee_id": "EMP001",
        "joining_date": date(2020, 1, 15).isoformat(),
        "qualification": "M.Sc Mathematics",
        "specialization": "Algebra",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    # Update section with class teacher
    store.sections[section_10a_id]["class_teacher_id"] = teacher_id

    # Sample Teacher 2
    teacher2_user_id = store.generate_id()
    store.users[teacher2_user_id] = {
        "id": teacher2_user_id,
        "email": "teacher2@school.com",
        "password_hash": hash_password("Teacher123!"),
        "role": "teacher",
        "first_name": "Emily",
        "last_name": "Johnson",
        "phone": "+1234567894",
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    teacher2_id = store.generate_id()
    store.teachers[teacher2_id] = {
        "id": teacher2_id,
        "user_id": teacher2_user_id,
        "employee_id": "EMP002",
        "joining_date": date(2019, 8, 1).isoformat(),
        "qualification": "M.A. English",
        "specialization": "Literature",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    # Teacher Assignments
    assignment1_id = store.generate_id()
    store.teacher_assignments[assignment1_id] = {
        "id": assignment1_id,
        "teacher_id": teacher_id,
        "class_id": class_10_id,
        "section_id": section_10a_id,
        "subject_id": math_id,
        "academic_year_id": current_year_id,
        "created_at": now,
    }

    assignment2_id = store.generate_id()
    store.teacher_assignments[assignment2_id] = {
        "id": assignment2_id,
        "teacher_id": teacher_id,
        "class_id": class_10_id,
        "section_id": section_10b_id,
        "subject_id": math_id,
        "academic_year_id": current_year_id,
        "created_at": now,
    }

    assignment3_id = store.generate_id()
    store.teacher_assignments[assignment3_id] = {
        "id": assignment3_id,
        "teacher_id": teacher2_id,
        "class_id": class_10_id,
        "section_id": section_10a_id,
        "subject_id": english_id,
        "academic_year_id": current_year_id,
        "created_at": now,
    }

    # Sample Student 1
    student_user_id = store.generate_id()
    store.users[student_user_id] = {
        "id": student_user_id,
        "email": "student@school.com",
        "password_hash": hash_password("Student123!"),
        "role": "student",
        "first_name": "Alice",
        "last_name": "Johnson",
        "phone": "+1234567892",
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    student_id = store.generate_id()
    store.students[student_id] = {
        "id": student_id,
        "user_id": student_user_id,
        "roll_number": "10A001",
        "class_id": class_10_id,
        "section_id": section_10a_id,
        "admission_date": date(2023, 4, 1).isoformat(),
        "date_of_birth": date(2008, 5, 15).isoformat(),
        "gender": "female",
        "address": "456 Student Street",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Student 2
    student2_user_id = store.generate_id()
    store.users[student2_user_id] = {
        "id": student2_user_id,
        "email": "student2@school.com",
        "password_hash": hash_password("Student123!"),
        "role": "student",
        "first_name": "Bob",
        "last_name": "Williams",
        "phone": "+1234567895",
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    student2_id = store.generate_id()
    store.students[student2_id] = {
        "id": student2_id,
        "user_id": student2_user_id,
        "roll_number": "10A002",
        "class_id": class_10_id,
        "section_id": section_10a_id,
        "admission_date": date(2023, 4, 1).isoformat(),
        "date_of_birth": date(2008, 8, 20).isoformat(),
        "gender": "male",
        "address": "789 Student Avenue",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Student 3
    student3_user_id = store.generate_id()
    store.users[student3_user_id] = {
        "id": student3_user_id,
        "email": "student3@school.com",
        "password_hash": hash_password("Student123!"),
        "role": "student",
        "first_name": "Carol",
        "last_name": "Davis",
        "phone": "+1234567896",
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    student3_id = store.generate_id()
    store.students[student3_id] = {
        "id": student3_id,
        "user_id": student3_user_id,
        "roll_number": "10B001",
        "class_id": class_10_id,
        "section_id": section_10b_id,
        "admission_date": date(2023, 4, 1).isoformat(),
        "date_of_birth": date(2008, 3, 10).isoformat(),
        "gender": "female",
        "address": "321 Learning Lane",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Parent
    parent_user_id = store.generate_id()
    store.users[parent_user_id] = {
        "id": parent_user_id,
        "email": "parent@school.com",
        "password_hash": hash_password("Parent123!"),
        "role": "parent",
        "first_name": "Robert",
        "last_name": "Johnson",
        "phone": "+1234567893",
        "profile_photo_url": None,
        "is_verified": True,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    parent_id = store.generate_id()
    store.parents[parent_id] = {
        "id": parent_id,
        "user_id": parent_user_id,
        "relationship": "father",
        "occupation": "Engineer",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    # Parent-Student Link
    link_id = store.generate_id()
    store.parent_students[link_id] = {
        "id": link_id,
        "parent_id": parent_id,
        "student_id": student_id,
        "is_primary": True,
        "created_at": now,
    }

    # Sample Timetable
    periods = [
        {"period": 1, "start": "08:00", "end": "08:45", "subject": math_id, "teacher": teacher_id},
        {"period": 2, "start": "08:45", "end": "09:30", "subject": english_id, "teacher": teacher2_id},
        {"period": 3, "start": "09:30", "end": "10:00", "subject": None, "teacher": None, "is_break": True},
        {"period": 4, "start": "10:00", "end": "10:45", "subject": science_id, "teacher": None},
        {"period": 5, "start": "10:45", "end": "11:30", "subject": physics_id, "teacher": None},
        {"period": 6, "start": "11:30", "end": "12:00", "subject": None, "teacher": None, "is_break": True},
        {"period": 7, "start": "12:00", "end": "12:45", "subject": history_id, "teacher": None},
    ]

    for day in ["mon", "tue", "wed", "thu", "fri"]:
        for p in periods:
            entry_id = store.generate_id()
            store.timetable_entries[entry_id] = {
                "id": entry_id,
                "class_id": class_10_id,
                "section_id": section_10a_id,
                "day_of_week": day,
                "period_number": p["period"],
                "start_time": p["start"],
                "end_time": p["end"],
                "subject_id": p.get("subject"),
                "teacher_id": p.get("teacher"),
                "room": "Room 101" if not p.get("is_break") else None,
                "is_break": p.get("is_break", False),
                "created_at": now,
                "updated_at": now,
            }

    # Sample Holidays
    holiday1_id = store.generate_id()
    store.holidays[holiday1_id] = {
        "id": holiday1_id,
        "name": "Independence Day",
        "start_date": date(2024, 7, 4).isoformat(),
        "end_date": date(2024, 7, 4).isoformat(),
        "type": "public",
        "academic_year_id": current_year_id,
        "created_at": now,
        "updated_at": now,
    }

    holiday2_id = store.generate_id()
    store.holidays[holiday2_id] = {
        "id": holiday2_id,
        "name": "Winter Break",
        "start_date": date(2024, 12, 23).isoformat(),
        "end_date": date(2025, 1, 2).isoformat(),
        "type": "school",
        "academic_year_id": current_year_id,
        "created_at": now,
        "updated_at": now,
    }

    holiday3_id = store.generate_id()
    store.holidays[holiday3_id] = {
        "id": holiday3_id,
        "name": "Spring Break",
        "start_date": date(2025, 3, 17).isoformat(),
        "end_date": date(2025, 3, 21).isoformat(),
        "type": "school",
        "academic_year_id": current_year_id,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Events
    event1_id = store.generate_id()
    store.events[event1_id] = {
        "id": event1_id,
        "name": "Annual Sports Day",
        "description": "Annual inter-house sports competition",
        "start_date": date(2024, 11, 15).isoformat(),
        "end_date": date(2024, 11, 15).isoformat(),
        "event_type": "sports",
        "academic_year_id": current_year_id,
        "created_at": now,
        "updated_at": now,
    }

    event2_id = store.generate_id()
    store.events[event2_id] = {
        "id": event2_id,
        "name": "Mid-Term Examinations",
        "description": "Mid-term examination week",
        "start_date": date(2024, 9, 16).isoformat(),
        "end_date": date(2024, 9, 20).isoformat(),
        "event_type": "exam",
        "academic_year_id": current_year_id,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Attendance (last 10 working days)
    today = date.today()
    student_ids = [student_id, student2_id, student3_id]
    
    for i in range(15):
        att_date = today - timedelta(days=i + 1)
        if att_date.weekday() < 5:  # Weekday
            for sid in student_ids:
                # Vary attendance status for realism
                if i == 3 and sid == student_id:
                    status = "absent"
                    arrival = None
                elif i == 7 and sid == student2_id:
                    status = "late"
                    arrival = "08:20"
                elif i == 5 and sid == student3_id:
                    status = "leave"
                    arrival = None
                else:
                    status = "present"
                    arrival = "07:55"

                att_id = store.generate_id()
                store.attendance[att_id] = {
                    "id": att_id,
                    "student_id": sid,
                    "date": att_date.isoformat(),
                    "status": status,
                    "subject_id": None,
                    "marked_by": teacher_user_id,
                    "arrival_time": arrival,
                    "remarks": None,
                    "is_draft": False,
                    "is_locked": True,
                    "submitted_at": now,
                    "created_at": now,
                    "updated_at": now,
                }

    # Leave Balances for students
    for sid in [student_user_id, student2_user_id, student3_user_id]:
        for leave_type in ["sick", "casual", "emergency"]:
            balance_id = store.generate_id()
            store.leave_balances[balance_id] = {
                "id": balance_id,
                "user_id": sid,
                "leave_type": leave_type,
                "total_days": 10 if leave_type != "emergency" else 3,
                "used_days": 0,
                "academic_year_id": current_year_id,
                "created_at": now,
                "updated_at": now,
            }

    # Sample Leave Application
    leave_app_id = store.generate_id()
    store.leave_applications[leave_app_id] = {
        "id": leave_app_id,
        "applicant_id": student_user_id,
        "leave_type": "sick",
        "start_date": (today - timedelta(days=5)).isoformat(),
        "end_date": (today - timedelta(days=5)).isoformat(),
        "reason": "Not feeling well, had fever and cold.",
        "status": "approved",
        "reviewed_by": teacher_user_id,
        "review_remarks": "Approved. Get well soon.",
        "reviewed_at": now,
        "created_at": now,
        "updated_at": now,
    }

    # Sample Notifications
    notif1_id = store.generate_id()
    store.notifications[notif1_id] = {
        "id": notif1_id,
        "user_id": student_user_id,
        "title": "Leave Approved",
        "message": "Your sick leave for 1 day has been approved.",
        "type": "success",
        "category": "leave",
        "reference_type": "leave_application",
        "reference_id": leave_app_id,
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }

    notif2_id = store.generate_id()
    store.notifications[notif2_id] = {
        "id": notif2_id,
        "user_id": parent_user_id,
        "title": "Attendance Alert",
        "message": "Your child Alice Johnson was marked absent on " + (today - timedelta(days=3)).strftime("%B %d, %Y"),
        "type": "warning",
        "category": "attendance",
        "reference_type": None,
        "reference_id": None,
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }

    # Sample Announcement
    announcement_id = store.generate_id()
    store.announcements[announcement_id] = {
        "id": announcement_id,
        "title": "Welcome to the New Academic Year",
        "content": "We are excited to welcome all students, teachers, and parents to the 2024-2025 academic year. Please check the updated timetables and holiday calendar.",
        "target_roles": ["admin", "teacher", "student", "parent"],
        "target_class_ids": None,
        "published_by": admin_user_id,
        "scheduled_at": None,
        "is_published": True,
        "published_at": now,
        "created_at": now,
        "updated_at": now,
    }

    print("Seed data loaded successfully")


# Run seed on module import
seed_data()
