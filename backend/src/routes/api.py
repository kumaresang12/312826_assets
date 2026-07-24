from __future__ import annotations

from typing import Any, Callable

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status

from src.schemas import (
    AnnouncementCreate,
    ApiResponse,
    AssignSubjectRequest,
    AttendanceRecordInput,
    AttendanceRulesRead,
    AttendanceRulesUpdate,
    AttendanceSessionCreate,
    AttendanceSessionRead,
    CalendarEventCreate,
    CalendarEventRead,
    ChangePasswordRequest,
    ClassCreate,
    ClassRead,
    ClassUpdate,
    DashboardRead,
    ExportPayload,
    HolidayCreate,
    HolidayRead,
    ImportPayload,
    LeaveCreate,
    LeaveRead,
    LeaveReviewRequest,
    LeaveStatus,
    LinkStudentRequest,
    LoginRequest,
    LoginResponse,
    NotificationRead,
    OtpRequest,
    PageResponse,
    ParentCreate,
    ParentRead,
    ParentUpdate,
    RegisterRequest,
    ReportRead,
    ReportRequest,
    ResetPasswordRequest,
    Role,
    SaveDraftRequest,
    SchoolSettingsRead,
    SchoolSettingsUpdate,
    SectionCreate,
    SectionRead,
    SectionUpdate,
    StudentActionRequest,
    StudentCreate,
    StudentRead,
    StudentUpdate,
    SubjectCreate,
    SubjectRead,
    SubjectUpdate,
    SubmitAttendanceRequest,
    TeacherCreate,
    TeacherRead,
    TeacherUpdate,
    TimetableEntryCreate,
    TimetableEntryRead,
    TimetableEntryUpdate,
    UnlockAttendanceRequest,
    UserRead,
    VerifyOtpRequest,
)
from src.services import core

router = APIRouter()


def ok(data: Any, message: str = "Operation completed successfully") -> dict[str, Any]:
    return {"success": True, "data": data, "message": message}


def token_from_header(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token")
    return authorization.removeprefix("Bearer ").strip()


def require_auth(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    return core.user_from_token(token_from_header(authorization))


def require_roles(*roles: Role) -> Callable[[dict[str, Any]], dict[str, Any]]:
    def dependency(current_user: dict[str, Any] = Depends(require_auth)) -> dict[str, Any]:
        if current_user["role"] not in roles:
            raise core.forbidden()
        return current_user

    return dependency


Admin = Depends(require_roles(Role.ADMIN))
TeacherOrAdmin = Depends(require_roles(Role.ADMIN, Role.TEACHER))
AllRoles = Depends(require_roles(Role.ADMIN, Role.TEACHER, Role.STUDENT, Role.PARENT))


@router.get("/api/health")
async def health() -> dict[str, Any]:
    return ok({"status": "ok", "app": "service-desk"})


@router.post("/api/v1/auth/register", response_model=ApiResponse[UserRead])
@router.post("/api/auth/register", response_model=ApiResponse[UserRead])
async def register(data: RegisterRequest) -> dict[str, Any]:
    return ok(core.register(data), "Registration completed")


@router.post("/api/v1/auth/login", response_model=ApiResponse[LoginResponse])
@router.post("/api/auth/login", response_model=ApiResponse[LoginResponse])
async def login(data: LoginRequest) -> dict[str, Any]:
    return ok(core.login(data), "Login successful")


@router.post("/api/v1/auth/logout", response_model=ApiResponse[bool])
@router.post("/api/auth/logout", response_model=ApiResponse[bool])
async def logout(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    core.logout(token_from_header(authorization))
    return ok(True, "Logged out")


@router.post("/api/v1/auth/request-otp")
@router.post("/api/auth/request-otp")
async def request_otp(data: OtpRequest) -> dict[str, Any]:
    return ok(core.create_otp(data), "OTP generated")


@router.post("/api/v1/auth/verify-otp", response_model=ApiResponse[bool])
@router.post("/api/auth/verify-otp", response_model=ApiResponse[bool])
async def verify_otp(data: VerifyOtpRequest) -> dict[str, Any]:
    return ok(core.verify_otp(data), "OTP verified")


@router.post("/api/v1/auth/forgot-password")
@router.post("/api/auth/forgot-password")
async def forgot_password(data: OtpRequest) -> dict[str, Any]:
    return ok(core.create_otp(data), "Password reset OTP generated")


@router.post("/api/v1/auth/reset-password", response_model=ApiResponse[bool])
@router.post("/api/auth/reset-password", response_model=ApiResponse[bool])
async def reset_password(data: ResetPasswordRequest) -> dict[str, Any]:
    return ok(core.reset_password(data), "Password reset")


@router.post("/api/v1/auth/change-password", response_model=ApiResponse[bool])
@router.post("/api/auth/change-password", response_model=ApiResponse[bool])
async def change_password(data: ChangePasswordRequest, current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core.change_password(current_user, data), "Password changed")


@router.get("/api/v1/auth/me", response_model=ApiResponse[UserRead])
@router.get("/api/auth/me", response_model=ApiResponse[UserRead])
async def me(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core.public_user(current_user))


@router.get("/api/v1/dashboards/{role_name}", response_model=ApiResponse[DashboardRead])
@router.get("/api/dashboards/{role_name}", response_model=ApiResponse[DashboardRead])
async def dashboard(role_name: str, current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    requested = Role(role_name.upper())
    if current_user["role"] != Role.ADMIN and current_user["role"] != requested:
        raise core.forbidden()
    return ok(core.dashboard(requested))


@router.get("/api/v1/students", response_model=ApiResponse[PageResponse[StudentRead]])
@router.get("/api/students", response_model=ApiResponse[PageResponse[StudentRead]])
async def students(search: str | None = None, class_id: str | None = None, section_id: str | None = None, page: int = 1, pageSize: int = Query(25), current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.page(core.list_students(search, class_id, section_id), page, pageSize))


@router.post("/api/v1/students", response_model=ApiResponse[StudentRead])
@router.post("/api/students", response_model=ApiResponse[StudentRead])
async def create_student(data: StudentCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_student(data), "Student created")


@router.get("/api/v1/students/{student_id}", response_model=ApiResponse[StudentRead])
@router.get("/api/students/{student_id}", response_model=ApiResponse[StudentRead])
async def get_student(student_id: str, current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core.get_student(student_id))


@router.put("/api/v1/students/{student_id}", response_model=ApiResponse[StudentRead])
@router.put("/api/students/{student_id}", response_model=ApiResponse[StudentRead])
async def update_student(student_id: str, data: StudentUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_student(student_id, data), "Student updated")


@router.delete("/api/v1/students/{student_id}", response_model=ApiResponse[bool])
@router.delete("/api/students/{student_id}", response_model=ApiResponse[bool])
async def delete_student(student_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.delete_student(student_id), "Student archived")


@router.post("/api/v1/students/{student_id}/archive", response_model=ApiResponse[bool])
@router.post("/api/students/{student_id}/archive", response_model=ApiResponse[bool])
async def archive_student(student_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.delete_student(student_id), "Student archived")


@router.post("/api/v1/students/{student_id}/promote", response_model=ApiResponse[StudentRead])
@router.post("/api/v1/students/{student_id}/transfer", response_model=ApiResponse[StudentRead])
@router.post("/api/students/{student_id}/promote", response_model=ApiResponse[StudentRead])
@router.post("/api/students/{student_id}/transfer", response_model=ApiResponse[StudentRead])
async def move_student(student_id: str, data: StudentActionRequest, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.promote_or_transfer_student(student_id, data), "Student moved")


@router.get("/api/v1/students/{student_id}/attendance-history")
@router.get("/api/students/{student_id}/attendance-history")
async def attendance_history(student_id: str, current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core.student_attendance_history(student_id))


@router.post("/api/v1/students/import")
@router.post("/api/students/import")
async def students_import(payload: ImportPayload, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.import_store(payload))


@router.get("/api/v1/students/export")
@router.get("/api/students/export")
async def students_export(current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok({"students": list(core._store.students.values())})


@router.get("/api/v1/teachers", response_model=ApiResponse[PageResponse[TeacherRead]])
@router.get("/api/teachers", response_model=ApiResponse[PageResponse[TeacherRead]])
async def teachers(page: int = 1, pageSize: int = Query(25), current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.page(core.list_teachers(), page, pageSize))


@router.post("/api/v1/teachers", response_model=ApiResponse[TeacherRead])
@router.post("/api/teachers", response_model=ApiResponse[TeacherRead])
async def create_teacher(data: TeacherCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_teacher(data))


@router.get("/api/v1/teachers/{teacher_id}", response_model=ApiResponse[TeacherRead])
@router.get("/api/teachers/{teacher_id}", response_model=ApiResponse[TeacherRead])
async def get_teacher(teacher_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.get_teacher(teacher_id))


@router.put("/api/v1/teachers/{teacher_id}", response_model=ApiResponse[TeacherRead])
@router.put("/api/teachers/{teacher_id}", response_model=ApiResponse[TeacherRead])
async def update_teacher(teacher_id: str, data: TeacherUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_teacher(teacher_id, data))


@router.delete("/api/v1/teachers/{teacher_id}", response_model=ApiResponse[bool])
@router.delete("/api/teachers/{teacher_id}", response_model=ApiResponse[bool])
async def delete_teacher(teacher_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    teacher = core._store.teachers.get(teacher_id)
    if not teacher:
        raise core.not_found("Teacher")
    teacher["archived"] = True
    return ok(True)


@router.post("/api/v1/teachers/{teacher_id}/archive", response_model=ApiResponse[bool])
@router.post("/api/v1/teachers/{teacher_id}/reset-password", response_model=ApiResponse[bool])
@router.post("/api/teachers/{teacher_id}/archive", response_model=ApiResponse[bool])
@router.post("/api/teachers/{teacher_id}/reset-password", response_model=ApiResponse[bool])
async def teacher_command(teacher_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    core.get_teacher(teacher_id)
    return ok(True)


@router.get("/api/v1/teachers/{teacher_id}/assignments")
@router.get("/api/v1/teachers/{teacher_id}/submission-history")
@router.get("/api/teachers/{teacher_id}/assignments")
@router.get("/api/teachers/{teacher_id}/submission-history")
async def teacher_details(teacher_id: str, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    teacher = core.get_teacher(teacher_id)
    return ok({"teacher": teacher, "sessions": [item for item in core._store.attendanceSessions.values() if item["teacherId"] == teacher_id]})


@router.get("/api/v1/parents", response_model=ApiResponse[PageResponse[ParentRead]])
@router.get("/api/parents", response_model=ApiResponse[PageResponse[ParentRead]])
async def parents(page: int = 1, pageSize: int = Query(25), current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.page(core.list_parents(), page, pageSize))


@router.post("/api/v1/parents", response_model=ApiResponse[ParentRead])
@router.post("/api/parents", response_model=ApiResponse[ParentRead])
async def create_parent(data: ParentCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_parent(data))


@router.get("/api/v1/parents/{parent_id}", response_model=ApiResponse[ParentRead])
@router.get("/api/parents/{parent_id}", response_model=ApiResponse[ParentRead])
async def get_parent(parent_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.get_parent(parent_id))


@router.put("/api/v1/parents/{parent_id}", response_model=ApiResponse[ParentRead])
@router.put("/api/parents/{parent_id}", response_model=ApiResponse[ParentRead])
async def update_parent(parent_id: str, data: ParentUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_parent(parent_id, data))


@router.delete("/api/v1/parents/{parent_id}", response_model=ApiResponse[bool])
@router.delete("/api/parents/{parent_id}", response_model=ApiResponse[bool])
async def delete_parent(parent_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    core.get_parent(parent_id)
    core._store.parents.pop(parent_id, None)
    return ok(True)


@router.post("/api/v1/parents/{parent_id}/link-student", response_model=ApiResponse[ParentRead])
@router.post("/api/parents/{parent_id}/link-student", response_model=ApiResponse[ParentRead])
async def link_student(parent_id: str, data: LinkStudentRequest, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.link_student(parent_id, data))


@router.post("/api/v1/parents/{parent_id}/unlink-student", response_model=ApiResponse[ParentRead])
@router.post("/api/parents/{parent_id}/unlink-student", response_model=ApiResponse[ParentRead])
async def unlink_student(parent_id: str, data: LinkStudentRequest, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.link_student(parent_id, data, unlink=True))


@router.get("/api/v1/classes", response_model=ApiResponse[list[ClassRead]])
@router.get("/api/classes", response_model=ApiResponse[list[ClassRead]])
async def classes(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(list(core._store.classes.values()))


@router.post("/api/v1/classes", response_model=ApiResponse[ClassRead])
@router.post("/api/classes", response_model=ApiResponse[ClassRead])
async def create_class(data: ClassCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_class(data))


@router.put("/api/v1/classes/{class_id}", response_model=ApiResponse[ClassRead])
@router.put("/api/classes/{class_id}", response_model=ApiResponse[ClassRead])
async def update_class(class_id: str, data: ClassUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_class(class_id, data))


@router.delete("/api/v1/classes/{class_id}", response_model=ApiResponse[bool])
@router.delete("/api/classes/{class_id}", response_model=ApiResponse[bool])
async def delete_class(class_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.delete_class(class_id))


@router.post("/api/v1/classes/{class_id}/sections", response_model=ApiResponse[SectionRead])
@router.post("/api/classes/{class_id}/sections", response_model=ApiResponse[SectionRead])
async def create_section_for_class(class_id: str, data: SectionCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    data.classId = class_id
    return ok(core.create_section(data))


@router.get("/api/v1/sections", response_model=ApiResponse[list[SectionRead]])
@router.get("/api/sections", response_model=ApiResponse[list[SectionRead]])
async def sections(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(list(core._store.sections.values()))


@router.put("/api/v1/sections/{section_id}", response_model=ApiResponse[SectionRead])
@router.put("/api/sections/{section_id}", response_model=ApiResponse[SectionRead])
async def update_section(section_id: str, data: SectionUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_section(section_id, data))


@router.delete("/api/v1/sections/{section_id}", response_model=ApiResponse[bool])
@router.delete("/api/sections/{section_id}", response_model=ApiResponse[bool])
async def delete_section(section_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.delete_section(section_id))


@router.post("/api/v1/sections/merge", response_model=ApiResponse[bool])
@router.post("/api/v1/sections/split", response_model=ApiResponse[bool])
@router.post("/api/sections/merge", response_model=ApiResponse[bool])
@router.post("/api/sections/split", response_model=ApiResponse[bool])
async def section_command(current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(True)


@router.get("/api/v1/subjects", response_model=ApiResponse[list[SubjectRead]])
@router.get("/api/subjects", response_model=ApiResponse[list[SubjectRead]])
async def subjects(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(list(core._store.subjects.values()))


@router.post("/api/v1/subjects", response_model=ApiResponse[SubjectRead])
@router.post("/api/subjects", response_model=ApiResponse[SubjectRead])
async def create_subject(data: SubjectCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_subject(data))


@router.put("/api/v1/subjects/{subject_id}", response_model=ApiResponse[SubjectRead])
@router.put("/api/subjects/{subject_id}", response_model=ApiResponse[SubjectRead])
async def update_subject(subject_id: str, data: SubjectUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_subject(subject_id, data))


@router.delete("/api/v1/subjects/{subject_id}", response_model=ApiResponse[bool])
@router.delete("/api/subjects/{subject_id}", response_model=ApiResponse[bool])
async def delete_subject(subject_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    if subject_id not in core._store.subjects:
        raise core.not_found("Subject")
    core._store.subjects[subject_id]["active"] = False
    return ok(True)


@router.post("/api/v1/subjects/{subject_id}/assign", response_model=ApiResponse[SubjectRead])
@router.post("/api/subjects/{subject_id}/assign", response_model=ApiResponse[SubjectRead])
async def assign_subject(subject_id: str, data: AssignSubjectRequest, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.assign_subject(subject_id, data))


@router.get("/api/v1/timetables", response_model=ApiResponse[list[TimetableEntryRead]])
@router.get("/api/timetables", response_model=ApiResponse[list[TimetableEntryRead]])
async def timetables(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(list(core._store.timetables.values()))


@router.post("/api/v1/timetables", response_model=ApiResponse[TimetableEntryRead])
@router.post("/api/timetables", response_model=ApiResponse[TimetableEntryRead])
async def create_timetable(data: TimetableEntryCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_timetable(data))


@router.put("/api/v1/timetables/{entry_id}", response_model=ApiResponse[TimetableEntryRead])
@router.put("/api/timetables/{entry_id}", response_model=ApiResponse[TimetableEntryRead])
async def update_timetable(entry_id: str, data: TimetableEntryUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_timetable(entry_id, data))


@router.delete("/api/v1/timetables/{entry_id}", response_model=ApiResponse[bool])
@router.delete("/api/timetables/{entry_id}", response_model=ApiResponse[bool])
async def delete_timetable(entry_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    if entry_id not in core._store.timetables:
        raise core.not_found("Timetable")
    core._store.timetables.pop(entry_id)
    return ok(True)


@router.get("/api/v1/calendar", response_model=ApiResponse[list[CalendarEventRead]])
@router.get("/api/calendar", response_model=ApiResponse[list[CalendarEventRead]])
async def calendar(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(list(core._store.calendarEvents.values()))


@router.post("/api/v1/calendar/events", response_model=ApiResponse[CalendarEventRead])
@router.post("/api/calendar/events", response_model=ApiResponse[CalendarEventRead])
async def create_event(data: CalendarEventCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_calendar_event(data))


@router.put("/api/v1/calendar/events/{event_id}")
@router.put("/api/calendar/events/{event_id}")
async def update_event(event_id: str, data: CalendarEventCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    if event_id not in core._store.calendarEvents:
        raise core.not_found("Event")
    core._store.calendarEvents[event_id].update(data.model_dump())
    return ok(core._store.calendarEvents[event_id])


@router.delete("/api/v1/calendar/events/{event_id}", response_model=ApiResponse[bool])
@router.delete("/api/calendar/events/{event_id}", response_model=ApiResponse[bool])
async def delete_event(event_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    if event_id not in core._store.calendarEvents:
        raise core.not_found("Event")
    core._store.calendarEvents.pop(event_id)
    return ok(True)


@router.get("/api/v1/attendance/sessions", response_model=ApiResponse[PageResponse[AttendanceSessionRead]])
@router.get("/api/attendance/sessions", response_model=ApiResponse[PageResponse[AttendanceSessionRead]])
async def attendance_sessions(page: int = 1, pageSize: int = Query(25), current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    sessions = [core.get_attendance_session(session_id) for session_id in core._store.attendanceSessions]
    return ok(core.page(sessions, page, pageSize))


@router.post("/api/v1/attendance/sessions", response_model=ApiResponse[AttendanceSessionRead])
@router.post("/api/attendance/sessions", response_model=ApiResponse[AttendanceSessionRead])
async def create_attendance_session(data: AttendanceSessionCreate, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.create_attendance_session(data))


@router.get("/api/v1/attendance/sessions/{session_id}", response_model=ApiResponse[AttendanceSessionRead])
@router.get("/api/attendance/sessions/{session_id}", response_model=ApiResponse[AttendanceSessionRead])
async def get_attendance_session(session_id: str, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.get_attendance_session(session_id))


@router.post("/api/v1/attendance/sessions/{session_id}/draft", response_model=ApiResponse[AttendanceSessionRead])
@router.post("/api/attendance/sessions/{session_id}/draft", response_model=ApiResponse[AttendanceSessionRead])
async def draft_attendance(session_id: str, data: SaveDraftRequest, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.save_attendance_records(session_id, data.records, current_user))


@router.post("/api/v1/attendance/sessions/{session_id}/submit", response_model=ApiResponse[AttendanceSessionRead])
@router.post("/api/attendance/sessions/{session_id}/submit", response_model=ApiResponse[AttendanceSessionRead])
async def submit_attendance(session_id: str, data: SubmitAttendanceRequest, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.save_attendance_records(session_id, data.records, current_user, submit=True))


@router.post("/api/v1/attendance/sessions/{session_id}/undo", response_model=ApiResponse[AttendanceSessionRead])
@router.post("/api/attendance/sessions/{session_id}/undo", response_model=ApiResponse[AttendanceSessionRead])
async def undo_attendance(session_id: str, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.undo_attendance(session_id))


@router.post("/api/v1/attendance/sessions/{session_id}/unlock", response_model=ApiResponse[AttendanceSessionRead])
@router.post("/api/attendance/sessions/{session_id}/unlock", response_model=ApiResponse[AttendanceSessionRead])
async def unlock_attendance(session_id: str, data: UnlockAttendanceRequest, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.unlock_attendance(session_id, data, current_user))


@router.put("/api/v1/attendance/records/{record_id}")
@router.put("/api/attendance/records/{record_id}")
async def update_record(record_id: str, data: AttendanceRecordInput, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.update_attendance_record(record_id, data, current_user))


@router.get("/api/v1/attendance/audit-logs")
@router.get("/api/attendance/audit-logs")
async def audit_logs(current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(list(core._store.auditLogs.values()))


@router.get("/api/v1/attendance/student/{student_id}")
@router.get("/api/attendance/student/{student_id}")
async def attendance_student(student_id: str, current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core.student_attendance(student_id))


@router.get("/api/v1/holidays", response_model=ApiResponse[list[HolidayRead]])
@router.get("/api/holidays", response_model=ApiResponse[list[HolidayRead]])
async def holidays(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(list(core._store.holidays.values()))


@router.post("/api/v1/holidays", response_model=ApiResponse[HolidayRead])
@router.post("/api/holidays", response_model=ApiResponse[HolidayRead])
async def create_holiday(data: HolidayCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_holiday(data))


@router.put("/api/v1/holidays/{holiday_id}", response_model=ApiResponse[HolidayRead])
@router.put("/api/holidays/{holiday_id}", response_model=ApiResponse[HolidayRead])
async def update_holiday(holiday_id: str, data: HolidayCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    if holiday_id not in core._store.holidays:
        raise core.not_found("Holiday")
    core._store.holidays[holiday_id].update(data.model_dump())
    return ok(core._store.holidays[holiday_id])


@router.delete("/api/v1/holidays/{holiday_id}", response_model=ApiResponse[bool])
@router.delete("/api/holidays/{holiday_id}", response_model=ApiResponse[bool])
async def delete_holiday(holiday_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    if holiday_id not in core._store.holidays:
        raise core.not_found("Holiday")
    core._store.holidays.pop(holiday_id)
    return ok(True)


@router.get("/api/v1/leaves", response_model=ApiResponse[list[LeaveRead]])
@router.get("/api/leaves", response_model=ApiResponse[list[LeaveRead]])
async def leaves(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(list(core._store.leaves.values()))


@router.post("/api/v1/leaves/student", response_model=ApiResponse[LeaveRead])
@router.post("/api/v1/leaves/teacher", response_model=ApiResponse[LeaveRead])
@router.post("/api/leaves/student", response_model=ApiResponse[LeaveRead])
@router.post("/api/leaves/teacher", response_model=ApiResponse[LeaveRead])
async def create_leave(data: LeaveCreate, current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core.create_leave(data, current_user))


@router.post("/api/v1/leaves/{leave_id}/approve", response_model=ApiResponse[LeaveRead])
@router.post("/api/leaves/{leave_id}/approve", response_model=ApiResponse[LeaveRead])
async def approve_leave(leave_id: str, data: LeaveReviewRequest, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.review_leave(leave_id, data, current_user, LeaveStatus.APPROVED))


@router.post("/api/v1/leaves/{leave_id}/reject", response_model=ApiResponse[LeaveRead])
@router.post("/api/leaves/{leave_id}/reject", response_model=ApiResponse[LeaveRead])
async def reject_leave(leave_id: str, data: LeaveReviewRequest, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.review_leave(leave_id, data, current_user, LeaveStatus.REJECTED))


@router.post("/api/v1/leaves/{leave_id}/cancel", response_model=ApiResponse[LeaveRead])
@router.post("/api/leaves/{leave_id}/cancel", response_model=ApiResponse[LeaveRead])
async def cancel_leave(leave_id: str, current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core.cancel_leave(leave_id))


@router.post("/api/v1/reports/attendance", response_model=ApiResponse[ReportRead])
@router.post("/api/v1/reports/subject-attendance", response_model=ApiResponse[ReportRead])
@router.post("/api/v1/reports/leave-summary", response_model=ApiResponse[ReportRead])
@router.post("/api/v1/reports/consecutive-absences", response_model=ApiResponse[ReportRead])
@router.post("/api/v1/reports/teacher-compliance", response_model=ApiResponse[ReportRead])
@router.post("/api/reports/attendance", response_model=ApiResponse[ReportRead])
@router.post("/api/reports/subject-attendance", response_model=ApiResponse[ReportRead])
@router.post("/api/reports/leave-summary", response_model=ApiResponse[ReportRead])
@router.post("/api/reports/consecutive-absences", response_model=ApiResponse[ReportRead])
@router.post("/api/reports/teacher-compliance", response_model=ApiResponse[ReportRead])
async def report(data: ReportRequest, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok(core.build_report(data))


@router.post("/api/v1/reports/export")
@router.post("/api/reports/export")
async def report_export(data: ReportRequest, current_user: dict[str, Any] = TeacherOrAdmin) -> dict[str, Any]:
    return ok({"format": "json", "report": core.build_report(data)})


@router.get("/api/v1/notifications", response_model=ApiResponse[list[NotificationRead]])
@router.get("/api/notifications", response_model=ApiResponse[list[NotificationRead]])
async def notifications(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    if current_user["role"] == Role.ADMIN:
        items = list(core._store.notifications.values())
    else:
        items = [item for item in core._store.notifications.values() if item["recipientUserId"] == current_user["id"]]
    return ok(items)


@router.post("/api/v1/notifications/{notification_id}/read", response_model=ApiResponse[bool])
@router.post("/api/notifications/{notification_id}/read", response_model=ApiResponse[bool])
async def read_notification(notification_id: str, current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    if notification_id not in core._store.notifications:
        raise core.not_found("Notification")
    core._store.notifications[notification_id]["status"] = "READ"
    return ok(True)


@router.post("/api/v1/notifications/read-all", response_model=ApiResponse[bool])
@router.post("/api/notifications/read-all", response_model=ApiResponse[bool])
async def read_all_notifications(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    for item in core._store.notifications.values():
        if current_user["role"] == Role.ADMIN or item["recipientUserId"] == current_user["id"]:
            item["status"] = "READ"
    return ok(True)


@router.get("/api/v1/announcements")
@router.get("/api/announcements")
async def announcements(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(list(core._store.announcements.values()))


@router.post("/api/v1/announcements")
@router.post("/api/announcements")
async def create_announcement(data: AnnouncementCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.create_announcement(data, current_user))


@router.put("/api/v1/announcements/{announcement_id}")
@router.put("/api/announcements/{announcement_id}")
async def update_announcement(announcement_id: str, data: AnnouncementCreate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    if announcement_id not in core._store.announcements:
        raise core.not_found("Announcement")
    core._store.announcements[announcement_id].update(data.model_dump())
    return ok(core._store.announcements[announcement_id])


@router.delete("/api/v1/announcements/{announcement_id}", response_model=ApiResponse[bool])
@router.delete("/api/announcements/{announcement_id}", response_model=ApiResponse[bool])
async def delete_announcement(announcement_id: str, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    if announcement_id not in core._store.announcements:
        raise core.not_found("Announcement")
    core._store.announcements.pop(announcement_id)
    return ok(True)


@router.get("/api/v1/settings/school-profile", response_model=ApiResponse[SchoolSettingsRead])
@router.get("/api/settings/school-profile", response_model=ApiResponse[SchoolSettingsRead])
async def school_profile(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core._store.schoolSettings)


@router.put("/api/v1/settings/school-profile", response_model=ApiResponse[SchoolSettingsRead])
@router.put("/api/settings/school-profile", response_model=ApiResponse[SchoolSettingsRead])
async def update_school_profile(data: SchoolSettingsUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_school_settings(data))


@router.get("/api/v1/settings/attendance-rules", response_model=ApiResponse[AttendanceRulesRead])
@router.get("/api/settings/attendance-rules", response_model=ApiResponse[AttendanceRulesRead])
async def attendance_rules(current_user: dict[str, Any] = AllRoles) -> dict[str, Any]:
    return ok(core._store.attendanceRules)


@router.put("/api/v1/settings/attendance-rules", response_model=ApiResponse[AttendanceRulesRead])
@router.put("/api/settings/attendance-rules", response_model=ApiResponse[AttendanceRulesRead])
async def update_attendance_rules(data: AttendanceRulesUpdate, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.update_attendance_rules(data))


@router.post("/api/v1/settings/import")
@router.post("/api/settings/import")
async def settings_import(payload: ImportPayload, current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(core.import_store(payload))


@router.get("/api/v1/settings/export", response_model=ApiResponse[ExportPayload])
@router.get("/api/settings/export", response_model=ApiResponse[ExportPayload])
async def settings_export(current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok({"data": core.export_store()})


@router.get("/api/v1/settings/otp-log")
@router.get("/api/settings/otp-log")
async def otp_log(current_user: dict[str, Any] = Admin) -> dict[str, Any]:
    return ok(list(core._store.otps.values()))
