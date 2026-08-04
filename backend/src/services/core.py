"""In-memory store and CRUD operations for STU Student Attendance System."""

import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    AttendanceAuditLog,
    AttendanceEntry,
    AttendanceEntryStatus,
    AttendanceRecord,
    AttendanceRecordStatus,
    Classroom,
    Student,
    StudentStatus,
    Teacher,
    TeacherSession,
    TeacherStatus,
)

# In-memory data store
_store: dict = {
    "teachers": {},
    "students": {},
    "classrooms": {},
    "teacher_classrooms": {},  # teacherId -> list of classroomIds
    "student_classrooms": {},  # classroomId -> list of studentIds
    "attendance_records": {},
    "attendance_entries": {},
    "attendance_audit_logs": {},
    "sessions": {},  # token -> session
    "teacher_passwords": {},  # teacherId -> hashed password (simulated)
}


def _now() -> datetime:
    """Get current UTC datetime."""
    return datetime.utcnow()


def _today() -> date:
    """Get current date."""
    return date.today()


# Session Management
def create_session(teacher_id: str) -> TeacherSession:
    """Create a new session for a teacher."""
    token = str(uuid.uuid4())
    session = TeacherSession(
        id=str(uuid.uuid4()),
        teacherId=teacher_id,
        token=token,
        expiresAt=_now() + timedelta(hours=8),
        createdAt=_now(),
    )
    _store["sessions"][token] = session
    return session


def get_session(token: str) -> Optional[TeacherSession]:
    """Get a session by token."""
    session = _store["sessions"].get(token)
    if session and session.expiresAt > _now():
        return session
    return None


def delete_session(token: str) -> bool:
    """Delete a session."""
    if token in _store["sessions"]:
        del _store["sessions"][token]
        return True
    return False


def validate_teacher_credentials(email: str, password: str) -> Optional[Teacher]:
    """Validate teacher login credentials."""
    for teacher in _store["teachers"].values():
        if teacher.email == email:
            # In production, use bcrypt. For demo, simple check.
            stored_password = _store["teacher_passwords"].get(teacher.id)
            if stored_password == password:
                return teacher
    return None


# Teacher Operations
def get_teacher(teacher_id: str) -> Optional[Teacher]:
    """Get a teacher by ID."""
    return _store["teachers"].get(teacher_id)


def get_teacher_classrooms(teacher_id: str) -> list[str]:
    """Get classroom IDs assigned to a teacher."""
    return _store["teacher_classrooms"].get(teacher_id, [])


# Classroom Operations
def get_classroom(classroom_id: str) -> Optional[Classroom]:
    """Get a classroom by ID."""
    return _store["classrooms"].get(classroom_id)


def get_classroom_students(classroom_id: str) -> list[Student]:
    """Get all students in a classroom, sorted by last name."""
    student_ids = _store["student_classrooms"].get(classroom_id, [])
    students = [_store["students"].get(sid) for sid in student_ids]
    students = [s for s in students if s is not None and s.status == StudentStatus.ACTIVE]
    return sorted(students, key=lambda s: (s.lastName.lower(), s.firstName.lower()))


def get_classroom_student_count(classroom_id: str) -> int:
    """Get count of active students in a classroom."""
    return len(get_classroom_students(classroom_id))


# Attendance Operations
def get_attendance_record(classroom_id: str, record_date: date) -> Optional[AttendanceRecord]:
    """Get attendance record for a classroom on a specific date."""
    for record in _store["attendance_records"].values():
        if record.classroomId == classroom_id and record.date == record_date:
            return record
    return None


def get_attendance_record_by_id(record_id: str) -> Optional[AttendanceRecord]:
    """Get attendance record by ID."""
    return _store["attendance_records"].get(record_id)


def get_attendance_entries(record_id: str) -> list[AttendanceEntry]:
    """Get all attendance entries for a record."""
    return [e for e in _store["attendance_entries"].values() if e.attendanceRecordId == record_id]


def create_attendance_record(
    classroom_id: str,
    record_date: date,
    entries: list[dict],
    teacher_id: str,
    submit: bool = True,
) -> AttendanceRecord:
    """Create or update attendance record with entries."""
    existing = get_attendance_record(classroom_id, record_date)
    
    if existing:
        record_id = existing.id
        # Update existing record
        existing_dict = existing.model_dump()
        existing_dict["updatedAt"] = _now()
        if submit:
            existing_dict["status"] = AttendanceRecordStatus.SUBMITTED
            existing_dict["submittedAt"] = _now()
            existing_dict["submittedBy"] = teacher_id
        record = AttendanceRecord(**existing_dict)
        _store["attendance_records"][record_id] = record
    else:
        record_id = str(uuid.uuid4())
        record = AttendanceRecord(
            id=record_id,
            classroomId=classroom_id,
            date=record_date,
            status=AttendanceRecordStatus.SUBMITTED if submit else AttendanceRecordStatus.DRAFT,
            submittedBy=teacher_id if submit else None,
            submittedAt=_now() if submit else None,
            updatedAt=_now(),
            createdAt=_now(),
        )
        _store["attendance_records"][record_id] = record
    
    # Create/Update entries
    for entry_data in entries:
        student_id = entry_data["studentId"]
        status = entry_data["status"]
        
        # Check for existing entry
        existing_entry = None
        for e in _store["attendance_entries"].values():
            if e.attendanceRecordId == record_id and e.studentId == student_id:
                existing_entry = e
                break
        
        if existing_entry:
            old_status = existing_entry.status
            # Update entry
            entry = AttendanceEntry(
                id=existing_entry.id,
                attendanceRecordId=record_id,
                studentId=student_id,
                status=AttendanceEntryStatus(status),
                markedAt=_now(),
                createdAt=existing_entry.createdAt,
            )
            _store["attendance_entries"][entry.id] = entry
            
            # Create audit log if status changed
            if old_status != status:
                audit_log = AttendanceAuditLog(
                    id=str(uuid.uuid4()),
                    attendanceEntryId=entry.id,
                    previousStatus=old_status,
                    newStatus=AttendanceEntryStatus(status),
                    changedBy=teacher_id,
                    changedAt=_now(),
                    reason=None,
                )
                _store["attendance_audit_logs"][audit_log.id] = audit_log
        else:
            entry = AttendanceEntry(
                id=str(uuid.uuid4()),
                attendanceRecordId=record_id,
                studentId=student_id,
                status=AttendanceEntryStatus(status),
                markedAt=_now(),
                createdAt=_now(),
            )
            _store["attendance_entries"][entry.id] = entry
    
    return record


def get_attendance_history(
    classroom_id: str, start_date: date, end_date: date
) -> list[AttendanceRecord]:
    """Get attendance records for a classroom within a date range."""
    records = []
    for record in _store["attendance_records"].values():
        if (
            record.classroomId == classroom_id
            and start_date <= record.date <= end_date
        ):
            records.append(record)
    return sorted(records, key=lambda r: r.date, reverse=True)


def get_classroom_attendance_status(classroom_id: str, check_date: date) -> str:
    """Get attendance status for a classroom on a specific date."""
    record = get_attendance_record(classroom_id, check_date)
    if not record:
        return "PENDING"
    if record.status == AttendanceRecordStatus.SUBMITTED:
        return "COMPLETE"
    return "DRAFT"


def get_student(student_id: str) -> Optional[Student]:
    """Get a student by ID."""
    return _store["students"].get(student_id)


def _seed():
    """Seed the database with initial data."""
    if _store["teachers"]:
        return  # Already seeded
    
    now = _now()
    
    # Create teachers
    teacher1_id = str(uuid.uuid4())
    teacher2_id = str(uuid.uuid4())
    
    _store["teachers"][teacher1_id] = Teacher(
        id=teacher1_id,
        email="john.smith@stu.edu",
        firstName="John",
        lastName="Smith",
        status=TeacherStatus.ACTIVE,
        createdAt=now,
        updatedAt=now,
    )
    _store["teacher_passwords"][teacher1_id] = "Password123"
    
    _store["teachers"][teacher2_id] = Teacher(
        id=teacher2_id,
        email="jane.doe@stu.edu",
        firstName="Jane",
        lastName="Doe",
        status=TeacherStatus.ACTIVE,
        createdAt=now,
        updatedAt=now,
    )
    _store["teacher_passwords"][teacher2_id] = "Password123"
    
    # Create classrooms
    classroom1_id = str(uuid.uuid4())
    classroom2_id = str(uuid.uuid4())
    classroom3_id = str(uuid.uuid4())
    
    _store["classrooms"][classroom1_id] = Classroom(
        id=classroom1_id,
        name="Grade 5 - Section A",
        gradeLevel="5",
        academicYear="2024-2025",
        createdAt=now,
    )
    
    _store["classrooms"][classroom2_id] = Classroom(
        id=classroom2_id,
        name="Grade 5 - Section B",
        gradeLevel="5",
        academicYear="2024-2025",
        createdAt=now,
    )
    
    _store["classrooms"][classroom3_id] = Classroom(
        id=classroom3_id,
        name="Grade 6 - Section A",
        gradeLevel="6",
        academicYear="2024-2025",
        createdAt=now,
    )
    
    # Assign classrooms to teachers
    _store["teacher_classrooms"][teacher1_id] = [classroom1_id, classroom2_id]
    _store["teacher_classrooms"][teacher2_id] = [classroom3_id]
    
    # Create students
    student_names = [
        ("Emma", "Anderson"),
        ("Liam", "Brown"),
        ("Olivia", "Clark"),
        ("Noah", "Davis"),
        ("Ava", "Evans"),
        ("William", "Foster"),
        ("Sophia", "Garcia"),
        ("James", "Harris"),
        ("Isabella", "Jackson"),
        ("Oliver", "King"),
        ("Mia", "Lee"),
        ("Benjamin", "Martinez"),
        ("Charlotte", "Nelson"),
        ("Elijah", "O'Brien"),
        ("Amelia", "Parker"),
        ("Lucas", "Quinn"),
        ("Harper", "Robinson"),
        ("Mason", "Scott"),
        ("Evelyn", "Taylor"),
        ("Logan", "Underwood"),
    ]
    
    classroom1_students = []
    classroom2_students = []
    classroom3_students = []
    
    for i, (first_name, last_name) in enumerate(student_names):
        student_id = str(uuid.uuid4())
        student_code = f"STU{2024001 + i}"
        
        _store["students"][student_id] = Student(
            id=student_id,
            studentCode=student_code,
            firstName=first_name,
            lastName=last_name,
            dateOfBirth=date(2014, (i % 12) + 1, (i % 28) + 1),
            status=StudentStatus.ACTIVE,
            createdAt=now,
            updatedAt=now,
        )
        
        # Distribute students across classrooms
        if i < 8:
            classroom1_students.append(student_id)
        elif i < 15:
            classroom2_students.append(student_id)
        else:
            classroom3_students.append(student_id)
    
    _store["student_classrooms"][classroom1_id] = classroom1_students
    _store["student_classrooms"][classroom2_id] = classroom2_students
    _store["student_classrooms"][classroom3_id] = classroom3_students
    
    # Create some historical attendance records
    yesterday = _today() - timedelta(days=1)
    two_days_ago = _today() - timedelta(days=2)
    
    # Yesterday's attendance for classroom 1 (submitted)
    record1_id = str(uuid.uuid4())
    _store["attendance_records"][record1_id] = AttendanceRecord(
        id=record1_id,
        classroomId=classroom1_id,
        date=yesterday,
        status=AttendanceRecordStatus.SUBMITTED,
        submittedBy=teacher1_id,
        submittedAt=datetime.combine(yesterday, datetime.min.time().replace(hour=9, minute=30)),
        updatedAt=datetime.combine(yesterday, datetime.min.time().replace(hour=9, minute=30)),
        createdAt=datetime.combine(yesterday, datetime.min.time().replace(hour=9, minute=0)),
    )
    
    for i, student_id in enumerate(classroom1_students):
        entry_id = str(uuid.uuid4())
        _store["attendance_entries"][entry_id] = AttendanceEntry(
            id=entry_id,
            attendanceRecordId=record1_id,
            studentId=student_id,
            status=AttendanceEntryStatus.ABSENT if i == 2 else AttendanceEntryStatus.PRESENT,
            markedAt=datetime.combine(yesterday, datetime.min.time().replace(hour=9, minute=15)),
            createdAt=datetime.combine(yesterday, datetime.min.time().replace(hour=9, minute=15)),
        )
    
    # Two days ago attendance for classroom 1
    record2_id = str(uuid.uuid4())
    _store["attendance_records"][record2_id] = AttendanceRecord(
        id=record2_id,
        classroomId=classroom1_id,
        date=two_days_ago,
        status=AttendanceRecordStatus.SUBMITTED,
        submittedBy=teacher1_id,
        submittedAt=datetime.combine(two_days_ago, datetime.min.time().replace(hour=9, minute=25)),
        updatedAt=datetime.combine(two_days_ago, datetime.min.time().replace(hour=9, minute=25)),
        createdAt=datetime.combine(two_days_ago, datetime.min.time().replace(hour=9, minute=0)),
    )
    
    for i, student_id in enumerate(classroom1_students):
        entry_id = str(uuid.uuid4())
        _store["attendance_entries"][entry_id] = AttendanceEntry(
            id=entry_id,
            attendanceRecordId=record2_id,
            studentId=student_id,
            status=AttendanceEntryStatus.PRESENT,
            markedAt=datetime.combine(two_days_ago, datetime.min.time().replace(hour=9, minute=10)),
            createdAt=datetime.combine(two_days_ago, datetime.min.time().replace(hour=9, minute=10)),
        )


# Run seed on module import
_seed()
