"""In-memory store and CRUD operations for Training & Course Management System."""

import uuid
from datetime import date, datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ActivityLog,
    Assignment,
    AssignmentStatus,
    Category,
    Certification,
    CertificationStatus,
    Course,
    CourseDifficulty,
    CourseStatus,
    Department,
    Enrollment,
    EnrollmentStatus,
    Instructor,
    InstructorStatus,
    Lesson,
    LessonProgress,
    LessonType,
    MandatoryCourse,
    Module,
    OverdueFrequency,
    ReminderSettings,
    TargetType,
    User,
    UserRole,
    UserStatus,
)

# In-memory store
_store: dict[str, dict[str, Any]] = {
    "users": {},
    "departments": {},
    "categories": {},
    "instructors": {},
    "courses": {},
    "modules": {},
    "lessons": {},
    "enrollments": {},
    "lesson_progress": {},
    "assignments": {},
    "certifications": {},
    "activity_logs": {},
    "mandatory_courses": {},
    "reminder_settings": {},
}


def _now() -> datetime:
    return datetime.utcnow()


def _gen_id() -> str:
    return str(uuid.uuid4())


# Department CRUD
def get_departments() -> list[Department]:
    return list(_store["departments"].values())


def get_department(dept_id: str) -> Optional[Department]:
    return _store["departments"].get(dept_id)


def create_department(name: str) -> Department:
    dept = Department(id=_gen_id(), name=name)
    _store["departments"][dept.id] = dept
    return dept


# User CRUD
def get_users() -> list[User]:
    return list(_store["users"].values())


def get_user(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[User]:
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


def get_users_by_department(dept_id: str) -> list[User]:
    return [u for u in _store["users"].values() if u.department_id == dept_id]


def get_users_by_role(role: UserRole) -> list[User]:
    return [u for u in _store["users"].values() if u.role == role]


# Category CRUD
def get_categories() -> list[Category]:
    return list(_store["categories"].values())


def get_category(cat_id: str) -> Optional[Category]:
    return _store["categories"].get(cat_id)


def create_category(name: str, color: str) -> Category:
    cat = Category(id=_gen_id(), name=name, color=color, created_at=_now())
    _store["categories"][cat.id] = cat
    return cat


def update_category(cat_id: str, name: Optional[str] = None, color: Optional[str] = None) -> Optional[Category]:
    cat = _store["categories"].get(cat_id)
    if not cat:
        return None
    if name:
        cat = Category(id=cat.id, name=name, color=cat.color, created_at=cat.created_at)
    if color:
        cat = Category(id=cat.id, name=cat.name, color=color, created_at=cat.created_at)
    _store["categories"][cat_id] = cat
    return cat


def delete_category(cat_id: str) -> bool:
    if cat_id in _store["categories"]:
        del _store["categories"][cat_id]
        return True
    return False


def get_courses_count_by_category(cat_id: str) -> int:
    return sum(1 for c in _store["courses"].values() if c.category_id == cat_id)


# Instructor CRUD
def get_instructors() -> list[Instructor]:
    return list(_store["instructors"].values())


def get_instructor(inst_id: str) -> Optional[Instructor]:
    return _store["instructors"].get(inst_id)


def create_instructor(name: str, email: str, bio: Optional[str] = None, avatar_url: Optional[str] = None) -> Instructor:
    inst = Instructor(
        id=_gen_id(),
        name=name,
        email=email,
        bio=bio,
        avatar_url=avatar_url,
        status=InstructorStatus.ACTIVE,
    )
    _store["instructors"][inst.id] = inst
    return inst


def update_instructor(inst_id: str, **kwargs) -> Optional[Instructor]:
    inst = _store["instructors"].get(inst_id)
    if not inst:
        return None
    updated = Instructor(
        id=inst.id,
        name=kwargs.get("name", inst.name),
        email=kwargs.get("email", inst.email),
        bio=kwargs.get("bio", inst.bio),
        avatar_url=kwargs.get("avatar_url", inst.avatar_url),
        status=kwargs.get("status", inst.status),
    )
    _store["instructors"][inst_id] = updated
    return updated


def delete_instructor(inst_id: str) -> bool:
    if inst_id in _store["instructors"]:
        del _store["instructors"][inst_id]
        return True
    return False


def get_courses_count_by_instructor(inst_id: str) -> int:
    return sum(1 for c in _store["courses"].values() if c.instructor_id == inst_id)


# Course CRUD
def get_courses() -> list[Course]:
    return list(_store["courses"].values())


def get_course(course_id: str) -> Optional[Course]:
    return _store["courses"].get(course_id)


def get_active_courses() -> list[Course]:
    return [c for c in _store["courses"].values() if c.status == CourseStatus.ACTIVE]


def update_course_status(course_id: str, status: CourseStatus) -> Optional[Course]:
    course = _store["courses"].get(course_id)
    if not course:
        return None
    updated = Course(
        id=course.id,
        title=course.title,
        description=course.description,
        category_id=course.category_id,
        instructor_id=course.instructor_id,
        duration_minutes=course.duration_minutes,
        difficulty=course.difficulty,
        thumbnail_url=course.thumbnail_url,
        banner_url=course.banner_url,
        status=status,
        created_at=course.created_at,
        updated_at=_now(),
    )
    _store["courses"][course_id] = updated
    return updated


def get_enrolled_count(course_id: str) -> int:
    return sum(1 for e in _store["enrollments"].values() if e.course_id == course_id)


# Module CRUD
def get_modules_by_course(course_id: str) -> list[Module]:
    modules = [m for m in _store["modules"].values() if m.course_id == course_id]
    return sorted(modules, key=lambda m: m.order_index)


# Lesson CRUD
def get_lessons_by_module(module_id: str) -> list[Lesson]:
    lessons = [l for l in _store["lessons"].values() if l.module_id == module_id]
    return sorted(lessons, key=lambda l: l.order_index)


def get_lesson(lesson_id: str) -> Optional[Lesson]:
    return _store["lessons"].get(lesson_id)


def get_all_lessons_by_course(course_id: str) -> list[Lesson]:
    module_ids = {m.id for m in get_modules_by_course(course_id)}
    return [l for l in _store["lessons"].values() if l.module_id in module_ids]


# Enrollment CRUD
def get_enrollments() -> list[Enrollment]:
    return list(_store["enrollments"].values())


def get_enrollment(enrollment_id: str) -> Optional[Enrollment]:
    return _store["enrollments"].get(enrollment_id)


def get_enrollment_by_user_course(user_id: str, course_id: str) -> Optional[Enrollment]:
    for e in _store["enrollments"].values():
        if e.user_id == user_id and e.course_id == course_id:
            return e
    return None


def get_enrollments_by_user(user_id: str) -> list[Enrollment]:
    return [e for e in _store["enrollments"].values() if e.user_id == user_id]


def get_enrollments_by_course(course_id: str) -> list[Enrollment]:
    return [e for e in _store["enrollments"].values() if e.course_id == course_id]


def create_enrollment(user_id: str, course_id: str, due_date: Optional[date] = None) -> Enrollment:
    enrollment = Enrollment(
        id=_gen_id(),
        user_id=user_id,
        course_id=course_id,
        due_date=due_date,
        enrolled_at=_now(),
        completed_at=None,
        status=EnrollmentStatus.NOT_STARTED,
        progress_percent=0.0,
    )
    _store["enrollments"][enrollment.id] = enrollment
    return enrollment


def update_enrollment(enrollment_id: str, **kwargs) -> Optional[Enrollment]:
    e = _store["enrollments"].get(enrollment_id)
    if not e:
        return None
    updated = Enrollment(
        id=e.id,
        user_id=e.user_id,
        course_id=e.course_id,
        due_date=kwargs.get("due_date", e.due_date),
        enrolled_at=e.enrolled_at,
        completed_at=kwargs.get("completed_at", e.completed_at),
        status=kwargs.get("status", e.status),
        progress_percent=kwargs.get("progress_percent", e.progress_percent),
    )
    _store["enrollments"][enrollment_id] = updated
    return updated


def delete_enrollment(enrollment_id: str) -> bool:
    if enrollment_id in _store["enrollments"]:
        del _store["enrollments"][enrollment_id]
        return True
    return False


# Lesson Progress CRUD
def get_lesson_progress(enrollment_id: str, lesson_id: str) -> Optional[LessonProgress]:
    key = f"{enrollment_id}_{lesson_id}"
    return _store["lesson_progress"].get(key)


def get_lesson_progress_by_enrollment(enrollment_id: str) -> list[LessonProgress]:
    return [lp for lp in _store["lesson_progress"].values() if lp.enrollment_id == enrollment_id]


def mark_lesson_complete(enrollment_id: str, lesson_id: str) -> LessonProgress:
    key = f"{enrollment_id}_{lesson_id}"
    lp = LessonProgress(
        id=_gen_id(),
        enrollment_id=enrollment_id,
        lesson_id=lesson_id,
        is_completed=True,
        completed_at=_now(),
    )
    _store["lesson_progress"][key] = lp
    return lp


def recalculate_enrollment_progress(enrollment_id: str) -> float:
    enrollment = get_enrollment(enrollment_id)
    if not enrollment:
        return 0.0
    
    all_lessons = get_all_lessons_by_course(enrollment.course_id)
    if not all_lessons:
        return 0.0
    
    completed_count = sum(
        1 for l in all_lessons
        if get_lesson_progress(enrollment_id, l.id) and get_lesson_progress(enrollment_id, l.id).is_completed
    )
    
    progress = (completed_count / len(all_lessons)) * 100
    
    # Update enrollment status
    if progress == 0:
        status = EnrollmentStatus.NOT_STARTED
    elif progress == 100:
        status = EnrollmentStatus.COMPLETED
        update_enrollment(enrollment_id, progress_percent=progress, status=status, completed_at=_now())
    else:
        status = EnrollmentStatus.IN_PROGRESS
        update_enrollment(enrollment_id, progress_percent=progress, status=status)
    
    # Check for overdue
    if enrollment.due_date and enrollment.due_date < date.today() and progress < 100:
        update_enrollment(enrollment_id, progress_percent=progress, status=EnrollmentStatus.OVERDUE)
    
    return progress


# Assignment CRUD
def get_assignments() -> list[Assignment]:
    return list(_store["assignments"].values())


def get_assignment(assignment_id: str) -> Optional[Assignment]:
    return _store["assignments"].get(assignment_id)


def get_assignments_by_user(user_id: str) -> list[Assignment]:
    return [a for a in _store["assignments"].values() if a.user_id == user_id]


def create_assignment(
    user_id: str,
    course_id: str,
    assigned_by_id: str,
    due_date: date,
    note: Optional[str] = None,
) -> Assignment:
    assignment = Assignment(
        id=_gen_id(),
        user_id=user_id,
        course_id=course_id,
        assigned_by_id=assigned_by_id,
        due_date=due_date,
        note=note,
        status=AssignmentStatus.PENDING,
        assigned_at=_now(),
    )
    _store["assignments"][assignment.id] = assignment
    return assignment


def delete_assignment(assignment_id: str) -> bool:
    if assignment_id in _store["assignments"]:
        del _store["assignments"][assignment_id]
        return True
    return False


# Certification CRUD
def get_certifications() -> list[Certification]:
    return list(_store["certifications"].values())


def get_certification(cert_id: str) -> Optional[Certification]:
    return _store["certifications"].get(cert_id)


def get_certifications_by_user(user_id: str) -> list[Certification]:
    return [c for c in _store["certifications"].values() if c.user_id == user_id]


def create_certification(user_id: str, course_id: str, enrollment_id: str, expires_at: Optional[date] = None) -> Certification:
    cert = Certification(
        id=_gen_id(),
        user_id=user_id,
        course_id=course_id,
        enrollment_id=enrollment_id,
        certificate_number=f"CERT-{uuid.uuid4().hex[:8].upper()}",
        issued_at=_now(),
        expires_at=expires_at,
        pdf_url=None,
    )
    _store["certifications"][cert.id] = cert
    return cert


def get_certification_status(cert: Certification) -> CertificationStatus:
    if not cert.expires_at:
        return CertificationStatus.VALID
    today = date.today()
    if cert.expires_at < today:
        return CertificationStatus.EXPIRED
    if cert.expires_at <= today + timedelta(days=30):
        return CertificationStatus.EXPIRING_SOON
    return CertificationStatus.VALID


# Activity Log CRUD
def get_activity_logs(limit: int = 10) -> list[ActivityLog]:
    logs = sorted(_store["activity_logs"].values(), key=lambda l: l.timestamp, reverse=True)
    return logs[:limit]


def create_activity_log(user_id: str, user_name: str, action: str, course_id: Optional[str] = None, course_title: Optional[str] = None) -> ActivityLog:
    log = ActivityLog(
        id=_gen_id(),
        user_id=user_id,
        user_name=user_name,
        action=action,
        course_id=course_id,
        course_title=course_title,
        timestamp=_now(),
    )
    _store["activity_logs"][log.id] = log
    return log


# Mandatory Course CRUD
def get_mandatory_courses() -> list[MandatoryCourse]:
    return list(_store["mandatory_courses"].values())


def get_mandatory_courses_by_target(target_type: TargetType, target_id: str) -> list[MandatoryCourse]:
    return [
        mc for mc in _store["mandatory_courses"].values()
        if mc.target_type == target_type and mc.target_id == target_id
    ]


def create_mandatory_course(course_id: str, target_type: TargetType, target_id: str, target_name: str, auto_assign: bool = False) -> MandatoryCourse:
    course = get_course(course_id)
    mc = MandatoryCourse(
        id=_gen_id(),
        course_id=course_id,
        course_title=course.title if course else "",
        target_type=target_type,
        target_id=target_id,
        target_name=target_name,
        auto_assign=auto_assign,
    )
    _store["mandatory_courses"][mc.id] = mc
    return mc


def delete_mandatory_course(mc_id: str) -> bool:
    if mc_id in _store["mandatory_courses"]:
        del _store["mandatory_courses"][mc_id]
        return True
    return False


# Reminder Settings CRUD
def get_reminder_settings() -> ReminderSettings:
    if "default" not in _store["reminder_settings"]:
        _store["reminder_settings"]["default"] = ReminderSettings(
            id="default",
            enabled=True,
            first_reminder_days=7,
            second_reminder_days=3,
            final_reminder_days=1,
            overdue_frequency=OverdueFrequency.DAILY,
        )
    return _store["reminder_settings"]["default"]


def update_reminder_settings(**kwargs) -> ReminderSettings:
    current = get_reminder_settings()
    updated = ReminderSettings(
        id=current.id,
        enabled=kwargs.get("enabled", current.enabled),
        first_reminder_days=kwargs.get("first_reminder_days", current.first_reminder_days),
        second_reminder_days=kwargs.get("second_reminder_days", current.second_reminder_days),
        final_reminder_days=kwargs.get("final_reminder_days", current.final_reminder_days),
        overdue_frequency=kwargs.get("overdue_frequency", current.overdue_frequency),
    )
    _store["reminder_settings"]["default"] = updated
    return updated


# Dashboard helpers
def get_unique_enrolled_employees_count() -> int:
    user_ids = {e.user_id for e in _store["enrollments"].values()}
    return len(user_ids)


def get_completions_this_month() -> int:
    today = date.today()
    first_of_month = date(today.year, today.month, 1)
    return sum(
        1 for e in _store["enrollments"].values()
        if e.completed_at and e.completed_at.date() >= first_of_month
    )


def get_overdue_count(user_id: Optional[str] = None) -> int:
    today = date.today()
    enrollments = _store["enrollments"].values()
    if user_id:
        enrollments = [e for e in enrollments if e.user_id == user_id]
    return sum(
        1 for e in enrollments
        if e.due_date and e.due_date < today and e.status != EnrollmentStatus.COMPLETED
    )


# Seed data
def _seed():
    """Seed the in-memory store with initial data."""
    if _store["departments"]:
        return  # Already seeded
    
    # Create departments
    dept_engineering = Department(id=_gen_id(), name="Engineering")
    dept_marketing = Department(id=_gen_id(), name="Marketing")
    dept_sales = Department(id=_gen_id(), name="Sales")
    dept_hr = Department(id=_gen_id(), name="Human Resources")
    dept_finance = Department(id=_gen_id(), name="Finance")
    
    for dept in [dept_engineering, dept_marketing, dept_sales, dept_hr, dept_finance]:
        _store["departments"][dept.id] = dept
    
    # Create categories
    cat_compliance = Category(id=_gen_id(), name="Compliance", color="#E53E3E", created_at=_now())
    cat_leadership = Category(id=_gen_id(), name="Leadership", color="#805AD5", created_at=_now())
    cat_management = Category(id=_gen_id(), name="Management", color="#3182CE", created_at=_now())
    cat_soft_skills = Category(id=_gen_id(), name="Soft Skills", color="#38A169", created_at=_now())
    cat_it_security = Category(id=_gen_id(), name="IT & Security", color="#DD6B20", created_at=_now())
    cat_technical = Category(id=_gen_id(), name="Technical", color="#319795", created_at=_now())
    
    for cat in [cat_compliance, cat_leadership, cat_management, cat_soft_skills, cat_it_security, cat_technical]:
        _store["categories"][cat.id] = cat
    
    # Create instructors
    inst_sarah = Instructor(id=_gen_id(), name="Sarah Johnson", email="sarah.johnson@company.com", bio="Expert in workplace safety and compliance training with over 15 years of experience.", avatar_url=None, status=InstructorStatus.ACTIVE)
    inst_michael = Instructor(id=_gen_id(), name="Michael Chen", email="michael.chen@company.com", bio="Data privacy specialist and certified GDPR practitioner.", avatar_url=None, status=InstructorStatus.ACTIVE)
    inst_emily = Instructor(id=_gen_id(), name="Emily Davis", email="emily.davis@company.com", bio="Leadership coach with experience in Fortune 500 companies.", avatar_url=None, status=InstructorStatus.ACTIVE)
    inst_david = Instructor(id=_gen_id(), name="David Wilson", email="david.wilson@company.com", bio="PMP certified project manager with 20 years of experience.", avatar_url=None, status=InstructorStatus.ACTIVE)
    inst_lisa = Instructor(id=_gen_id(), name="Lisa Brown", email="lisa.brown@company.com", bio="Communication expert and TEDx speaker.", avatar_url=None, status=InstructorStatus.ACTIVE)
    inst_robert = Instructor(id=_gen_id(), name="Robert Taylor", email="robert.taylor@company.com", bio="Cybersecurity professional and ethical hacker.", avatar_url=None, status=InstructorStatus.ACTIVE)
    
    for inst in [inst_sarah, inst_michael, inst_emily, inst_david, inst_lisa, inst_robert]:
        _store["instructors"][inst.id] = inst
    
    # Create courses with modules and lessons
    courses_data = [
        {
            "title": "Workplace Safety Fundamentals",
            "description": "Learn essential workplace safety practices to ensure a healthy and secure work environment. This comprehensive course covers OSHA regulations, hazard identification, emergency procedures, and personal protective equipment usage.",
            "category_id": cat_compliance.id,
            "instructor_id": inst_sarah.id,
            "duration_minutes": 150,
            "difficulty": CourseDifficulty.BEGINNER,
            "learning_objectives": ["Understand OSHA workplace safety regulations", "Identify common workplace hazards", "Apply emergency response procedures", "Use personal protective equipment correctly"],
            "prerequisites": ["None"],
            "target_audience": ["All employees", "Safety officers", "Team leaders"],
            "modules": [
                {
                    "title": "Introduction to Workplace Safety",
                    "lessons": [
                        {"title": "Welcome & Course Overview", "type": LessonType.VIDEO, "duration": 10},
                        {"title": "Why Safety Matters", "type": LessonType.VIDEO, "duration": 15},
                        {"title": "Safety Culture", "type": LessonType.DOCUMENT, "duration": 20},
                    ]
                },
                {
                    "title": "Hazard Identification",
                    "lessons": [
                        {"title": "Types of Workplace Hazards", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Risk Assessment", "type": LessonType.VIDEO, "duration": 20},
                        {"title": "Hazard Identification Quiz", "type": LessonType.QUIZ, "duration": 15},
                    ]
                },
                {
                    "title": "Emergency Procedures",
                    "lessons": [
                        {"title": "Emergency Response Plan", "type": LessonType.VIDEO, "duration": 20},
                        {"title": "First Aid Basics", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Final Assessment", "type": LessonType.QUIZ, "duration": 20},
                    ]
                },
            ]
        },
        {
            "title": "Data Privacy & GDPR Compliance",
            "description": "Master data protection regulations and GDPR compliance requirements. This course provides practical guidance on handling personal data, understanding data subject rights, and implementing privacy by design principles.",
            "category_id": cat_compliance.id,
            "instructor_id": inst_michael.id,
            "duration_minutes": 225,
            "difficulty": CourseDifficulty.INTERMEDIATE,
            "learning_objectives": ["Understand GDPR principles and requirements", "Identify personal data and processing activities", "Implement data protection measures", "Handle data subject requests"],
            "prerequisites": ["Basic understanding of data handling"],
            "target_audience": ["All employees handling personal data", "IT staff", "Legal team"],
            "modules": [
                {
                    "title": "GDPR Fundamentals",
                    "lessons": [
                        {"title": "What is GDPR?", "type": LessonType.VIDEO, "duration": 20},
                        {"title": "Key Definitions", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "GDPR Principles", "type": LessonType.VIDEO, "duration": 30},
                    ]
                },
                {
                    "title": "Data Subject Rights",
                    "lessons": [
                        {"title": "Individual Rights Overview", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Handling Data Requests", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Rights Exercise Quiz", "type": LessonType.QUIZ, "duration": 20},
                    ]
                },
                {
                    "title": "Implementation & Compliance",
                    "lessons": [
                        {"title": "Privacy by Design", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Data Breach Response", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Compliance Checklist", "type": LessonType.DOCUMENT, "duration": 20},
                    ]
                },
            ]
        },
        {
            "title": "Leadership Essentials",
            "description": "Develop essential leadership skills to inspire teams and drive organizational success. Learn about different leadership styles, emotional intelligence, and effective decision-making strategies.",
            "category_id": cat_leadership.id,
            "instructor_id": inst_emily.id,
            "duration_minutes": 255,
            "difficulty": CourseDifficulty.INTERMEDIATE,
            "learning_objectives": ["Understand different leadership styles", "Develop emotional intelligence", "Make effective decisions", "Build high-performing teams"],
            "prerequisites": ["6+ months in a supervisory role"],
            "target_audience": ["Team leads", "Aspiring managers", "Project managers"],
            "modules": [
                {
                    "title": "Leadership Foundations",
                    "lessons": [
                        {"title": "What Makes a Great Leader", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Leadership Styles", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Self-Assessment", "type": LessonType.QUIZ, "duration": 20},
                    ]
                },
                {
                    "title": "Emotional Intelligence",
                    "lessons": [
                        {"title": "Understanding EQ", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Building Self-Awareness", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Managing Emotions", "type": LessonType.VIDEO, "duration": 25},
                    ]
                },
                {
                    "title": "Leading Teams",
                    "lessons": [
                        {"title": "Building Trust", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Delegation Strategies", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Leadership Assessment", "type": LessonType.QUIZ, "duration": 25},
                    ]
                },
            ]
        },
        {
            "title": "Advanced Project Management",
            "description": "Master advanced project management techniques including agile methodologies, risk management, and stakeholder engagement. This course prepares you for complex project challenges.",
            "category_id": cat_management.id,
            "instructor_id": inst_david.id,
            "duration_minutes": 360,
            "difficulty": CourseDifficulty.ADVANCED,
            "learning_objectives": ["Apply agile and waterfall methodologies", "Manage project risks effectively", "Engage stakeholders strategically", "Lead cross-functional teams"],
            "prerequisites": ["Basic project management experience", "Understanding of PM fundamentals"],
            "target_audience": ["Project managers", "Program managers", "PMO staff"],
            "modules": [
                {
                    "title": "Project Management Methodologies",
                    "lessons": [
                        {"title": "Waterfall vs Agile", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Scrum Framework", "type": LessonType.VIDEO, "duration": 35},
                        {"title": "Kanban Principles", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Methodology Quiz", "type": LessonType.QUIZ, "duration": 20},
                    ]
                },
                {
                    "title": "Risk Management",
                    "lessons": [
                        {"title": "Risk Identification", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Risk Assessment Matrix", "type": LessonType.VIDEO, "duration": 35},
                        {"title": "Mitigation Strategies", "type": LessonType.VIDEO, "duration": 30},
                    ]
                },
                {
                    "title": "Stakeholder Management",
                    "lessons": [
                        {"title": "Stakeholder Analysis", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Communication Plans", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Managing Expectations", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Final Project Assessment", "type": LessonType.QUIZ, "duration": 35},
                    ]
                },
            ]
        },
        {
            "title": "Effective Communication Skills",
            "description": "Enhance your communication abilities for professional success. Learn active listening, presentation skills, written communication, and conflict resolution techniques.",
            "category_id": cat_soft_skills.id,
            "instructor_id": inst_lisa.id,
            "duration_minutes": 105,
            "difficulty": CourseDifficulty.BEGINNER,
            "learning_objectives": ["Master active listening techniques", "Deliver compelling presentations", "Write clear professional emails", "Resolve conflicts constructively"],
            "prerequisites": ["None"],
            "target_audience": ["All employees", "Customer-facing roles", "Team members"],
            "modules": [
                {
                    "title": "Verbal Communication",
                    "lessons": [
                        {"title": "Active Listening", "type": LessonType.VIDEO, "duration": 20},
                        {"title": "Clear Speaking", "type": LessonType.VIDEO, "duration": 15},
                        {"title": "Presentation Skills", "type": LessonType.VIDEO, "duration": 25},
                    ]
                },
                {
                    "title": "Written Communication",
                    "lessons": [
                        {"title": "Email Best Practices", "type": LessonType.VIDEO, "duration": 15},
                        {"title": "Report Writing", "type": LessonType.DOCUMENT, "duration": 15},
                        {"title": "Communication Quiz", "type": LessonType.QUIZ, "duration": 15},
                    ]
                },
            ]
        },
        {
            "title": "Cybersecurity Awareness",
            "description": "Protect yourself and the organization from cyber threats. Learn about phishing, password security, social engineering, and best practices for secure computing.",
            "category_id": cat_it_security.id,
            "instructor_id": inst_robert.id,
            "duration_minutes": 120,
            "difficulty": CourseDifficulty.BEGINNER,
            "learning_objectives": ["Recognize phishing attempts", "Create strong passwords", "Identify social engineering tactics", "Practice safe browsing habits"],
            "prerequisites": ["Basic computer skills"],
            "target_audience": ["All employees", "Remote workers", "IT staff"],
            "modules": [
                {
                    "title": "Threat Landscape",
                    "lessons": [
                        {"title": "Common Cyber Threats", "type": LessonType.VIDEO, "duration": 20},
                        {"title": "Phishing Deep Dive", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Social Engineering", "type": LessonType.VIDEO, "duration": 20},
                    ]
                },
                {
                    "title": "Best Practices",
                    "lessons": [
                        {"title": "Password Security", "type": LessonType.VIDEO, "duration": 15},
                        {"title": "Safe Browsing", "type": LessonType.VIDEO, "duration": 15},
                        {"title": "Security Assessment", "type": LessonType.QUIZ, "duration": 25},
                    ]
                },
            ]
        },
        {
            "title": "Agile Team Facilitation",
            "description": "Learn how to facilitate agile ceremonies and drive team collaboration. Master sprint planning, retrospectives, and daily standups to maximize team productivity.",
            "category_id": cat_management.id,
            "instructor_id": inst_david.id,
            "duration_minutes": 180,
            "difficulty": CourseDifficulty.INTERMEDIATE,
            "learning_objectives": ["Facilitate effective sprint planning", "Run productive retrospectives", "Lead daily standups", "Remove team impediments"],
            "prerequisites": ["Basic agile knowledge"],
            "target_audience": ["Scrum masters", "Agile coaches", "Team leads"],
            "modules": [
                {
                    "title": "Agile Ceremonies",
                    "lessons": [
                        {"title": "Sprint Planning", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Daily Standups", "type": LessonType.VIDEO, "duration": 20},
                        {"title": "Sprint Review", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Retrospectives", "type": LessonType.VIDEO, "duration": 30},
                    ]
                },
                {
                    "title": "Facilitation Skills",
                    "lessons": [
                        {"title": "Facilitation Techniques", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Handling Conflicts", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Facilitation Quiz", "type": LessonType.QUIZ, "duration": 25},
                    ]
                },
            ]
        },
        {
            "title": "Python for Data Analysis",
            "description": "Learn Python programming for data analysis and visualization. Cover pandas, numpy, and matplotlib to analyze and present data effectively.",
            "category_id": cat_technical.id,
            "instructor_id": inst_michael.id,
            "duration_minutes": 300,
            "difficulty": CourseDifficulty.INTERMEDIATE,
            "learning_objectives": ["Write Python code for data manipulation", "Use pandas for data analysis", "Create visualizations with matplotlib", "Perform statistical analysis"],
            "prerequisites": ["Basic programming knowledge", "Understanding of statistics"],
            "target_audience": ["Data analysts", "Business analysts", "Developers"],
            "modules": [
                {
                    "title": "Python Basics",
                    "lessons": [
                        {"title": "Python Setup", "type": LessonType.VIDEO, "duration": 20},
                        {"title": "Variables and Data Types", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Control Flow", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Functions", "type": LessonType.VIDEO, "duration": 25},
                    ]
                },
                {
                    "title": "Data Analysis with Pandas",
                    "lessons": [
                        {"title": "Introduction to Pandas", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "DataFrames", "type": LessonType.VIDEO, "duration": 35},
                        {"title": "Data Cleaning", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Pandas Exercises", "type": LessonType.QUIZ, "duration": 25},
                    ]
                },
                {
                    "title": "Data Visualization",
                    "lessons": [
                        {"title": "Matplotlib Basics", "type": LessonType.VIDEO, "duration": 25},
                        {"title": "Advanced Charts", "type": LessonType.VIDEO, "duration": 30},
                        {"title": "Final Project", "type": LessonType.QUIZ, "duration": 20},
                    ]
                },
            ]
        },
    ]
    
    for course_data in courses_data:
        course = Course(
            id=_gen_id(),
            title=course_data["title"],
            description=course_data["description"],
            category_id=course_data["category_id"],
            instructor_id=course_data["instructor_id"],
            duration_minutes=course_data["duration_minutes"],
            difficulty=course_data["difficulty"],
            thumbnail_url=None,
            banner_url=None,
            status=CourseStatus.ACTIVE,
            created_at=_now(),
            updated_at=_now(),
        )
        _store["courses"][course.id] = course
        
        # Store learning objectives, prerequisites, target audience as metadata
        # (In a real app, these would be additional fields in the Course model)
        
        for mod_idx, mod_data in enumerate(course_data["modules"]):
            module = Module(
                id=_gen_id(),
                course_id=course.id,
                title=mod_data["title"],
                order_index=mod_idx,
                created_at=_now(),
            )
            _store["modules"][module.id] = module
            
            for les_idx, les_data in enumerate(mod_data["lessons"]):
                lesson = Lesson(
                    id=_gen_id(),
                    module_id=module.id,
                    title=les_data["title"],
                    type=les_data["type"],
                    duration_minutes=les_data["duration"],
                    content_url=None,
                    order_index=les_idx,
                    created_at=_now(),
                )
                _store["lessons"][lesson.id] = lesson
    
    # Create users
    users_data = [
        {"email": "john.doe@company.com", "first_name": "John", "last_name": "Doe", "role": UserRole.EMPLOYEE, "department_id": dept_engineering.id},
        {"email": "jane.smith@company.com", "first_name": "Jane", "last_name": "Smith", "role": UserRole.EMPLOYEE, "department_id": dept_engineering.id},
        {"email": "bob.wilson@company.com", "first_name": "Bob", "last_name": "Wilson", "role": UserRole.EMPLOYEE, "department_id": dept_marketing.id},
        {"email": "alice.johnson@company.com", "first_name": "Alice", "last_name": "Johnson", "role": UserRole.EMPLOYEE, "department_id": dept_sales.id},
        {"email": "charlie.brown@company.com", "first_name": "Charlie", "last_name": "Brown", "role": UserRole.EMPLOYEE, "department_id": dept_finance.id},
        {"email": "diana.prince@company.com", "first_name": "Diana", "last_name": "Prince", "role": UserRole.EMPLOYEE, "department_id": dept_hr.id},
        {"email": "manager@company.com", "first_name": "Mike", "last_name": "Manager", "role": UserRole.MANAGER, "department_id": dept_engineering.id},
        {"email": "sarah.lead@company.com", "first_name": "Sarah", "last_name": "Lead", "role": UserRole.MANAGER, "department_id": dept_marketing.id},
        {"email": "admin@company.com", "first_name": "Admin", "last_name": "User", "role": UserRole.HR_ADMIN, "department_id": dept_hr.id},
        {"email": "hr.specialist@company.com", "first_name": "Helen", "last_name": "Resources", "role": UserRole.HR_ADMIN, "department_id": dept_hr.id},
    ]
    
    for user_data in users_data:
        user = User(
            id=_gen_id(),
            email=user_data["email"],
            first_name=user_data["first_name"],
            last_name=user_data["last_name"],
            role=user_data["role"],
            department_id=user_data["department_id"],
            avatar_url=None,
            status=UserStatus.ACTIVE,
            created_at=_now(),
            updated_at=_now(),
        )
        _store["users"][user.id] = user
    
    # Create some enrollments
    courses = list(_store["courses"].values())
    users = [u for u in _store["users"].values() if u.role == UserRole.EMPLOYEE]
    
    # John Doe enrollments
    john = next(u for u in users if u.email == "john.doe@company.com")
    jane = next(u for u in users if u.email == "jane.smith@company.com")
    bob = next(u for u in users if u.email == "bob.wilson@company.com")
    
    # Create varied enrollments
    for i, course in enumerate(courses[:5]):
        # John - multiple courses, various progress
        enrollment = Enrollment(
            id=_gen_id(),
            user_id=john.id,
            course_id=course.id,
            due_date=date.today() + timedelta(days=[30, -5, 14, 7, 21][i]),  # One overdue
            enrolled_at=_now() - timedelta(days=30),
            completed_at=_now() - timedelta(days=10) if i == 0 else None,
            status=[EnrollmentStatus.COMPLETED, EnrollmentStatus.OVERDUE, EnrollmentStatus.IN_PROGRESS, EnrollmentStatus.IN_PROGRESS, EnrollmentStatus.NOT_STARTED][i],
            progress_percent=[100.0, 60.0, 40.0, 20.0, 0.0][i],
        )
        _store["enrollments"][enrollment.id] = enrollment
        
        # Create certification for completed course
        if i == 0:
            cert = Certification(
                id=_gen_id(),
                user_id=john.id,
                course_id=course.id,
                enrollment_id=enrollment.id,
                certificate_number=f"CERT-{uuid.uuid4().hex[:8].upper()}",
                issued_at=_now() - timedelta(days=10),
                expires_at=date.today() + timedelta(days=365),
                pdf_url=None,
            )
            _store["certifications"][cert.id] = cert
    
    # Jane - some enrollments
    for i, course in enumerate(courses[1:4]):
        enrollment = Enrollment(
            id=_gen_id(),
            user_id=jane.id,
            course_id=course.id,
            due_date=date.today() + timedelta(days=[10, 20, -2][i]),
            enrolled_at=_now() - timedelta(days=20),
            completed_at=None,
            status=[EnrollmentStatus.IN_PROGRESS, EnrollmentStatus.NOT_STARTED, EnrollmentStatus.OVERDUE][i],
            progress_percent=[75.0, 0.0, 30.0][i],
        )
        _store["enrollments"][enrollment.id] = enrollment
    
    # Bob - fewer enrollments
    for i, course in enumerate(courses[3:6]):
        enrollment = Enrollment(
            id=_gen_id(),
            user_id=bob.id,
            course_id=course.id,
            due_date=date.today() + timedelta(days=[15, 25, 35][i]),
            enrolled_at=_now() - timedelta(days=15),
            completed_at=_now() - timedelta(days=5) if i == 0 else None,
            status=[EnrollmentStatus.COMPLETED, EnrollmentStatus.IN_PROGRESS, EnrollmentStatus.NOT_STARTED][i],
            progress_percent=[100.0, 50.0, 0.0][i],
        )
        _store["enrollments"][enrollment.id] = enrollment
        
        if i == 0:
            cert = Certification(
                id=_gen_id(),
                user_id=bob.id,
                course_id=course.id,
                enrollment_id=enrollment.id,
                certificate_number=f"CERT-{uuid.uuid4().hex[:8].upper()}",
                issued_at=_now() - timedelta(days=5),
                expires_at=date.today() + timedelta(days=180),
                pdf_url=None,
            )
            _store["certifications"][cert.id] = cert
    
    # Create activity logs
    activity_data = [
        {"user": john, "action": "completed", "course": courses[0]},
        {"user": jane, "action": "enrolled in", "course": courses[1]},
        {"user": bob, "action": "completed", "course": courses[3]},
        {"user": john, "action": "enrolled in", "course": courses[4]},
        {"user": jane, "action": "started", "course": courses[2]},
        {"user": bob, "action": "enrolled in", "course": courses[5]},
        {"user": john, "action": "completed lesson in", "course": courses[2]},
        {"user": jane, "action": "completed lesson in", "course": courses[1]},
    ]
    
    for i, act in enumerate(activity_data):
        log = ActivityLog(
            id=_gen_id(),
            user_id=act["user"].id,
            user_name=f"{act['user'].first_name} {act['user'].last_name}",
            action=act["action"],
            course_id=act["course"].id,
            course_title=act["course"].title,
            timestamp=_now() - timedelta(hours=i * 3),
        )
        _store["activity_logs"][log.id] = log
    
    # Create some assignments
    manager = next(u for u in _store["users"].values() if u.email == "manager@company.com")
    alice = next(u for u in users if u.email == "alice.johnson@company.com")
    charlie = next(u for u in users if u.email == "charlie.brown@company.com")
    
    assignments_data = [
        {"user": alice, "course": courses[0], "due": 14, "status": AssignmentStatus.PENDING},
        {"user": alice, "course": courses[5], "due": 21, "status": AssignmentStatus.IN_PROGRESS},
        {"user": charlie, "course": courses[0], "due": 7, "status": AssignmentStatus.PENDING},
        {"user": charlie, "course": courses[1], "due": -3, "status": AssignmentStatus.OVERDUE},
    ]
    
    for asgn in assignments_data:
        assignment = Assignment(
            id=_gen_id(),
            user_id=asgn["user"].id,
            course_id=asgn["course"].id,
            assigned_by_id=manager.id,
            due_date=date.today() + timedelta(days=asgn["due"]),
            note="Please complete this mandatory training.",
            status=asgn["status"],
            assigned_at=_now() - timedelta(days=10),
        )
        _store["assignments"][assignment.id] = assignment


# Call seed on module load
_seed()
