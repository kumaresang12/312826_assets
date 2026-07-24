"""API routes for Training & Course Management System."""

from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ActivityLog,
    ApiResponse,
    AssignmentBulkResponse,
    AssignmentCreate,
    AssignmentFilters,
    AssignmentResponse,
    AssignmentStatus,
    AuthToken,
    CategoryCreate,
    CategoryUpdate,
    CategoryWithCount,
    CertificationFilters,
    CertificationResponse,
    CertificationStatus,
    CourseDifficulty,
    CourseDetail,
    CourseFilters,
    CourseStatus,
    CourseStatusUpdate,
    CourseSummary,
    CourseWithCurriculum,
    CourseWithProgress,
    DepartmentCompletion,
    EmployeeForSelection,
    EnrolleeInfo,
    EnrollmentStatus,
    EnrollmentWithCourse,
    InstructorCreate,
    InstructorUpdate,
    InstructorWithCourseCount,
    KPIMetrics,
    LessonCompleteResponse,
    LessonWithProgress,
    MandatoryCourse,
    MandatoryCourseCreate,
    MandatoryCoursesConfig,
    ModuleWithLessons,
    ModuleWithProgress,
    MyLearningFilters,
    PaginationMeta,
    PendingCourse,
    ReminderSettings,
    ReminderSettingsUpdate,
    TargetType,
    UpcomingDeadline,
    UserLogin,
    UserResponse,
    UserRole,
)
from src.services import core

router = APIRouter()


# Simulated current user (in a real app, this would come from JWT)
_current_user_id: Optional[str] = None
_current_user_role: Optional[UserRole] = None


def _get_current_user():
    if not _current_user_id:
        # Return first employee by default for demo
        users = core.get_users()
        for u in users:
            if u.role == UserRole.EMPLOYEE:
                return u
        return users[0] if users else None
    return core.get_user(_current_user_id)


def _format_user_response(user) -> UserResponse:
    dept = core.get_department(user.department_id)
    return UserResponse(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        role=user.role,
        department_id=user.department_id,
        department_name=dept.name if dept else "Unknown",
        avatar_url=user.avatar_url,
        status=user.status,
    )


# ============== HEALTH CHECK ==============
@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# ============== AUTH ENDPOINTS ==============
@router.post("/api/auth/login", response_model=AuthToken)
async def login(credentials: UserLogin):
    global _current_user_id, _current_user_role
    
    user = core.get_user_by_email(credentials.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # In a real app, we'd verify password hash
    # For demo, we accept any password and use the role from the request
    _current_user_id = user.id
    _current_user_role = credentials.role
    
    return AuthToken(
        access_token=f"demo-token-{user.id}",
        token_type="bearer",
        user=_format_user_response(user),
    )


@router.post("/api/auth/logout")
async def logout():
    global _current_user_id, _current_user_role
    _current_user_id = None
    _current_user_role = None
    return {"success": True, "message": "Logged out successfully"}


@router.get("/api/auth/me", response_model=UserResponse)
async def get_current_user():
    user = _get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return _format_user_response(user)


# ============== DASHBOARD ENDPOINTS ==============
@router.get("/api/dashboard/kpis", response_model=KPIMetrics)
async def get_dashboard_kpis():
    user = _get_current_user()
    return KPIMetrics(
        total_courses=len(core.get_active_courses()),
        enrolled_employees=core.get_unique_enrolled_employees_count(),
        completed_this_month=core.get_completions_this_month(),
        overdue_trainings=core.get_overdue_count(user.id if user and _current_user_role == UserRole.EMPLOYEE else None),
    )


@router.get("/api/dashboard/activity", response_model=list[ActivityLog])
async def get_recent_activity(limit: int = 10):
    return core.get_activity_logs(limit)


@router.get("/api/dashboard/pending-courses", response_model=list[PendingCourse])
async def get_pending_courses(limit: int = 5):
    user = _get_current_user()
    if not user:
        return []
    
    enrollments = core.get_enrollments_by_user(user.id)
    pending = []
    today = date.today()
    
    for e in enrollments:
        if e.status != EnrollmentStatus.COMPLETED and e.due_date:
            course = core.get_course(e.course_id)
            if course:
                days_remaining = (e.due_date - today).days
                pending.append(PendingCourse(
                    id=e.id,
                    course_id=course.id,
                    course_title=course.title,
                    due_date=e.due_date,
                    days_remaining=days_remaining,
                    progress_percent=e.progress_percent,
                ))
    
    # Sort by due date
    pending.sort(key=lambda x: x.due_date)
    return pending[:limit]


@router.get("/api/dashboard/completion-by-dept", response_model=list[DepartmentCompletion])
async def get_completion_by_department():
    departments = core.get_departments()
    result = []
    
    for dept in departments:
        dept_users = core.get_users_by_department(dept.id)
        user_ids = {u.id for u in dept_users}
        
        all_enrollments = core.get_enrollments()
        dept_enrollments = [e for e in all_enrollments if e.user_id in user_ids]
        
        total = len(dept_enrollments)
        completed = sum(1 for e in dept_enrollments if e.status == EnrollmentStatus.COMPLETED)
        
        result.append(DepartmentCompletion(
            department_id=dept.id,
            department_name=dept.name,
            completion_rate=round((completed / total * 100) if total > 0 else 0, 1),
            total_enrollments=total,
            completed_enrollments=completed,
        ))
    
    return result


@router.get("/api/dashboard/upcoming-deadlines", response_model=list[UpcomingDeadline])
async def get_upcoming_deadlines(limit: int = 10):
    user = _get_current_user()
    enrollments = core.get_enrollments()
    
    # Filter based on role
    if user and _current_user_role == UserRole.EMPLOYEE:
        enrollments = [e for e in enrollments if e.user_id == user.id]
    
    deadlines = []
    for e in enrollments:
        if e.due_date and e.status != EnrollmentStatus.COMPLETED:
            enroll_user = core.get_user(e.user_id)
            course = core.get_course(e.course_id)
            if enroll_user and course:
                deadlines.append(UpcomingDeadline(
                    id=e.id,
                    user_id=enroll_user.id,
                    user_name=f"{enroll_user.first_name} {enroll_user.last_name}",
                    course_id=course.id,
                    course_title=course.title,
                    due_date=e.due_date,
                    status=e.status,
                ))
    
    # Sort by due date
    deadlines.sort(key=lambda x: x.due_date)
    return deadlines[:limit]


# ============== COURSES ENDPOINTS ==============
@router.get("/api/courses", response_model=ApiResponse)
async def list_courses(
    search: Optional[str] = None,
    category_id: Optional[str] = None,
    duration_range: Optional[str] = None,
    difficulty: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
):
    user = _get_current_user()
    courses = core.get_courses()
    
    # Filter by status (default to active for non-admin)
    if status:
        courses = [c for c in courses if c.status.value == status]
    elif not _current_user_role or _current_user_role != UserRole.HR_ADMIN:
        courses = [c for c in courses if c.status == CourseStatus.ACTIVE]
    
    # Search filter
    if search:
        search_lower = search.lower()
        filtered = []
        for c in courses:
            instructor = core.get_instructor(c.instructor_id)
            if (search_lower in c.title.lower() or 
                search_lower in c.description.lower() or
                (instructor and search_lower in instructor.name.lower())):
                filtered.append(c)
        courses = filtered
    
    # Category filter
    if category_id:
        courses = [c for c in courses if c.category_id == category_id]
    
    # Duration filter
    if duration_range:
        def check_duration(c):
            hours = c.duration_minutes / 60
            if duration_range == "<1":
                return hours < 1
            elif duration_range == "1-3":
                return 1 <= hours <= 3
            elif duration_range == "3-5":
                return 3 < hours <= 5
            elif duration_range == ">5":
                return hours > 5
            return True
        courses = [c for c in courses if check_duration(c)]
    
    # Difficulty filter
    if difficulty:
        difficulties = difficulty.split(",")
        courses = [c for c in courses if c.difficulty.value in difficulties]
    
    # Pagination
    total = len(courses)
    total_pages = (total + per_page - 1) // per_page
    start = (page - 1) * per_page
    end = start + per_page
    paginated = courses[start:end]
    
    # Transform to summary
    user_enrollments = {e.course_id for e in core.get_enrollments_by_user(user.id)} if user else set()
    
    summaries = []
    for c in paginated:
        cat = core.get_category(c.category_id)
        instructor = core.get_instructor(c.instructor_id)
        summaries.append(CourseSummary(
            id=c.id,
            title=c.title,
            description=c.description,
            category_id=c.category_id,
            category_name=cat.name if cat else "Unknown",
            category_color=cat.color if cat else "#666666",
            instructor_id=c.instructor_id,
            instructor_name=instructor.name if instructor else "Unknown",
            duration_minutes=c.duration_minutes,
            difficulty=c.difficulty,
            thumbnail_url=c.thumbnail_url,
            status=c.status,
            enrolled_count=core.get_enrolled_count(c.id),
            is_enrolled=c.id in user_enrollments,
        ))
    
    return ApiResponse(
        success=True,
        data=[s.model_dump() for s in summaries],
        meta=PaginationMeta(
            page=page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
        ),
    )


@router.get("/api/courses/{course_id}", response_model=CourseDetail)
async def get_course_detail(course_id: str):
    user = _get_current_user()
    course = core.get_course(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    cat = core.get_category(course.category_id)
    instructor = core.get_instructor(course.instructor_id)
    user_enrollments = {e.course_id for e in core.get_enrollments_by_user(user.id)} if user else set()
    
    return CourseDetail(
        id=course.id,
        title=course.title,
        description=course.description,
        category_id=course.category_id,
        category_name=cat.name if cat else "Unknown",
        category_color=cat.color if cat else "#666666",
        instructor_id=course.instructor_id,
        instructor_name=instructor.name if instructor else "Unknown",
        duration_minutes=course.duration_minutes,
        difficulty=course.difficulty,
        thumbnail_url=course.thumbnail_url,
        banner_url=course.banner_url,
        status=course.status,
        enrolled_count=core.get_enrolled_count(course.id),
        is_enrolled=course.id in user_enrollments,
        learning_objectives=["Understand core concepts", "Apply practical skills", "Complete assessments"],
        prerequisites=["Basic computer skills"],
        target_audience=["All employees"],
        created_at=course.created_at,
        updated_at=course.updated_at,
    )


@router.get("/api/courses/{course_id}/curriculum", response_model=CourseWithCurriculum)
async def get_course_curriculum(course_id: str):
    user = _get_current_user()
    course = core.get_course(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    cat = core.get_category(course.category_id)
    instructor = core.get_instructor(course.instructor_id)
    user_enrollments = {e.course_id for e in core.get_enrollments_by_user(user.id)} if user else set()
    
    modules_data = []
    for module in core.get_modules_by_course(course_id):
        lessons = core.get_lessons_by_module(module.id)
        modules_data.append(ModuleWithLessons(
            id=module.id,
            course_id=module.course_id,
            title=module.title,
            order_index=module.order_index,
            created_at=module.created_at,
            lessons=lessons,
        ))
    
    return CourseWithCurriculum(
        id=course.id,
        title=course.title,
        description=course.description,
        category_id=course.category_id,
        category_name=cat.name if cat else "Unknown",
        category_color=cat.color if cat else "#666666",
        instructor_id=course.instructor_id,
        instructor_name=instructor.name if instructor else "Unknown",
        duration_minutes=course.duration_minutes,
        difficulty=course.difficulty,
        thumbnail_url=course.thumbnail_url,
        banner_url=course.banner_url,
        status=course.status,
        enrolled_count=core.get_enrolled_count(course.id),
        is_enrolled=course.id in user_enrollments,
        learning_objectives=["Understand core concepts", "Apply practical skills", "Complete assessments"],
        prerequisites=["Basic computer skills"],
        target_audience=["All employees"],
        created_at=course.created_at,
        updated_at=course.updated_at,
        modules=modules_data,
    )


@router.get("/api/courses/{course_id}/progress", response_model=CourseWithProgress)
async def get_course_progress(course_id: str):
    user = _get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    course = core.get_course(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    enrollment = core.get_enrollment_by_user_course(user.id, course_id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Not enrolled in this course")
    
    cat = core.get_category(course.category_id)
    instructor = core.get_instructor(course.instructor_id)
    
    modules_data = []
    total_lessons = 0
    completed_lessons = 0
    
    for module in core.get_modules_by_course(course_id):
        lessons = core.get_lessons_by_module(module.id)
        lessons_with_progress = []
        module_completed = 0
        
        for lesson in lessons:
            progress = core.get_lesson_progress(enrollment.id, lesson.id)
            is_completed = progress.is_completed if progress else False
            completed_at = progress.completed_at if progress else None
            
            if is_completed:
                completed_lessons += 1
                module_completed += 1
            total_lessons += 1
            
            lessons_with_progress.append(LessonWithProgress(
                id=lesson.id,
                module_id=lesson.module_id,
                title=lesson.title,
                type=lesson.type,
                duration_minutes=lesson.duration_minutes,
                content_url=lesson.content_url,
                order_index=lesson.order_index,
                created_at=lesson.created_at,
                is_completed=is_completed,
                completed_at=completed_at,
            ))
        
        modules_data.append(ModuleWithProgress(
            id=module.id,
            course_id=module.course_id,
            title=module.title,
            order_index=module.order_index,
            created_at=module.created_at,
            lessons=lessons_with_progress,
            completed_count=module_completed,
            total_count=len(lessons),
        ))
    
    progress_percent = (completed_lessons / total_lessons * 100) if total_lessons > 0 else 0
    
    return CourseWithProgress(
        id=course.id,
        title=course.title,
        description=course.description,
        category_id=course.category_id,
        category_name=cat.name if cat else "Unknown",
        category_color=cat.color if cat else "#666666",
        instructor_id=course.instructor_id,
        instructor_name=instructor.name if instructor else "Unknown",
        duration_minutes=course.duration_minutes,
        difficulty=course.difficulty,
        thumbnail_url=course.thumbnail_url,
        banner_url=course.banner_url,
        status=course.status,
        enrolled_count=core.get_enrolled_count(course.id),
        is_enrolled=True,
        learning_objectives=["Understand core concepts", "Apply practical skills", "Complete assessments"],
        prerequisites=["Basic computer skills"],
        target_audience=["All employees"],
        created_at=course.created_at,
        updated_at=course.updated_at,
        modules=modules_data,
        progress_percent=round(progress_percent, 1),
        completed_lessons=completed_lessons,
        total_lessons=total_lessons,
    )


@router.post("/api/courses/{course_id}/enroll")
async def enroll_in_course(course_id: str):
    user = _get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    course = core.get_course(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    existing = core.get_enrollment_by_user_course(user.id, course_id)
    if existing:
        raise HTTPException(status_code=400, detail="Already enrolled in this course")
    
    enrollment = core.create_enrollment(user.id, course_id)
    
    # Log activity
    core.create_activity_log(
        user.id,
        f"{user.first_name} {user.last_name}",
        "enrolled in",
        course.id,
        course.title,
    )
    
    return {"success": True, "enrollment_id": enrollment.id}


@router.delete("/api/courses/{course_id}/enroll")
async def unenroll_from_course(course_id: str):
    user = _get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    enrollment = core.get_enrollment_by_user_course(user.id, course_id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Not enrolled in this course")
    
    core.delete_enrollment(enrollment.id)
    return {"success": True}


@router.put("/api/courses/{course_id}/lessons/{lesson_id}/complete", response_model=LessonCompleteResponse)
async def mark_lesson_complete(course_id: str, lesson_id: str):
    user = _get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    enrollment = core.get_enrollment_by_user_course(user.id, course_id)
    if not enrollment:
        raise HTTPException(status_code=403, detail="Not enrolled in this course")
    
    lesson = core.get_lesson(lesson_id)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    # Mark lesson complete
    progress = core.mark_lesson_complete(enrollment.id, lesson_id)
    
    # Recalculate enrollment progress
    new_progress = core.recalculate_enrollment_progress(enrollment.id)
    
    # Log activity
    course = core.get_course(course_id)
    core.create_activity_log(
        user.id,
        f"{user.first_name} {user.last_name}",
        "completed lesson in",
        course.id if course else None,
        course.title if course else None,
    )
    
    # Check if course is now complete and create certification
    if new_progress >= 100:
        existing_cert = [
            c for c in core.get_certifications_by_user(user.id)
            if c.course_id == course_id
        ]
        if not existing_cert and course:
            core.create_certification(user.id, course_id, enrollment.id)
            core.create_activity_log(
                user.id,
                f"{user.first_name} {user.last_name}",
                "completed",
                course.id,
                course.title,
            )
    
    return LessonCompleteResponse(
        lesson_id=lesson_id,
        is_completed=True,
        completed_at=progress.completed_at,
        course_progress_percent=new_progress,
    )


@router.get("/api/courses/{course_id}/enrollees", response_model=list[EnrolleeInfo])
async def get_course_enrollees(course_id: str):
    course = core.get_course(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    enrollments = core.get_enrollments_by_course(course_id)
    result = []
    
    for e in enrollments:
        user = core.get_user(e.user_id)
        if user:
            dept = core.get_department(user.department_id)
            result.append(EnrolleeInfo(
                id=e.id,
                user_id=user.id,
                user_name=f"{user.first_name} {user.last_name}",
                user_email=user.email,
                department_name=dept.name if dept else "Unknown",
                enrolled_at=e.enrolled_at,
                progress_percent=e.progress_percent,
                status=e.status,
            ))
    
    return result


@router.put("/api/courses/{course_id}/status", response_model=CourseSummary)
async def update_course_status(course_id: str, data: CourseStatusUpdate):
    course = core.update_course_status(course_id, data.status)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    cat = core.get_category(course.category_id)
    instructor = core.get_instructor(course.instructor_id)
    
    return CourseSummary(
        id=course.id,
        title=course.title,
        description=course.description,
        category_id=course.category_id,
        category_name=cat.name if cat else "Unknown",
        category_color=cat.color if cat else "#666666",
        instructor_id=course.instructor_id,
        instructor_name=instructor.name if instructor else "Unknown",
        duration_minutes=course.duration_minutes,
        difficulty=course.difficulty,
        thumbnail_url=course.thumbnail_url,
        status=course.status,
        enrolled_count=core.get_enrolled_count(course.id),
        is_enrolled=False,
    )


# ============== MY LEARNING ENDPOINTS ==============
@router.get("/api/my-learning", response_model=ApiResponse)
async def get_my_learning(
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
):
    user = _get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    enrollments = core.get_enrollments_by_user(user.id)
    today = date.today()
    
    # Update overdue status
    for e in enrollments:
        if e.due_date and e.due_date < today and e.status not in [EnrollmentStatus.COMPLETED, EnrollmentStatus.OVERDUE]:
            core.update_enrollment(e.id, status=EnrollmentStatus.OVERDUE)
    
    # Refresh enrollments
    enrollments = core.get_enrollments_by_user(user.id)
    
    # Filter by status
    if status and status != "all":
        if status == "overdue":
            enrollments = [e for e in enrollments if e.status == EnrollmentStatus.OVERDUE]
        elif status == "in_progress":
            enrollments = [e for e in enrollments if e.status == EnrollmentStatus.IN_PROGRESS]
        elif status == "completed":
            enrollments = [e for e in enrollments if e.status == EnrollmentStatus.COMPLETED]
        elif status == "not_started":
            enrollments = [e for e in enrollments if e.status == EnrollmentStatus.NOT_STARTED]
    
    # Pagination
    total = len(enrollments)
    total_pages = (total + per_page - 1) // per_page
    start = (page - 1) * per_page
    end = start + per_page
    paginated = enrollments[start:end]
    
    result = []
    for e in paginated:
        course = core.get_course(e.course_id)
        if course:
            cat = core.get_category(course.category_id)
            all_lessons = core.get_all_lessons_by_course(course.id)
            completed_lessons = sum(
                1 for l in all_lessons
                if core.get_lesson_progress(e.id, l.id) and core.get_lesson_progress(e.id, l.id).is_completed
            )
            
            result.append(EnrollmentWithCourse(
                id=e.id,
                course_id=e.course_id,
                user_id=e.user_id,
                due_date=e.due_date,
                enrolled_at=e.enrolled_at,
                completed_at=e.completed_at,
                status=e.status,
                progress_percent=e.progress_percent,
                course_title=course.title,
                course_thumbnail=course.thumbnail_url,
                course_category=cat.name if cat else "Unknown",
                course_category_color=cat.color if cat else "#666666",
                course_duration=course.duration_minutes,
                total_lessons=len(all_lessons),
                completed_lessons=completed_lessons,
            ))
    
    return ApiResponse(
        success=True,
        data=[r.model_dump() for r in result],
        meta=PaginationMeta(
            page=page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
        ),
    )


# ============== ASSIGNMENTS ENDPOINTS ==============
@router.get("/api/assignments", response_model=ApiResponse)
async def list_assignments(
    search: Optional[str] = None,
    course_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
):
    assignments = core.get_assignments()
    
    # Filter
    if search:
        search_lower = search.lower()
        filtered = []
        for a in assignments:
            user = core.get_user(a.user_id)
            course = core.get_course(a.course_id)
            if user and course:
                if (search_lower in f"{user.first_name} {user.last_name}".lower() or
                    search_lower in course.title.lower()):
                    filtered.append(a)
        assignments = filtered
    
    if course_id:
        assignments = [a for a in assignments if a.course_id == course_id]
    
    if status:
        assignments = [a for a in assignments if a.status.value == status]
    
    # Pagination
    total = len(assignments)
    total_pages = (total + per_page - 1) // per_page
    start = (page - 1) * per_page
    end = start + per_page
    paginated = assignments[start:end]
    
    result = []
    for a in paginated:
        user = core.get_user(a.user_id)
        course = core.get_course(a.course_id)
        assigned_by = core.get_user(a.assigned_by_id)
        dept = core.get_department(user.department_id) if user else None
        
        if user and course:
            result.append(AssignmentResponse(
                id=a.id,
                user_id=a.user_id,
                user_name=f"{user.first_name} {user.last_name}",
                user_email=user.email,
                department_name=dept.name if dept else "Unknown",
                course_id=a.course_id,
                course_title=course.title,
                assigned_by_id=a.assigned_by_id,
                assigned_by_name=f"{assigned_by.first_name} {assigned_by.last_name}" if assigned_by else "Unknown",
                due_date=a.due_date,
                note=a.note,
                status=a.status,
                assigned_at=a.assigned_at,
            ))
    
    return ApiResponse(
        success=True,
        data=[r.model_dump() for r in result],
        meta=PaginationMeta(
            page=page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
        ),
    )


@router.post("/api/assignments", response_model=AssignmentBulkResponse)
async def create_assignments(data: AssignmentCreate):
    user = _get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    course = core.get_course(data.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    created_ids = []
    for emp_id in data.employee_ids:
        employee = core.get_user(emp_id)
        if employee:
            # Check if already assigned
            existing = [a for a in core.get_assignments_by_user(emp_id) if a.course_id == data.course_id]
            if not existing:
                assignment = core.create_assignment(
                    emp_id,
                    data.course_id,
                    user.id,
                    data.due_date,
                    data.note,
                )
                created_ids.append(assignment.id)
                
                # Auto-enroll if not already enrolled
                if not core.get_enrollment_by_user_course(emp_id, data.course_id):
                    core.create_enrollment(emp_id, data.course_id, data.due_date)
    
    return AssignmentBulkResponse(
        created_count=len(created_ids),
        assignment_ids=created_ids,
    )


@router.delete("/api/assignments/{assignment_id}")
async def revoke_assignment(assignment_id: str):
    if not core.delete_assignment(assignment_id):
        raise HTTPException(status_code=404, detail="Assignment not found")
    return {"success": True}


# ============== EMPLOYEES ENDPOINT ==============
@router.get("/api/employees", response_model=list[EmployeeForSelection])
async def list_employees(
    search: Optional[str] = None,
    department_id: Optional[str] = None,
):
    users = core.get_users()
    
    # Filter by department
    if department_id:
        users = [u for u in users if u.department_id == department_id]
    
    # Search
    if search:
        search_lower = search.lower()
        users = [
            u for u in users
            if search_lower in f"{u.first_name} {u.last_name}".lower() or
               search_lower in u.email.lower()
        ]
    
    result = []
    for u in users:
        dept = core.get_department(u.department_id)
        result.append(EmployeeForSelection(
            id=u.id,
            email=u.email,
            first_name=u.first_name,
            last_name=u.last_name,
            full_name=f"{u.first_name} {u.last_name}",
            department_id=u.department_id,
            department_name=dept.name if dept else "Unknown",
            role=u.role,
        ))
    
    return result


# ============== CERTIFICATIONS ENDPOINTS ==============
@router.get("/api/certifications", response_model=ApiResponse)
async def list_certifications(
    course_id: Optional[str] = None,
    department_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
):
    user = _get_current_user()
    certifications = core.get_certifications()
    
    # If employee, only show their own
    if user and _current_user_role == UserRole.EMPLOYEE:
        certifications = [c for c in certifications if c.user_id == user.id]
    
    # Filter by course
    if course_id:
        certifications = [c for c in certifications if c.course_id == course_id]
    
    # Filter by department
    if department_id:
        dept_users = core.get_users_by_department(department_id)
        user_ids = {u.id for u in dept_users}
        certifications = [c for c in certifications if c.user_id in user_ids]
    
    # Filter by status
    if status:
        certifications = [
            c for c in certifications
            if core.get_certification_status(c).value == status
        ]
    
    # Pagination
    total = len(certifications)
    total_pages = (total + per_page - 1) // per_page
    start = (page - 1) * per_page
    end = start + per_page
    paginated = certifications[start:end]
    
    result = []
    for c in paginated:
        cert_user = core.get_user(c.user_id)
        course = core.get_course(c.course_id)
        dept = core.get_department(cert_user.department_id) if cert_user else None
        
        if cert_user and course:
            result.append(CertificationResponse(
                id=c.id,
                user_id=c.user_id,
                user_name=f"{cert_user.first_name} {cert_user.last_name}",
                user_email=cert_user.email,
                department_name=dept.name if dept else "Unknown",
                course_id=c.course_id,
                course_title=course.title,
                certificate_number=c.certificate_number,
                issued_at=c.issued_at,
                expires_at=c.expires_at,
                status=core.get_certification_status(c),
                pdf_url=c.pdf_url,
            ))
    
    return ApiResponse(
        success=True,
        data=[r.model_dump() for r in result],
        meta=PaginationMeta(
            page=page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
        ),
    )


@router.get("/api/certifications/{cert_id}")
async def get_certification(cert_id: str):
    cert = core.get_certification(cert_id)
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")
    
    cert_user = core.get_user(cert.user_id)
    course = core.get_course(cert.course_id)
    dept = core.get_department(cert_user.department_id) if cert_user else None
    
    return CertificationResponse(
        id=cert.id,
        user_id=cert.user_id,
        user_name=f"{cert_user.first_name} {cert_user.last_name}" if cert_user else "Unknown",
        user_email=cert_user.email if cert_user else "",
        department_name=dept.name if dept else "Unknown",
        course_id=cert.course_id,
        course_title=course.title if course else "Unknown",
        certificate_number=cert.certificate_number,
        issued_at=cert.issued_at,
        expires_at=cert.expires_at,
        status=core.get_certification_status(cert),
        pdf_url=cert.pdf_url,
    )


@router.get("/api/certifications/{cert_id}/download")
async def download_certification(cert_id: str):
    cert = core.get_certification(cert_id)
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")
    
    # In a real app, we'd generate a PDF here
    return {
        "download_url": f"/api/certificates/{cert.certificate_number}.pdf",
        "certificate_number": cert.certificate_number,
    }


# ============== DEPARTMENTS ENDPOINT ==============
@router.get("/api/departments", response_model=list[dict])
async def list_departments():
    departments = core.get_departments()
    return [{"id": d.id, "name": d.name} for d in departments]


# ============== SETTINGS ENDPOINTS ==============

# Categories
@router.get("/api/settings/categories", response_model=list[CategoryWithCount])
async def list_categories():
    categories = core.get_categories()
    return [
        CategoryWithCount(
            id=c.id,
            name=c.name,
            color=c.color,
            created_at=c.created_at,
            course_count=core.get_courses_count_by_category(c.id),
        )
        for c in categories
    ]


@router.post("/api/settings/categories", response_model=CategoryWithCount)
async def create_category(data: CategoryCreate):
    cat = core.create_category(data.name, data.color)
    return CategoryWithCount(
        id=cat.id,
        name=cat.name,
        color=cat.color,
        created_at=cat.created_at,
        course_count=0,
    )


@router.put("/api/settings/categories/{category_id}", response_model=CategoryWithCount)
async def update_category(category_id: str, data: CategoryUpdate):
    cat = core.update_category(category_id, name=data.name, color=data.color)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return CategoryWithCount(
        id=cat.id,
        name=cat.name,
        color=cat.color,
        created_at=cat.created_at,
        course_count=core.get_courses_count_by_category(cat.id),
    )


@router.delete("/api/settings/categories/{category_id}")
async def delete_category(category_id: str):
    count = core.get_courses_count_by_category(category_id)
    if count > 0:
        raise HTTPException(status_code=400, detail=f"Cannot delete category with {count} courses")
    if not core.delete_category(category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return {"success": True}


# Mandatory Courses
@router.get("/api/settings/mandatory-courses", response_model=MandatoryCoursesConfig)
async def get_mandatory_courses():
    mandatory = core.get_mandatory_courses()
    
    by_role: dict[str, list[MandatoryCourse]] = {}
    by_department: dict[str, list[MandatoryCourse]] = {}
    
    for mc in mandatory:
        if mc.target_type == TargetType.ROLE:
            if mc.target_name not in by_role:
                by_role[mc.target_name] = []
            by_role[mc.target_name].append(mc)
        else:
            if mc.target_name not in by_department:
                by_department[mc.target_name] = []
            by_department[mc.target_name].append(mc)
    
    return MandatoryCoursesConfig(
        by_role=by_role,
        by_department=by_department,
    )


@router.post("/api/settings/mandatory-courses", response_model=MandatoryCourse)
async def create_mandatory_course(data: MandatoryCourseCreate):
    # Get target name
    if data.target_type == TargetType.ROLE:
        target_name = data.target_id  # Role name
    else:
        dept = core.get_department(data.target_id)
        target_name = dept.name if dept else "Unknown"
    
    mc = core.create_mandatory_course(
        data.course_id,
        data.target_type,
        data.target_id,
        target_name,
        data.auto_assign,
    )
    return mc


@router.delete("/api/settings/mandatory-courses/{mc_id}")
async def delete_mandatory_course(mc_id: str):
    if not core.delete_mandatory_course(mc_id):
        raise HTTPException(status_code=404, detail="Mandatory course config not found")
    return {"success": True}


# Reminder Settings
@router.get("/api/settings/reminders", response_model=ReminderSettings)
async def get_reminder_settings():
    return core.get_reminder_settings()


@router.put("/api/settings/reminders", response_model=ReminderSettings)
async def update_reminder_settings(data: ReminderSettingsUpdate):
    return core.update_reminder_settings(
        enabled=data.enabled,
        first_reminder_days=data.first_reminder_days,
        second_reminder_days=data.second_reminder_days,
        final_reminder_days=data.final_reminder_days,
        overdue_frequency=data.overdue_frequency,
    )


# Instructors
@router.get("/api/settings/instructors", response_model=list[InstructorWithCourseCount])
async def list_instructors():
    instructors = core.get_instructors()
    return [
        InstructorWithCourseCount(
            id=i.id,
            name=i.name,
            email=i.email,
            bio=i.bio,
            avatar_url=i.avatar_url,
            status=i.status,
            course_count=core.get_courses_count_by_instructor(i.id),
        )
        for i in instructors
    ]


@router.post("/api/settings/instructors", response_model=InstructorWithCourseCount)
async def create_instructor(data: InstructorCreate):
    inst = core.create_instructor(data.name, data.email, data.bio, data.avatar_url)
    return InstructorWithCourseCount(
        id=inst.id,
        name=inst.name,
        email=inst.email,
        bio=inst.bio,
        avatar_url=inst.avatar_url,
        status=inst.status,
        course_count=0,
    )


@router.put("/api/settings/instructors/{instructor_id}", response_model=InstructorWithCourseCount)
async def update_instructor(instructor_id: str, data: InstructorUpdate):
    updates = {}
    if data.name is not None:
        updates["name"] = data.name
    if data.email is not None:
        updates["email"] = data.email
    if data.bio is not None:
        updates["bio"] = data.bio
    if data.avatar_url is not None:
        updates["avatar_url"] = data.avatar_url
    if data.status is not None:
        updates["status"] = data.status
    
    inst = core.update_instructor(instructor_id, **updates)
    if not inst:
        raise HTTPException(status_code=404, detail="Instructor not found")
    
    return InstructorWithCourseCount(
        id=inst.id,
        name=inst.name,
        email=inst.email,
        bio=inst.bio,
        avatar_url=inst.avatar_url,
        status=inst.status,
        course_count=core.get_courses_count_by_instructor(inst.id),
    )


@router.delete("/api/settings/instructors/{instructor_id}")
async def delete_instructor(instructor_id: str):
    count = core.get_courses_count_by_instructor(instructor_id)
    if count > 0:
        raise HTTPException(status_code=400, detail=f"Cannot delete instructor with {count} courses")
    if not core.delete_instructor(instructor_id):
        raise HTTPException(status_code=404, detail="Instructor not found")
    return {"success": True}
