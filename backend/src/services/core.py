import uuid
from datetime import datetime, date, timedelta
from typing import Optional

from src.schemas import (
    User, UserRole, Student, Parent, StudentParent, Class,
    TeacherAssignment, Enrollment, AttendanceRecord, AttendanceStatus,
    ReasonCode, Notification, NotificationType
)

# In-memory data store
_store: dict = {
    "users": {},
    "students": {},
    "parents": {},
    "student_parents": [],  # List of StudentParent relationships
    "classes": {},
    "teacher_assignments": {},
    "enrollments": {},
    "attendance_records": {},
    "notifications": {},
}

# Simple session store (token -> user_id)
_sessions: dict[str, str] = {}


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


def _seed():
    """Seed the database with initial data - idempotent."""
    if _store["users"]:
        return  # Already seeded

    now = _now()

    # ============ Create Users (Teachers and Administrators) ============
    teachers = [
        {"email": "jsmith@school.edu", "first_name": "John", "last_name": "Smith", "role": UserRole.TEACHER},
        {"email": "mwilson@school.edu", "first_name": "Mary", "last_name": "Wilson", "role": UserRole.TEACHER},
        {"email": "rjohnson@school.edu", "first_name": "Robert", "last_name": "Johnson", "role": UserRole.TEACHER},
    ]

    admins = [
        {"email": "admin@school.edu", "first_name": "Sarah", "last_name": "Davis", "role": UserRole.ADMINISTRATOR},
        {"email": "principal@school.edu", "first_name": "Michael", "last_name": "Brown", "role": UserRole.ADMINISTRATOR},
    ]

    teacher_ids = []
    for t in teachers:
        user_id = str(uuid.uuid4())
        teacher_ids.append(user_id)
        _store["users"][user_id] = User(
            id=user_id,
            email=t["email"],
            first_name=t["first_name"],
            last_name=t["last_name"],
            role=t["role"],
            is_active=True,
            created_at=now,
            updated_at=now,
        )

    for a in admins:
        user_id = str(uuid.uuid4())
        _store["users"][user_id] = User(
            id=user_id,
            email=a["email"],
            first_name=a["first_name"],
            last_name=a["last_name"],
            role=a["role"],
            is_active=True,
            created_at=now,
            updated_at=now,
        )

    # ============ Create Classes ============
    classes_data = [
        {"name": "Math 101", "grade_level": "9th Grade", "academic_year": "2024-2025"},
        {"name": "English 101", "grade_level": "9th Grade", "academic_year": "2024-2025"},
        {"name": "Science 101", "grade_level": "9th Grade", "academic_year": "2024-2025"},
        {"name": "Math 201", "grade_level": "10th Grade", "academic_year": "2024-2025"},
        {"name": "History 101", "grade_level": "9th Grade", "academic_year": "2024-2025"},
        {"name": "Physics 201", "grade_level": "10th Grade", "academic_year": "2024-2025"},
    ]

    class_ids = []
    for c in classes_data:
        class_id = str(uuid.uuid4())
        class_ids.append(class_id)
        _store["classes"][class_id] = Class(
            id=class_id,
            name=c["name"],
            grade_level=c["grade_level"],
            academic_year=c["academic_year"],
            is_active=True,
            created_at=now,
            updated_at=now,
        )

    # ============ Assign Teachers to Classes ============
    # Teacher 1 (John Smith) -> Math 101, Math 201
    # Teacher 2 (Mary Wilson) -> English 101, History 101
    # Teacher 3 (Robert Johnson) -> Science 101, Physics 201
    assignments = [
        (teacher_ids[0], class_ids[0], True),
        (teacher_ids[0], class_ids[3], True),
        (teacher_ids[1], class_ids[1], True),
        (teacher_ids[1], class_ids[4], True),
        (teacher_ids[2], class_ids[2], True),
        (teacher_ids[2], class_ids[5], True),
    ]

    for teacher_id, class_id, is_primary in assignments:
        assign_id = str(uuid.uuid4())
        _store["teacher_assignments"][assign_id] = TeacherAssignment(
            id=assign_id,
            teacher_id=teacher_id,
            class_id=class_id,
            is_primary=is_primary,
            created_at=now,
        )

    # ============ Create Students ============
    students_data = [
        {"student_id": "STU001", "first_name": "Emma", "last_name": "Anderson", "grade_level": "9th Grade"},
        {"student_id": "STU002", "first_name": "Liam", "last_name": "Baker", "grade_level": "9th Grade"},
        {"student_id": "STU003", "first_name": "Olivia", "last_name": "Clark", "grade_level": "9th Grade"},
        {"student_id": "STU004", "first_name": "Noah", "last_name": "Davis", "grade_level": "9th Grade"},
        {"student_id": "STU005", "first_name": "Ava", "last_name": "Evans", "grade_level": "9th Grade"},
        {"student_id": "STU006", "first_name": "William", "last_name": "Foster", "grade_level": "10th Grade"},
        {"student_id": "STU007", "first_name": "Sophia", "last_name": "Garcia", "grade_level": "10th Grade"},
        {"student_id": "STU008", "first_name": "James", "last_name": "Harris", "grade_level": "10th Grade"},
        {"student_id": "STU009", "first_name": "Isabella", "last_name": "Irwin", "grade_level": "10th Grade"},
        {"student_id": "STU010", "first_name": "Benjamin", "last_name": "Jones", "grade_level": "10th Grade"},
        {"student_id": "STU011", "first_name": "Mia", "last_name": "King", "grade_level": "9th Grade"},
        {"student_id": "STU012", "first_name": "Lucas", "last_name": "Lewis", "grade_level": "9th Grade"},
    ]

    student_ids = []
    for s in students_data:
        student_id = str(uuid.uuid4())
        student_ids.append(student_id)
        _store["students"][student_id] = Student(
            id=student_id,
            student_id=s["student_id"],
            first_name=s["first_name"],
            last_name=s["last_name"],
            grade_level=s["grade_level"],
            is_active=True,
            created_at=now,
            updated_at=now,
        )

    # ============ Create Parents ============
    parents_data = [
        {"email": "p.anderson@email.com", "first_name": "Patricia", "last_name": "Anderson", "phone": "555-0101"},
        {"email": "j.baker@email.com", "first_name": "James", "last_name": "Baker", "phone": "555-0102"},
        {"email": "s.clark@email.com", "first_name": "Susan", "last_name": "Clark", "phone": "555-0103"},
        {"email": "m.davis@email.com", "first_name": "Margaret", "last_name": "Davis", "phone": "555-0104"},
        {"email": "r.evans@email.com", "first_name": "Robert", "last_name": "Evans", "phone": "555-0105"},
        {"email": "l.foster@email.com", "first_name": "Linda", "last_name": "Foster", "phone": "555-0106"},
        {"email": "d.garcia@email.com", "first_name": "David", "last_name": "Garcia", "phone": "555-0107"},
        {"email": "b.harris@email.com", "first_name": "Barbara", "last_name": "Harris", "phone": "555-0108"},
        {"email": "w.irwin@email.com", "first_name": "William", "last_name": "Irwin", "phone": "555-0109"},
        {"email": "e.jones@email.com", "first_name": "Elizabeth", "last_name": "Jones", "phone": "555-0110"},
        {"email": "c.king@email.com", "first_name": "Charles", "last_name": "King", "phone": "555-0111"},
        {"email": "n.lewis@email.com", "first_name": "Nancy", "last_name": "Lewis", "phone": "555-0112"},
    ]

    parent_ids = []
    for p in parents_data:
        parent_id = str(uuid.uuid4())
        parent_ids.append(parent_id)
        _store["parents"][parent_id] = Parent(
            id=parent_id,
            email=p["email"],
            first_name=p["first_name"],
            last_name=p["last_name"],
            phone=p["phone"],
            is_active=True,
            created_at=now,
            updated_at=now,
        )

    # ============ Link Students to Parents ============
    # Each student linked to corresponding parent
    for i, (student_id, parent_id) in enumerate(zip(student_ids, parent_ids)):
        _store["student_parents"].append(StudentParent(
            student_id=student_id,
            parent_id=parent_id,
            relationship="Parent",
            is_primary=True,
        ))

    # ============ Enroll Students in Classes ============
    # 9th Grade students (indices 0-4, 10-11) in 9th grade classes (indices 0, 1, 2, 4)
    ninth_grade_students = [student_ids[i] for i in [0, 1, 2, 3, 4, 10, 11]]
    ninth_grade_classes = [class_ids[0], class_ids[1], class_ids[2], class_ids[4]]

    # 10th Grade students (indices 5-9) in 10th grade classes (indices 3, 5)
    tenth_grade_students = [student_ids[i] for i in [5, 6, 7, 8, 9]]
    tenth_grade_classes = [class_ids[3], class_ids[5]]

    enrollment_date = date(2024, 9, 1)

    for student_id in ninth_grade_students:
        for class_id in ninth_grade_classes:
            enroll_id = str(uuid.uuid4())
            _store["enrollments"][enroll_id] = Enrollment(
                id=enroll_id,
                student_id=student_id,
                class_id=class_id,
                enrollment_date=enrollment_date,
                withdrawal_date=None,
                is_active=True,
            )

    for student_id in tenth_grade_students:
        for class_id in tenth_grade_classes:
            enroll_id = str(uuid.uuid4())
            _store["enrollments"][enroll_id] = Enrollment(
                id=enroll_id,
                student_id=student_id,
                class_id=class_id,
                enrollment_date=enrollment_date,
                withdrawal_date=None,
                is_active=True,
            )

    # ============ Create Historical Attendance Records ============
    # Create some historical attendance data for the past week
    today = _today()
    for days_ago in range(1, 6):  # Past 5 days
        record_date = today - timedelta(days=days_ago)
        if record_date.weekday() >= 5:  # Skip weekends
            continue

        # Create attendance for all enrolled students
        for enrollment in _store["enrollments"].values():
            if not enrollment.is_active:
                continue

            # Get the teacher for this class
            teacher_id = None
            for ta in _store["teacher_assignments"].values():
                if ta.class_id == enrollment.class_id:
                    teacher_id = ta.teacher_id
                    break

            if not teacher_id:
                continue

            # Most students present, some absent/late
            import random
            random.seed(hash(f"{enrollment.student_id}-{enrollment.class_id}-{record_date}"))
            roll = random.random()

            if roll < 0.85:
                status = AttendanceStatus.PRESENT
                reason_code = None
                reason_notes = None
            elif roll < 0.92:
                status = AttendanceStatus.ABSENT
                reason_code = random.choice([ReasonCode.ILLNESS, ReasonCode.FAMILY_EMERGENCY])
                reason_notes = None
            elif roll < 0.97:
                status = AttendanceStatus.LATE
                reason_code = ReasonCode.OTHER
                reason_notes = "Traffic delay"
            else:
                status = AttendanceStatus.EXCUSED
                reason_code = ReasonCode.MEDICAL_APPOINTMENT
                reason_notes = None

            record_id = str(uuid.uuid4())
            marked_at = datetime.combine(record_date, datetime.min.time().replace(hour=8, minute=30))

            _store["attendance_records"][record_id] = AttendanceRecord(
                id=record_id,
                student_id=enrollment.student_id,
                class_id=enrollment.class_id,
                date=record_date,
                status=status,
                reason_code=reason_code,
                reason_notes=reason_notes,
                marked_by=teacher_id,
                marked_at=marked_at,
                updated_by=None,
                updated_at=None,
            )

            # Create notifications for absences/late
            if status in [AttendanceStatus.ABSENT, AttendanceStatus.LATE, AttendanceStatus.EXCUSED]:
                # Find parent(s) for this student
                for sp in _store["student_parents"]:
                    if sp.student_id == enrollment.student_id:
                        parent = _store["parents"].get(sp.parent_id)
                        student = _store["students"].get(enrollment.student_id)
                        if parent and parent.is_active and student:
                            notif_id = str(uuid.uuid4())
                            notif_type = NotificationType.ABSENCE if status == AttendanceStatus.ABSENT else (
                                NotificationType.LATE if status == AttendanceStatus.LATE else NotificationType.EXCUSED
                            )
                            _store["notifications"][notif_id] = Notification(
                                id=notif_id,
                                parent_id=sp.parent_id,
                                student_id=enrollment.student_id,
                                attendance_record_id=record_id,
                                type=notif_type,
                                title=f"{student.first_name} was marked {status.value.lower()}",
                                message=f"Your child {student.first_name} {student.last_name} was marked {status.value.lower()} on {record_date.strftime('%B %d, %Y')}.",
                                is_read=random.random() > 0.5,
                                read_at=marked_at if random.random() > 0.5 else None,
                                created_at=marked_at,
                            )


# ============ Auth Functions ============
def authenticate_user(email: str, password: str) -> Optional[User]:
    """Authenticate user by email/password. For demo, any password works."""
    for user in _store["users"].values():
        if user.email == email and user.is_active:
            return user
    return None


def create_session(user_id: str) -> str:
    """Create a new session for a user."""
    token = str(uuid.uuid4())
    _sessions[token] = user_id
    return token


def get_user_from_session(token: str) -> Optional[User]:
    """Get user from session token."""
    user_id = _sessions.get(token)
    if user_id:
        return _store["users"].get(user_id)
    return None


def destroy_session(token: str) -> bool:
    """Destroy a session."""
    if token in _sessions:
        del _sessions[token]
        return True
    return False


# ============ Teacher Functions ============
def get_teacher_classes(teacher_id: str) -> list[Class]:
    """Get all classes assigned to a teacher."""
    class_ids = set()
    for ta in _store["teacher_assignments"].values():
        if ta.teacher_id == teacher_id:
            class_ids.add(ta.class_id)

    return [
        _store["classes"][cid] for cid in class_ids
        if cid in _store["classes"] and _store["classes"][cid].is_active
    ]


def get_class_students(class_id: str) -> list[Student]:
    """Get all active students enrolled in a class, sorted by last name."""
    student_ids = set()
    for e in _store["enrollments"].values():
        if e.class_id == class_id and e.is_active:
            student_ids.add(e.student_id)

    students = [
        _store["students"][sid] for sid in student_ids
        if sid in _store["students"] and _store["students"][sid].is_active
    ]

    return sorted(students, key=lambda s: (s.last_name, s.first_name))


def get_class_by_id(class_id: str) -> Optional[Class]:
    """Get a class by ID."""
    return _store["classes"].get(class_id)


def get_student_by_id(student_id: str) -> Optional[Student]:
    """Get a student by ID."""
    return _store["students"].get(student_id)


def get_user_by_id(user_id: str) -> Optional[User]:
    """Get a user by ID."""
    return _store["users"].get(user_id)


def get_parent_by_id(parent_id: str) -> Optional[Parent]:
    """Get a parent by ID."""
    return _store["parents"].get(parent_id)


# ============ Attendance Functions ============
def get_attendance_for_class_date(class_id: str, target_date: date) -> list[AttendanceRecord]:
    """Get all attendance records for a class on a specific date."""
    records = []
    for ar in _store["attendance_records"].values():
        if ar.class_id == class_id and ar.date == target_date:
            records.append(ar)
    return records


def get_attendance_record_by_id(record_id: str) -> Optional[AttendanceRecord]:
    """Get an attendance record by ID."""
    return _store["attendance_records"].get(record_id)


def create_or_update_attendance(
    student_id: str,
    class_id: str,
    target_date: date,
    status: AttendanceStatus,
    reason_code: Optional[ReasonCode],
    reason_notes: Optional[str],
    marked_by: str,
) -> AttendanceRecord:
    """Create or update an attendance record."""
    # Check if record already exists
    existing = None
    for ar in _store["attendance_records"].values():
        if ar.student_id == student_id and ar.class_id == class_id and ar.date == target_date:
            existing = ar
            break

    now = _now()
    if existing:
        # Update existing record
        updated = AttendanceRecord(
            id=existing.id,
            student_id=student_id,
            class_id=class_id,
            date=target_date,
            status=status,
            reason_code=reason_code,
            reason_notes=reason_notes,
            marked_by=existing.marked_by,
            marked_at=existing.marked_at,
            updated_by=marked_by,
            updated_at=now,
        )
        _store["attendance_records"][existing.id] = updated
        return updated
    else:
        # Create new record
        record_id = str(uuid.uuid4())
        record = AttendanceRecord(
            id=record_id,
            student_id=student_id,
            class_id=class_id,
            date=target_date,
            status=status,
            reason_code=reason_code,
            reason_notes=reason_notes,
            marked_by=marked_by,
            marked_at=now,
            updated_by=None,
            updated_at=None,
        )
        _store["attendance_records"][record_id] = record
        return record


def update_attendance_record(
    record_id: str,
    status: Optional[AttendanceStatus],
    reason_code: Optional[ReasonCode],
    reason_notes: Optional[str],
    updated_by: str,
) -> Optional[AttendanceRecord]:
    """Update an existing attendance record."""
    existing = _store["attendance_records"].get(record_id)
    if not existing:
        return None

    now = _now()
    updated = AttendanceRecord(
        id=existing.id,
        student_id=existing.student_id,
        class_id=existing.class_id,
        date=existing.date,
        status=status if status is not None else existing.status,
        reason_code=reason_code if reason_code is not None else existing.reason_code,
        reason_notes=reason_notes if reason_notes is not None else existing.reason_notes,
        marked_by=existing.marked_by,
        marked_at=existing.marked_at,
        updated_by=updated_by,
        updated_at=now,
    )
    _store["attendance_records"][record_id] = updated
    return updated


# ============ Notification Functions ============
def create_notification(
    parent_id: str,
    student_id: str,
    attendance_record_id: str,
    notif_type: NotificationType,
    title: str,
    message: str,
) -> Notification:
    """Create a new notification."""
    notif_id = str(uuid.uuid4())
    now = _now()
    notif = Notification(
        id=notif_id,
        parent_id=parent_id,
        student_id=student_id,
        attendance_record_id=attendance_record_id,
        type=notif_type,
        title=title,
        message=message,
        is_read=False,
        read_at=None,
        created_at=now,
    )
    _store["notifications"][notif_id] = notif
    return notif


def get_parents_for_student(student_id: str) -> list[Parent]:
    """Get all active parents for a student."""
    parents = []
    for sp in _store["student_parents"]:
        if sp.student_id == student_id:
            parent = _store["parents"].get(sp.parent_id)
            if parent and parent.is_active:
                parents.append(parent)
    return parents


def get_all_notifications() -> list[Notification]:
    """Get all notifications."""
    return list(_store["notifications"].values())


def get_notifications_for_parent(parent_id: str) -> list[Notification]:
    """Get all notifications for a parent."""
    return [n for n in _store["notifications"].values() if n.parent_id == parent_id]


def mark_notification_read(notif_id: str) -> Optional[Notification]:
    """Mark a notification as read."""
    notif = _store["notifications"].get(notif_id)
    if not notif:
        return None

    now = _now()
    updated = Notification(
        id=notif.id,
        parent_id=notif.parent_id,
        student_id=notif.student_id,
        attendance_record_id=notif.attendance_record_id,
        type=notif.type,
        title=notif.title,
        message=notif.message,
        is_read=True,
        read_at=now,
        created_at=notif.created_at,
    )
    _store["notifications"][notif_id] = updated
    return updated


# ============ Admin/Report Functions ============
def get_all_classes() -> list[Class]:
    """Get all classes."""
    return [c for c in _store["classes"].values() if c.is_active]


def get_all_students() -> list[Student]:
    """Get all students."""
    return [s for s in _store["students"].values() if s.is_active]


def get_attendance_records_filtered(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    class_id: Optional[str] = None,
    grade_level: Optional[str] = None,
    student_id: Optional[str] = None,
    status: Optional[AttendanceStatus] = None,
) -> list[AttendanceRecord]:
    """Get attendance records with optional filters."""
    records = []
    for ar in _store["attendance_records"].values():
        # Apply filters
        if start_date and ar.date < start_date:
            continue
        if end_date and ar.date > end_date:
            continue
        if class_id and ar.class_id != class_id:
            continue
        if student_id and ar.student_id != student_id:
            continue
        if status and ar.status != status:
            continue
        if grade_level:
            student = _store["students"].get(ar.student_id)
            if not student or student.grade_level != grade_level:
                continue
        records.append(ar)

    return sorted(records, key=lambda r: (r.date, r.class_id, r.student_id), reverse=True)


def get_grade_levels() -> list[str]:
    """Get unique grade levels."""
    return list(set(s.grade_level for s in _store["students"].values() if s.is_active))


def get_student_count_for_class(class_id: str) -> int:
    """Get count of active students enrolled in a class."""
    count = 0
    for e in _store["enrollments"].values():
        if e.class_id == class_id and e.is_active:
            student = _store["students"].get(e.student_id)
            if student and student.is_active:
                count += 1
    return count


def get_daily_submission_status(target_date: date) -> list[dict]:
    """Get submission status for all classes on a given date."""
    results = []
    for class_obj in _store["classes"].values():
        if not class_obj.is_active:
            continue

        # Find the primary teacher
        teacher_name = "Unknown"
        for ta in _store["teacher_assignments"].values():
            if ta.class_id == class_obj.id and ta.is_primary:
                teacher = _store["users"].get(ta.teacher_id)
                if teacher:
                    teacher_name = f"{teacher.first_name} {teacher.last_name}"
                break

        # Check if attendance was submitted
        submitted = False
        submitted_at = None
        for ar in _store["attendance_records"].values():
            if ar.class_id == class_obj.id and ar.date == target_date:
                submitted = True
                submitted_at = ar.marked_at
                break

        results.append({
            "class": class_obj,
            "teacher_name": teacher_name,
            "submitted": submitted,
            "submitted_at": submitted_at,
        })

    return results


def calculate_attendance_statistics(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> dict:
    """Calculate attendance statistics for a date range."""
    records = get_attendance_records_filtered(start_date=start_date, end_date=end_date)

    total_present = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
    total_absent = sum(1 for r in records if r.status == AttendanceStatus.ABSENT)
    total_late = sum(1 for r in records if r.status == AttendanceStatus.LATE)
    total_excused = sum(1 for r in records if r.status == AttendanceStatus.EXCUSED)
    total_records = len(records)

    # Calculate rates
    attendance_rate = (total_present + total_late + total_excused) / total_records if total_records > 0 else 0

    # Find chronic absentees (>10% absence rate)
    student_absence_counts: dict[str, tuple[int, int]] = {}  # student_id -> (absent_count, total_count)
    for r in records:
        if r.student_id not in student_absence_counts:
            student_absence_counts[r.student_id] = (0, 0)
        absent, total = student_absence_counts[r.student_id]
        if r.status == AttendanceStatus.ABSENT:
            absent += 1
        total += 1
        student_absence_counts[r.student_id] = (absent, total)

    chronic_absent_ids = [
        sid for sid, (absent, total) in student_absence_counts.items()
        if total > 0 and (absent / total) > 0.10
    ]

    chronic_students = [
        _store["students"][sid] for sid in chronic_absent_ids
        if sid in _store["students"]
    ]

    return {
        "attendance_rate": attendance_rate,
        "total_students": len(set(r.student_id for r in records)),
        "total_present": total_present,
        "total_absent": total_absent,
        "total_late": total_late,
        "total_excused": total_excused,
        "chronic_students": chronic_students,
    }


# Seed on module load
_seed()
