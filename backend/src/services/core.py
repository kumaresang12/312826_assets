"""In-memory data store and CRUD operations for the Daily Attendance System."""
import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    AttendanceAuditLog,
    AttendanceRecord,
    AttendanceStatus,
    AuditAction,
    Course,
    Department,
    Enrollment,
    EnrollmentStatus,
    FacultySection,
    Section,
    Student,
    User,
    UserRole,
)

# In-memory store
_store: dict = {
    "departments": {},
    "courses": {},
    "sections": {},
    "students": {},
    "users": {},
    "faculty_sections": {},
    "enrollments": {},
    "attendance_records": {},
    "audit_logs": {},
}


def _now() -> datetime:
    return datetime.utcnow()


def _new_id() -> str:
    return str(uuid.uuid4())


# Department CRUD
def create_department(code: str, name: str) -> Department:
    dept_id = _new_id()
    now = _now()
    dept = Department(
        department_id=dept_id,
        code=code,
        name=name,
        created_at=now,
        updated_at=now,
    )
    _store["departments"][dept_id] = dept
    return dept


def get_department(department_id: str) -> Optional[Department]:
    return _store["departments"].get(department_id)


def get_all_departments() -> list[Department]:
    return list(_store["departments"].values())


# Course CRUD
def create_course(code: str, name: str, credits: int, department_id: str) -> Course:
    course_id = _new_id()
    now = _now()
    course = Course(
        course_id=course_id,
        code=code,
        name=name,
        credits=credits,
        department_id=department_id,
        is_active=True,
        created_at=now,
        updated_at=now,
    )
    _store["courses"][course_id] = course
    return course


def get_course(course_id: str) -> Optional[Course]:
    return _store["courses"].get(course_id)


def get_all_courses() -> list[Course]:
    return list(_store["courses"].values())


def get_courses_by_department(department_id: str) -> list[Course]:
    return [c for c in _store["courses"].values() if c.department_id == department_id]


# Section CRUD
def create_section(
    course_id: str, name: str, academic_year: str, semester: str, capacity: int
) -> Section:
    section_id = _new_id()
    now = _now()
    section = Section(
        section_id=section_id,
        course_id=course_id,
        name=name,
        academic_year=academic_year,
        semester=semester,
        capacity=capacity,
        created_at=now,
        updated_at=now,
    )
    _store["sections"][section_id] = section
    return section


def get_section(section_id: str) -> Optional[Section]:
    return _store["sections"].get(section_id)


def get_all_sections() -> list[Section]:
    return list(_store["sections"].values())


def get_sections_by_course(course_id: str) -> list[Section]:
    return [s for s in _store["sections"].values() if s.course_id == course_id]


# Student CRUD
def create_student(
    roll_number: str,
    first_name: str,
    last_name: str,
    email: str,
    department_id: str,
    enrollment_year: int,
    photo_url: Optional[str] = None,
) -> Student:
    student_id = _new_id()
    now = _now()
    student = Student(
        student_id=student_id,
        roll_number=roll_number,
        first_name=first_name,
        last_name=last_name,
        email=email,
        department_id=department_id,
        enrollment_year=enrollment_year,
        photo_url=photo_url,
        is_active=True,
        created_at=now,
        updated_at=now,
    )
    _store["students"][student_id] = student
    return student


def get_student(student_id: str) -> Optional[Student]:
    return _store["students"].get(student_id)


def get_all_students() -> list[Student]:
    return list(_store["students"].values())


def get_students_by_department(department_id: str) -> list[Student]:
    return [s for s in _store["students"].values() if s.department_id == department_id]


# User CRUD
def create_user(
    email: str,
    role: UserRole,
    first_name: str,
    last_name: str,
    department_id: Optional[str] = None,
) -> User:
    user_id = _new_id()
    now = _now()
    user = User(
        user_id=user_id,
        email=email,
        role=role,
        first_name=first_name,
        last_name=last_name,
        department_id=department_id,
        is_active=True,
        last_login=None,
        created_at=now,
        updated_at=now,
    )
    _store["users"][user_id] = user
    return user


def get_user(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def get_all_users() -> list[User]:
    return list(_store["users"].values())


def get_user_by_email(email: str) -> Optional[User]:
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


# Faculty Section Assignment CRUD
def create_faculty_section(
    user_id: str, section_id: str, academic_year: str, is_primary: bool = False
) -> FacultySection:
    fs_id = _new_id()
    now = _now()
    fs = FacultySection(
        id=fs_id,
        user_id=user_id,
        section_id=section_id,
        academic_year=academic_year,
        is_primary=is_primary,
        created_at=now,
    )
    _store["faculty_sections"][fs_id] = fs
    return fs


def get_faculty_sections(user_id: str) -> list[FacultySection]:
    return [fs for fs in _store["faculty_sections"].values() if fs.user_id == user_id]


def get_sections_for_faculty(user_id: str) -> list[Section]:
    faculty_sections = get_faculty_sections(user_id)
    section_ids = {fs.section_id for fs in faculty_sections}
    return [s for s in _store["sections"].values() if s.section_id in section_ids]


# Enrollment CRUD
def create_enrollment(
    student_id: str,
    section_id: str,
    enrollment_date: date,
    status: EnrollmentStatus = EnrollmentStatus.ACTIVE,
) -> Enrollment:
    enrollment_id = _new_id()
    now = _now()
    enrollment = Enrollment(
        enrollment_id=enrollment_id,
        student_id=student_id,
        section_id=section_id,
        enrollment_date=enrollment_date,
        status=status,
        created_at=now,
        updated_at=now,
    )
    _store["enrollments"][enrollment_id] = enrollment
    return enrollment


def get_enrollment(enrollment_id: str) -> Optional[Enrollment]:
    return _store["enrollments"].get(enrollment_id)


def get_enrollments_by_section(section_id: str) -> list[Enrollment]:
    return [
        e
        for e in _store["enrollments"].values()
        if e.section_id == section_id and e.status == EnrollmentStatus.ACTIVE
    ]


def get_students_by_section(section_id: str) -> list[Student]:
    enrollments = get_enrollments_by_section(section_id)
    student_ids = {e.student_id for e in enrollments}
    students = [s for s in _store["students"].values() if s.student_id in student_ids]
    # Sort by roll number
    return sorted(students, key=lambda s: s.roll_number)


# Attendance CRUD
def create_attendance_record(
    section_id: str,
    student_id: str,
    attendance_date: date,
    status: AttendanceStatus,
    marked_by: str,
) -> AttendanceRecord:
    attendance_id = _new_id()
    now = _now()
    record = AttendanceRecord(
        attendance_id=attendance_id,
        section_id=section_id,
        student_id=student_id,
        date=attendance_date,
        status=status,
        marked_by=marked_by,
        marked_at=now,
        created_at=now,
        updated_at=now,
    )
    _store["attendance_records"][attendance_id] = record
    # Create audit log
    create_audit_log(attendance_id, AuditAction.CREATE, None, status, marked_by)
    return record


def get_attendance_record(attendance_id: str) -> Optional[AttendanceRecord]:
    return _store["attendance_records"].get(attendance_id)


def get_attendance_for_section_date(
    section_id: str, attendance_date: date
) -> list[AttendanceRecord]:
    return [
        r
        for r in _store["attendance_records"].values()
        if r.section_id == section_id and r.date == attendance_date
    ]


def get_attendance_for_student(student_id: str) -> list[AttendanceRecord]:
    return [r for r in _store["attendance_records"].values() if r.student_id == student_id]


def update_attendance_record(
    attendance_id: str, new_status: AttendanceStatus, updated_by: str
) -> Optional[AttendanceRecord]:
    record = _store["attendance_records"].get(attendance_id)
    if not record:
        return None
    old_status = record.status
    now = _now()
    updated_record = AttendanceRecord(
        attendance_id=record.attendance_id,
        section_id=record.section_id,
        student_id=record.student_id,
        date=record.date,
        status=new_status,
        marked_by=record.marked_by,
        marked_at=record.marked_at,
        created_at=record.created_at,
        updated_at=now,
    )
    _store["attendance_records"][attendance_id] = updated_record
    # Create audit log
    create_audit_log(attendance_id, AuditAction.UPDATE, old_status, new_status, updated_by)
    return updated_record


def check_attendance_exists(section_id: str, attendance_date: date) -> bool:
    records = get_attendance_for_section_date(section_id, attendance_date)
    return len(records) > 0


# Audit Log CRUD
def create_audit_log(
    attendance_id: str,
    action: AuditAction,
    old_status: Optional[AttendanceStatus],
    new_status: Optional[AttendanceStatus],
    changed_by: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> AttendanceAuditLog:
    log_id = _new_id()
    now = _now()
    log = AttendanceAuditLog(
        log_id=log_id,
        attendance_id=attendance_id,
        action=action,
        old_status=old_status,
        new_status=new_status,
        changed_by=changed_by,
        changed_at=now,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    _store["audit_logs"][log_id] = log
    return log


def get_audit_logs_for_attendance(attendance_id: str) -> list[AttendanceAuditLog]:
    return [log for log in _store["audit_logs"].values() if log.attendance_id == attendance_id]


# Analytics helpers
def get_all_attendance_records() -> list[AttendanceRecord]:
    return list(_store["attendance_records"].values())


def get_attendance_in_date_range(
    from_date: date, to_date: date, section_id: Optional[str] = None
) -> list[AttendanceRecord]:
    records = []
    for r in _store["attendance_records"].values():
        if from_date <= r.date <= to_date:
            if section_id is None or r.section_id == section_id:
                records.append(r)
    return records


# Seed data
def _seed() -> None:
    if _store["departments"]:
        return  # Already seeded

    # Create departments
    cs_dept = create_department("CS", "Computer Science")
    ee_dept = create_department("EE", "Electrical Engineering")
    me_dept = create_department("ME", "Mechanical Engineering")
    ce_dept = create_department("CE", "Civil Engineering")

    # Create courses
    cs101 = create_course("CS101", "Introduction to Programming", 4, cs_dept.department_id)
    cs201 = create_course("CS201", "Data Structures & Algorithms", 4, cs_dept.department_id)
    cs301 = create_course("CS301", "Database Management Systems", 3, cs_dept.department_id)
    ee101 = create_course("EE101", "Circuit Theory", 4, ee_dept.department_id)
    ee201 = create_course("EE201", "Digital Electronics", 3, ee_dept.department_id)
    me101 = create_course("ME101", "Engineering Mechanics", 4, me_dept.department_id)
    ce101 = create_course("CE101", "Structural Analysis", 4, ce_dept.department_id)

    # Create sections
    cs101_a = create_section(cs101.course_id, "A", "2024-2025", "Fall", 60)
    cs101_b = create_section(cs101.course_id, "B", "2024-2025", "Fall", 60)
    cs201_a = create_section(cs201.course_id, "A", "2024-2025", "Fall", 50)
    cs301_a = create_section(cs301.course_id, "A", "2024-2025", "Fall", 45)
    ee101_a = create_section(ee101.course_id, "A", "2024-2025", "Fall", 55)
    ee201_a = create_section(ee201.course_id, "A", "2024-2025", "Fall", 50)
    me101_a = create_section(me101.course_id, "A", "2024-2025", "Fall", 60)
    ce101_a = create_section(ce101.course_id, "A", "2024-2025", "Fall", 55)

    # Create users (faculty, admin, dept head)
    admin_user = create_user(
        "admin@university.edu", UserRole.ADMIN, "System", "Administrator", None
    )
    faculty_john = create_user(
        "john.smith@university.edu",
        UserRole.FACULTY,
        "John",
        "Smith",
        cs_dept.department_id,
    )
    faculty_sarah = create_user(
        "sarah.johnson@university.edu",
        UserRole.FACULTY,
        "Sarah",
        "Johnson",
        cs_dept.department_id,
    )
    faculty_mike = create_user(
        "mike.wilson@university.edu",
        UserRole.FACULTY,
        "Mike",
        "Wilson",
        ee_dept.department_id,
    )
    dept_head_cs = create_user(
        "cs.head@university.edu",
        UserRole.DEPT_HEAD,
        "Robert",
        "Brown",
        cs_dept.department_id,
    )
    dept_head_ee = create_user(
        "ee.head@university.edu",
        UserRole.DEPT_HEAD,
        "Linda",
        "Davis",
        ee_dept.department_id,
    )

    # Assign faculty to sections
    create_faculty_section(faculty_john.user_id, cs101_a.section_id, "2024-2025", True)
    create_faculty_section(faculty_john.user_id, cs201_a.section_id, "2024-2025", True)
    create_faculty_section(faculty_sarah.user_id, cs101_b.section_id, "2024-2025", True)
    create_faculty_section(faculty_sarah.user_id, cs301_a.section_id, "2024-2025", True)
    create_faculty_section(faculty_mike.user_id, ee101_a.section_id, "2024-2025", True)
    create_faculty_section(faculty_mike.user_id, ee201_a.section_id, "2024-2025", True)

    # Create students (20 students total for demo)
    student_names = [
        ("Alice", "Anderson"),
        ("Bob", "Baker"),
        ("Carol", "Chen"),
        ("David", "Davis"),
        ("Emma", "Evans"),
        ("Frank", "Foster"),
        ("Grace", "Garcia"),
        ("Henry", "Hill"),
        ("Ivy", "Irwin"),
        ("Jack", "Jones"),
        ("Kate", "Kim"),
        ("Leo", "Lee"),
        ("Mia", "Martinez"),
        ("Nathan", "Nelson"),
        ("Olivia", "O'Brien"),
        ("Peter", "Patel"),
        ("Quinn", "Quincy"),
        ("Rachel", "Roberts"),
        ("Sam", "Singh"),
        ("Tara", "Taylor"),
    ]

    students = []
    for i, (first, last) in enumerate(student_names, start=1):
        dept = [cs_dept, ee_dept][i % 2] if i <= 16 else [me_dept, ce_dept][i % 2]
        student = create_student(
            roll_number=f"2024{dept.code}{i:03d}",
            first_name=first,
            last_name=last,
            email=f"{first.lower()}.{last.lower()}@student.university.edu",
            department_id=dept.department_id,
            enrollment_year=2024,
            photo_url=None,
        )
        students.append(student)

    # Enroll students in sections
    today = date.today()
    enrollment_date = today - timedelta(days=60)

    # CS students in CS courses
    cs_students = [s for s in students if get_department(s.department_id).code == "CS"]
    for student in cs_students[:8]:
        create_enrollment(student.student_id, cs101_a.section_id, enrollment_date)
    for student in cs_students[8:]:
        create_enrollment(student.student_id, cs101_b.section_id, enrollment_date)
    for student in cs_students[:6]:
        create_enrollment(student.student_id, cs201_a.section_id, enrollment_date)
    for student in cs_students[:5]:
        create_enrollment(student.student_id, cs301_a.section_id, enrollment_date)

    # EE students in EE courses
    ee_students = [s for s in students if get_department(s.department_id).code == "EE"]
    for student in ee_students:
        create_enrollment(student.student_id, ee101_a.section_id, enrollment_date)
    for student in ee_students[:6]:
        create_enrollment(student.student_id, ee201_a.section_id, enrollment_date)

    # Create some historical attendance data (last 14 days)
    import random

    random.seed(42)  # Reproducible randomness

    sections_to_seed = [cs101_a, cs101_b, cs201_a, ee101_a]
    faculty_map = {
        cs101_a.section_id: faculty_john.user_id,
        cs101_b.section_id: faculty_sarah.user_id,
        cs201_a.section_id: faculty_john.user_id,
        ee101_a.section_id: faculty_mike.user_id,
    }

    for section in sections_to_seed:
        section_students = get_students_by_section(section.section_id)
        for days_ago in range(1, 15):
            attendance_date = today - timedelta(days=days_ago)
            # Skip weekends
            if attendance_date.weekday() >= 5:
                continue
            for student in section_students:
                # 85% chance of being present
                status = (
                    AttendanceStatus.PRESENT
                    if random.random() < 0.85
                    else AttendanceStatus.ABSENT
                )
                create_attendance_record(
                    section.section_id,
                    student.student_id,
                    attendance_date,
                    status,
                    faculty_map[section.section_id],
                )


# Run seed on module load
_seed()
