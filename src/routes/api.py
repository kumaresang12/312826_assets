from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from typing import Any, List, Optional
from datetime import datetime

from src.database import get_store
from src.schemas import (
    HealthResponse,
    StudentCreateRequest, StudentUpdateRequest, StudentResponse, StudentListResponse,
    ImportResultResponse, StudentHistoryListResponse,
    DepartmentCreateRequest, DepartmentUpdateRequest, DepartmentResponse, DepartmentListResponse,
    ProgramCreateRequest, ProgramUpdateRequest, ProgramResponse, ProgramListResponse,
    CourseCreateRequest, CourseUpdateRequest, CourseResponse, CourseListResponse,
    TermCreateRequest, TermUpdateRequest, TermResponse, TermListResponse,
    CourseSectionCreateRequest, CourseSectionUpdateRequest, CourseSectionResponse, CourseSectionListResponse,
    SectionRosterResponse,
    EnrollmentCreateRequest, EnrollmentUpdateRequest, EnrollmentStatusUpdateRequest,
    EnrollmentResponse, EnrollmentListResponse,
    BulkEnrollmentRequest, BulkEnrollmentResponse,
    HoldCreateRequest, HoldUpdateRequest, HoldReleaseRequest, HoldResponse, HoldListResponse,
    RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationValidateRequest,
    RegistrationValidationResponse, DropRegistrationRequest, RegistrationResponse, RegistrationListResponse,
    CartItemCreateRequest, CartItemResponse, ShoppingCartResponse, CartCheckoutRequest, CartCheckoutResponse,
    AttendanceSessionCreateRequest, AttendanceSessionUpdateRequest, AttendanceSessionResponse, AttendanceSessionListResponse,
    AttendanceRecordCreateRequest, AttendanceRecordUpdateRequest, BulkAttendanceRecordRequest,
    BulkAttendanceRecordResponse, AttendanceRecordResponse, AttendanceRecordListResponse,
    InstructorCreateRequest, InstructorUpdateRequest, InstructorResponse, InstructorListResponse,
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    DashboardStatsResponse,
    AttendanceSummaryReportResponse, EnrollmentSummaryReportResponse, RegistrationSummaryReportResponse,
    ReportExportRequest, ReportExportResponse,
    AuditLogListResponse,
    LmsSyncStatusResponse, LmsSyncTriggerRequest, LmsSyncJobResponse, LmsSyncJobListResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# Students
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    enrollment_year: Optional[int] = Query(default=None, ge=2000, le=2100),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(store, search, status, program_id, department_id, enrollment_year, sort_by, order, page, page_size)


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/students/import", response_model=ImportResultResponse, status_code=201)
async def import_students(
    file: UploadFile = File(...),
    validate_only: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store),
):
    return await core.import_students(store, file, validate_only)


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")


@router.get("/students/{student_id}/history", response_model=StudentHistoryListResponse)
def get_student_history(
    student_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student_history(store, student_id, page, page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


# Departments
@router.get("/departments", response_model=DepartmentListResponse)
def list_departments(
    search: Optional[str] = Query(default=None, max_length=255),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_departments(store, search, is_active, sort_by, order, page, page_size)


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(body: DepartmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_department(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/departments/{department_id}", response_model=DepartmentResponse)
def get_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_department(store, department_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.put("/departments/{department_id}", response_model=DepartmentResponse)
def update_department(department_id: str, body: DepartmentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_department(store, department_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/departments/{department_id}", status_code=204)
def delete_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_department(store, department_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])


# Programs
@router.get("/programs", response_model=ProgramListResponse)
def list_programs(
    search: Optional[str] = Query(default=None, max_length=255),
    department_id: Optional[str] = Query(default=None),
    degree_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_programs(store, search, department_id, degree_type, is_active, sort_by, order, page, page_size)


@router.post("/programs", response_model=ProgramResponse, status_code=201)
def create_program(body: ProgramCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_program(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/programs/{program_id}", response_model=ProgramResponse)
def get_program(program_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_program(store, program_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.put("/programs/{program_id}", response_model=ProgramResponse)
def update_program(program_id: str, body: ProgramUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_program(store, program_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/programs/{program_id}", status_code=204)
def delete_program(program_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_program(store, program_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])


# Courses
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None, max_length=255),
    department_id: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    level: Optional[str] = Query(default=None),
    credit_hours_min: Optional[int] = Query(default=None, ge=0),
    credit_hours_max: Optional[int] = Query(default=None, le=12),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="code"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(store, search, department_id, program_id, level, credit_hours_min, credit_hours_max, is_active, sort_by, order, page, page_size)


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_course(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_course(store, course_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(course_id: str, body: CourseUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_course(store, course_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_course(store, course_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])


# Terms
@router.get("/terms", response_model=TermListResponse)
def list_terms(
    academic_year: Optional[str] = Query(default=None, max_length=9),
    term_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_terms(store, academic_year, term_type, is_active, sort_by, order, page, page_size)


@router.post("/terms", response_model=TermResponse, status_code=201)
def create_term(body: TermCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_term(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/terms/{term_id}", response_model=TermResponse)
def get_term(term_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_term(store, term_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Term not found")
    return result


@router.put("/terms/{term_id}", response_model=TermResponse)
def update_term(term_id: str, body: TermUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_term(store, term_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Term not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/terms/{term_id}", status_code=204)
def delete_term(term_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_term(store, term_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Term not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])


# Course Sections
@router.get("/course-sections", response_model=CourseSectionListResponse)
def list_course_sections(
    course_id: Optional[str] = Query(default=None),
    term_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    has_availability: Optional[bool] = Query(default=None),
    day_of_week: Optional[str] = Query(default=None),
    sort_by: str = Query(default="section_number"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_course_sections(store, course_id, term_id, instructor_id, status, has_availability, day_of_week, sort_by, order, page, page_size)


@router.post("/course-sections", response_model=CourseSectionResponse, status_code=201)
def create_course_section(body: CourseSectionCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_course_section(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/course-sections/{section_id}", response_model=CourseSectionResponse)
def get_course_section(section_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_course_section(store, section_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course section not found")
    return result


@router.put("/course-sections/{section_id}", response_model=CourseSectionResponse)
def update_course_section(section_id: str, body: CourseSectionUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_course_section(store, section_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Course section not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/course-sections/{section_id}", status_code=204)
def delete_course_section(section_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_course_section(store, section_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course section not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])


@router.get("/course-sections/{section_id}/roster", response_model=SectionRosterResponse)
def get_section_roster(
    section_id: str,
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_section_roster(store, section_id, status, page, page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Course section not found")
    return result


# Enrollments
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    term_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    enrollment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="enrollment_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_enrollments(store, student_id, program_id, term_id, status, enrollment_type, sort_by, order, page, page_size)


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: EnrollmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_enrollment(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/enrollments/bulk", response_model=BulkEnrollmentResponse, status_code=201)
def bulk_create_enrollments(body: BulkEnrollmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_create_enrollments(store, body)


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_enrollment(store, enrollment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment(store, enrollment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_enrollment(store, enrollment_id):
        raise HTTPException(status_code=404, detail="Enrollment not found")


@router.patch("/enrollments/{enrollment_id}/status", response_model=EnrollmentResponse)
def update_enrollment_status(enrollment_id: str, body: EnrollmentStatusUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment_status(store, enrollment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Holds
@router.get("/holds", response_model=HoldListResponse)
def list_holds(
    student_id: Optional[str] = Query(default=None),
    hold_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_holds(store, student_id, hold_type, status, sort_by, order, page, page_size)


@router.post("/holds", response_model=HoldResponse, status_code=201)
def create_hold(body: HoldCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_hold(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/holds/{hold_id}", response_model=HoldResponse)
def get_hold(hold_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_hold(store, hold_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Hold not found")
    return result


@router.put("/holds/{hold_id}", response_model=HoldResponse)
def update_hold(hold_id: str, body: HoldUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_hold(store, hold_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Hold not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/holds/{hold_id}", status_code=204)
def delete_hold(hold_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_hold(store, hold_id):
        raise HTTPException(status_code=404, detail="Hold not found")


@router.post("/holds/{hold_id}/release", response_model=HoldResponse)
def release_hold(hold_id: str, body: HoldReleaseRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.release_hold(store, hold_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Hold not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Registrations
@router.get("/registrations", response_model=RegistrationListResponse)
def list_registrations(
    student_id: Optional[str] = Query(default=None),
    section_id: Optional[str] = Query(default=None),
    term_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    grade: Optional[str] = Query(default=None, max_length=2),
    sort_by: str = Query(default="registration_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_registrations(store, student_id, section_id, term_id, status, grade, sort_by, order, page, page_size)


@router.post("/registrations", response_model=RegistrationResponse, status_code=201)
def create_registration(body: RegistrationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_registration(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/registrations/validate", response_model=RegistrationValidationResponse)
def validate_registration(body: RegistrationValidateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.validate_registration(store, body)


@router.get("/registrations/{registration_id}", response_model=RegistrationResponse)
def get_registration(registration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_registration(store, registration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    return result


@router.put("/registrations/{registration_id}", response_model=RegistrationResponse)
def update_registration(registration_id: str, body: RegistrationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_registration(store, registration_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/registrations/{registration_id}", status_code=204)
def delete_registration(registration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_registration(store, registration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])


@router.post("/registrations/{registration_id}/drop", response_model=RegistrationResponse)
def drop_registration(registration_id: str, body: DropRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.drop_registration(store, registration_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Shopping Cart
@router.get("/shopping-cart", response_model=ShoppingCartResponse)
def get_shopping_cart(
    student_id: str = Query(...),
    term_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_shopping_cart(store, student_id, term_id)


@router.post("/shopping-cart/items", response_model=CartItemResponse, status_code=201)
def add_to_cart(body: CartItemCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_to_cart(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/shopping-cart/items/{item_id}", status_code=204)
def remove_from_cart(item_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_from_cart(store, item_id):
        raise HTTPException(status_code=404, detail="Cart item not found")


@router.post("/shopping-cart/checkout", response_model=CartCheckoutResponse, status_code=201)
def checkout_cart(body: CartCheckoutRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.checkout_cart(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Attendance Sessions
@router.get("/attendance-sessions", response_model=AttendanceSessionListResponse)
def list_attendance_sessions(
    section_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="session_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_sessions(store, section_id, instructor_id, date_from, date_to, status, sort_by, order, page, page_size)


@router.post("/attendance-sessions", response_model=AttendanceSessionResponse, status_code=201)
def create_attendance_session(body: AttendanceSessionCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_session(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance-sessions/{session_id}", response_model=AttendanceSessionResponse)
def get_attendance_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_session(store, session_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    return result


@router.put("/attendance-sessions/{session_id}", response_model=AttendanceSessionResponse)
def update_attendance_session(session_id: str, body: AttendanceSessionUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_session(store, session_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/attendance-sessions/{session_id}", status_code=204)
def delete_attendance_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_attendance_session(store, session_id):
        raise HTTPException(status_code=404, detail="Attendance session not found")


# Attendance Records
@router.get("/attendance-records", response_model=AttendanceRecordListResponse)
def list_attendance_records(
    session_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    section_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(store, session_id, student_id, section_id, status, date_from, date_to, sort_by, order, page, page_size)


@router.post("/attendance-records", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_record(body: AttendanceRecordCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_record(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/attendance-records/bulk", response_model=BulkAttendanceRecordResponse, status_code=201)
def bulk_create_attendance_records(body: BulkAttendanceRecordRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_create_attendance_records(store, body)


@router.get("/attendance-records/{record_id}", response_model=AttendanceRecordResponse)
def get_attendance_record(record_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, record_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance-records/{record_id}", response_model=AttendanceRecordResponse)
def update_attendance_record(record_id: str, body: AttendanceRecordUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_record(store, record_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/attendance-records/{record_id}", status_code=204)
def delete_attendance_record(record_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_attendance_record(store, record_id):
        raise HTTPException(status_code=404, detail="Attendance record not found")


# Instructors
@router.get("/instructors", response_model=InstructorListResponse)
def list_instructors(
    search: Optional[str] = Query(default=None, max_length=255),
    department_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_instructors(store, search, department_id, status, sort_by, order, page, page_size)


@router.post("/instructors", response_model=InstructorResponse, status_code=201)
def create_instructor(body: InstructorCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_instructor(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/instructors/{instructor_id}", response_model=InstructorResponse)
def get_instructor(instructor_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_instructor(store, instructor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Instructor not found")
    return result


@router.put("/instructors/{instructor_id}", response_model=InstructorResponse)
def update_instructor(instructor_id: str, body: InstructorUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_instructor(store, instructor_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Instructor not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/instructors/{instructor_id}", status_code=204)
def delete_instructor(instructor_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_instructor(store, instructor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Instructor not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])


# Users
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="email"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search, role, status, department_id, sort_by, order, page, page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    term_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, term_id)


# Reports
@router.get("/reports/attendance-summary", response_model=AttendanceSummaryReportResponse)
def get_attendance_summary_report(
    section_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    term_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    group_by: str = Query(default="student"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_summary_report(store, section_id, student_id, term_id, date_from, date_to, group_by)


@router.get("/reports/enrollment-summary", response_model=EnrollmentSummaryReportResponse)
def get_enrollment_summary_report(
    term_id: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    group_by: str = Query(default="program"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_enrollment_summary_report(store, term_id, program_id, department_id, group_by)


@router.get("/reports/registration-summary", response_model=RegistrationSummaryReportResponse)
def get_registration_summary_report(
    term_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    group_by: str = Query(default="course"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_registration_summary_report(store, term_id, department_id, course_id, group_by)


@router.post("/reports/export", response_model=ReportExportResponse)
def export_report(body: ReportExportRequest, store: dict[str, Any] = Depends(get_store)):
    return core.export_report(store, body)


# Audit Logs
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None, max_length=50),
    entity_id: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_audit_logs(store, entity_type, entity_id, user_id, action, date_from, date_to, sort_by, order, page, page_size)


# LMS Sync
@router.get("/lms-sync/status", response_model=LmsSyncStatusResponse)
def get_lms_sync_status(store: dict[str, Any] = Depends(get_store)):
    return core.get_lms_sync_status(store)


@router.post("/lms-sync/trigger", response_model=LmsSyncJobResponse, status_code=201)
def trigger_lms_sync(body: LmsSyncTriggerRequest, store: dict[str, Any] = Depends(get_store)):
    return core.trigger_lms_sync(store, body)


@router.get("/lms-sync/jobs", response_model=LmsSyncJobListResponse)
def list_lms_sync_jobs(
    sync_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_lms_sync_jobs(store, sync_type, status, page, page_size)