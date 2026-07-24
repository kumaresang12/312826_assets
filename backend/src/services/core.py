from __future__ import annotations

import hashlib
import secrets
import uuid
from copy import deepcopy
from datetime import UTC, date, datetime, timedelta
from typing import Any

from fastapi import HTTPException, status

from src.schemas import (
    AnnouncementCreate,
    AssignSubjectRequest,
    AttendanceRecordInput,
    AttendanceRulesUpdate,
    AttendanceSessionCreate,
    AttendanceSessionStatus,
    AttendanceStatus,
    CalendarEventCreate,
    ChangePasswordRequest,
    ClassCreate,
    ClassUpdate,
    HolidayCreate,
    ImportPayload,
    LeaveCreate,
    LeaveReviewRequest,
    LeaveStatus,
    LinkStudentRequest,
    LoginRequest,
    OtpRequest,
    ParentCreate,
    ParentUpdate,
    RegisterRequest,
    ReportRequest,
    ResetPasswordRequest,
    Role,
    SchoolSettingsUpdate,
    SectionCreate,
    SectionUpdate,
    StudentActionRequest,
    StudentCreate,
    StudentUpdate,
    SubjectCreate,
    SubjectUpdate,
    TeacherCreate,
    TeacherUpdate,
    TimetableEntryCreate,
    TimetableEntryUpdate,
    UnlockAttendanceRequest,
    UserStatus,
    VerifyOtpRequest,
)


def now() -> datetime:
    return datetime.now(UTC)


def today() -> date:
    return now().date()


def make_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4()}"


def hash_password(password: str) -> str:
    return hashlib.sha256(f"service-desk:{password}".encode()).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    return secrets.compare_digest(hash_password(password), password_hash)


class InMemoryStore:
    def __init__(self) -> None:
        self.users: dict[str, dict[str, Any]] = {}
        self.students: dict[str, dict[str, Any]] = {}
        self.teachers: dict[str, dict[str, Any]] = {}
        self.parents: dict[str, dict[str, Any]] = {}
        self.otps: dict[str, dict[str, Any]] = {}
        self.sessions: dict[str, dict[str, Any]] = {}
        self.academicYears: dict[str, dict[str, Any]] = {}
        self.classes: dict[str, dict[str, Any]] = {}
        self.sections: dict[str, dict[str, Any]] = {}
        self.subjects: dict[str, dict[str, Any]] = {}
        self.timetables: dict[str, dict[str, Any]] = {}
        self.calendarEvents: dict[str, dict[str, Any]] = {}
        self.holidays: dict[str, dict[str, Any]] = {}
        self.attendanceSessions: dict[str, dict[str, Any]] = {}
        self.attendanceRecords: dict[str, dict[str, Any]] = {}
        self.leaves: dict[str, dict[str, Any]] = {}
        self.notifications: dict[str, dict[str, Any]] = {}
        self.announcements: dict[str, dict[str, Any]] = {}
        self.auditLogs: dict[str, dict[str, Any]] = {}
        self.schoolSettings: dict[str, Any] = {}
        self.attendanceRules: dict[str, Any] = {}
        self.indexes: dict[str, dict[str, str]] = {
            "userByEmail": {},
            "userByPhone": {},
            "studentByUserId": {},
            "teacherByUserId": {},
            "parentByUserId": {},
            "studentByClassSectionRoll": {},
            "subjectByCode": {},
            "attendanceSessionUnique": {},
        }


_store = InMemoryStore()


def public_user(user: dict[str, Any]) -> dict[str, Any]:
    clean = dict(user)
    clean.pop("passwordHash", None)
    return clean


def page(items: list[dict[str, Any]], page_number: int = 1, page_size: int = 25) -> dict[str, Any]:
    page_number = max(1, page_number)
    page_size = max(1, min(100, page_size))
    total = len(items)
    start = (page_number - 1) * page_size
    total_pages = max(1, (total + page_size - 1) // page_size)
    return {"items": items[start : start + page_size], "page": page_number, "pageSize": page_size, "total": total, "totalPages": total_pages}


def not_found(resource: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{resource} not found")


def forbidden(message: str = "Insufficient permissions") -> HTTPException:
    return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=message)


def bad_request(message: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=message)


def create_user(full_name: str, email: str, phone: str, password: str, role: Role, status_value: UserStatus = UserStatus.ACTIVE) -> dict[str, Any]:
    email_key = email.lower()
    if email_key in _store.indexes["userByEmail"]:
        raise bad_request("Email is already registered")
    if phone in _store.indexes["userByPhone"]:
        raise bad_request("Phone is already registered")
    user = {
        "id": make_id("user"),
        "role": role,
        "status": status_value,
        "fullName": full_name,
        "email": email_key,
        "phone": phone,
        "profileImageUrl": None,
        "passwordHash": hash_password(password),
        "createdAt": now(),
        "updatedAt": now(),
        "lastLoginAt": None,
    }
    _store.users[user["id"]] = user
    _store.indexes["userByEmail"][email_key] = user["id"]
    _store.indexes["userByPhone"][phone] = user["id"]
    return user


def create_student_profile(data: StudentCreate | RegisterRequest, user_id: str) -> dict[str, Any]:
    active_year = active_academic_year_id()
    class_id = data.classId or next(iter(_store.classes), "")
    section_id = data.sectionId or next(iter(_store.sections), "")
    roll_number = data.rollNumber or "1"
    admission_number = data.admissionNumber or f"ADM-{roll_number}-{secrets.randbelow(9999):04d}"
    key = f"{class_id}:{section_id}:{roll_number}"
    if key in _store.indexes["studentByClassSectionRoll"]:
        raise bad_request("A student with this class, section, and roll number already exists")
    student = {
        "id": make_id("student"),
        "userId": user_id,
        "admissionNumber": admission_number,
        "rollNumber": roll_number,
        "classId": class_id,
        "sectionId": section_id,
        "academicYearId": active_year,
        "parentIds": list(getattr(data, "parentIds", []) or getattr(data, "linkedStudentIds", []) or []),
        "attendanceThreshold": 75,
        "leaveBalance": 12,
        "archived": False,
    }
    _store.students[student["id"]] = student
    _store.indexes["studentByUserId"][user_id] = student["id"]
    _store.indexes["studentByClassSectionRoll"][key] = student["id"]
    if section_id in _store.sections and student["id"] not in _store.sections[section_id]["studentIds"]:
        _store.sections[section_id]["studentIds"].append(student["id"])
    return student


def create_teacher_profile(data: TeacherCreate | RegisterRequest, user_id: str) -> dict[str, Any]:
    teacher = {
        "id": make_id("teacher"),
        "userId": user_id,
        "employeeId": data.employeeId or f"EMP-{secrets.randbelow(9999):04d}",
        "assignedClassIds": list(getattr(data, "assignedClassIds", []) or ([data.classId] if getattr(data, "classId", None) else list(_store.classes.keys()))),
        "assignedSectionIds": list(getattr(data, "assignedSectionIds", []) or ([data.sectionId] if getattr(data, "sectionId", None) else list(_store.sections.keys()))),
        "assignedSubjectIds": list(getattr(data, "assignedSubjectIds", []) or getattr(data, "subjectIds", []) or list(_store.subjects.keys())),
        "leaveBalance": 12,
        "archived": False,
    }
    _store.teachers[teacher["id"]] = teacher
    _store.indexes["teacherByUserId"][user_id] = teacher["id"]
    return teacher


def create_parent_profile(data: ParentCreate | RegisterRequest, user_id: str) -> dict[str, Any]:
    parent = {
        "id": make_id("parent"),
        "userId": user_id,
        "linkedStudentIds": list(getattr(data, "linkedStudentIds", [])),
        "alternatePhone": getattr(data, "alternatePhone", None),
        "relationship": getattr(data, "relationship", None),
    }
    _store.parents[parent["id"]] = parent
    _store.indexes["parentByUserId"][user_id] = parent["id"]
    return parent


def register(data: RegisterRequest) -> dict[str, Any]:
    user = create_user(data.fullName, str(data.email), data.phone, data.password, data.role, UserStatus.ACTIVE)
    if data.role == Role.STUDENT:
        create_student_profile(data, user["id"])
    elif data.role == Role.TEACHER:
        create_teacher_profile(data, user["id"])
    elif data.role == Role.PARENT:
        create_parent_profile(data, user["id"])
    return public_user(user)


def login(data: LoginRequest) -> dict[str, Any]:
    user_id = _store.indexes["userByEmail"].get(str(data.email).lower())
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    user = _store.users[user_id]
    if user["status"] != UserStatus.ACTIVE or not verify_password(data.password, user["passwordHash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token = secrets.token_urlsafe(32)
    _store.sessions[token] = {"token": token, "userId": user_id, "expiresAt": now() + timedelta(hours=8)}
    user["lastLoginAt"] = now()
    user["updatedAt"] = now()
    return {"token": token, "user": public_user(user)}


def logout(token: str) -> None:
    _store.sessions.pop(token, None)


def user_from_token(token: str) -> dict[str, Any]:
    session = _store.sessions.get(token)
    if not session or session["expiresAt"] < now():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")
    user = _store.users.get(session["userId"])
    if not user or user["status"] != UserStatus.ACTIVE:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Inactive user")
    return user


def create_otp(data: OtpRequest) -> dict[str, Any]:
    code = f"{secrets.randbelow(1000000):06d}"
    key = f"{str(data.email).lower()}:{data.purpose}"
    _store.otps[key] = {"email": str(data.email).lower(), "purpose": data.purpose, "code": code, "expiresAt": now() + timedelta(minutes=10), "attempts": 0, "used": False}
    return {"email": str(data.email).lower(), "purpose": data.purpose, "expiresAt": _store.otps[key]["expiresAt"], "demoCode": code}


def verify_otp(data: VerifyOtpRequest) -> bool:
    key = f"{str(data.email).lower()}:{data.purpose}"
    otp = _store.otps.get(key)
    if not otp or otp["used"] or otp["expiresAt"] < now() or otp["attempts"] >= 5:
        raise bad_request("OTP is invalid or expired")
    otp["attempts"] += 1
    if otp["code"] != data.code:
        raise bad_request("OTP code does not match")
    otp["used"] = True
    return True


def reset_password(data: ResetPasswordRequest) -> bool:
    verify_otp(VerifyOtpRequest(email=data.email, purpose="PASSWORD_RESET", code=data.otp))
    user_id = _store.indexes["userByEmail"].get(str(data.email).lower())
    if not user_id:
        raise not_found("User")
    _store.users[user_id]["passwordHash"] = hash_password(data.newPassword)
    _store.users[user_id]["updatedAt"] = now()
    return True


def change_password(current_user: dict[str, Any], data: ChangePasswordRequest) -> bool:
    if not verify_password(data.currentPassword, current_user["passwordHash"]):
        raise bad_request("Current password is incorrect")
    current_user["passwordHash"] = hash_password(data.newPassword)
    current_user["updatedAt"] = now()
    return True


def active_academic_year_id() -> str:
    for academic_year in _store.academicYears.values():
        if academic_year.get("active"):
            return academic_year["id"]
    return next(iter(_store.academicYears), "")


def with_user(profile: dict[str, Any]) -> dict[str, Any]:
    item = dict(profile)
    item["user"] = public_user(_store.users[item["userId"]])
    return item


def list_students(search: str | None = None, class_id: str | None = None, section_id: str | None = None) -> list[dict[str, Any]]:
    items = [with_user(student) for student in _store.students.values()]
    if search:
        lowered = search.lower()
        items = [item for item in items if lowered in item["user"]["fullName"].lower() or lowered in item["rollNumber"].lower()]
    if class_id:
        items = [item for item in items if item["classId"] == class_id]
    if section_id:
        items = [item for item in items if item["sectionId"] == section_id]
    return items


def get_student(student_id: str) -> dict[str, Any]:
    student = _store.students.get(student_id)
    if not student:
        raise not_found("Student")
    return with_user(student)


def create_student(data: StudentCreate) -> dict[str, Any]:
    user = create_user(data.fullName, str(data.email), data.phone, "Student123", Role.STUDENT, UserStatus.ACTIVE)
    return with_user(create_student_profile(data, user["id"]))


def update_student(student_id: str, data: StudentUpdate) -> dict[str, Any]:
    student = _store.students.get(student_id)
    if not student:
        raise not_found("Student")
    updates = data.model_dump(exclude_unset=True)
    user_updates = {key: updates.pop(key) for key in list(updates) if key in {"fullName", "phone"}}
    student.update(updates)
    user = _store.users[student["userId"]]
    user.update(user_updates)
    user["updatedAt"] = now()
    audit("STUDENT_UPDATED", user["id"], student_id, updates | user_updates)
    return with_user(student)


def delete_student(student_id: str) -> bool:
    student = _store.students.get(student_id)
    if not student:
        raise not_found("Student")
    student["archived"] = True
    return True


def student_attendance_history(student_id: str) -> list[dict[str, Any]]:
    get_student(student_id)
    return [record for record in _store.attendanceRecords.values() if record["studentId"] == student_id]


def promote_or_transfer_student(student_id: str, data: StudentActionRequest) -> dict[str, Any]:
    student = _store.students.get(student_id)
    if not student:
        raise not_found("Student")
    if data.classId:
        student["classId"] = data.classId
    if data.sectionId:
        student["sectionId"] = data.sectionId
    if data.rollNumber:
        student["rollNumber"] = data.rollNumber
    audit("STUDENT_MOVED", student["userId"], student_id, data.model_dump())
    return with_user(student)


def list_teachers() -> list[dict[str, Any]]:
    return [with_user(teacher) for teacher in _store.teachers.values()]


def get_teacher(teacher_id: str) -> dict[str, Any]:
    teacher = _store.teachers.get(teacher_id)
    if not teacher:
        raise not_found("Teacher")
    return with_user(teacher)


def create_teacher(data: TeacherCreate) -> dict[str, Any]:
    user = create_user(data.fullName, str(data.email), data.phone, "Teacher123", Role.TEACHER, UserStatus.ACTIVE)
    return with_user(create_teacher_profile(data, user["id"]))


def update_teacher(teacher_id: str, data: TeacherUpdate) -> dict[str, Any]:
    teacher = _store.teachers.get(teacher_id)
    if not teacher:
        raise not_found("Teacher")
    updates = data.model_dump(exclude_unset=True)
    user_updates = {key: updates.pop(key) for key in list(updates) if key in {"fullName", "phone"}}
    teacher.update(updates)
    user = _store.users[teacher["userId"]]
    user.update(user_updates)
    user["updatedAt"] = now()
    return with_user(teacher)


def list_parents() -> list[dict[str, Any]]:
    return [with_user(parent) for parent in _store.parents.values()]


def get_parent(parent_id: str) -> dict[str, Any]:
    parent = _store.parents.get(parent_id)
    if not parent:
        raise not_found("Parent")
    return with_user(parent)


def create_parent(data: ParentCreate) -> dict[str, Any]:
    user = create_user(data.fullName, str(data.email), data.phone, "Parent123", Role.PARENT, UserStatus.ACTIVE)
    return with_user(create_parent_profile(data, user["id"]))


def update_parent(parent_id: str, data: ParentUpdate) -> dict[str, Any]:
    parent = _store.parents.get(parent_id)
    if not parent:
        raise not_found("Parent")
    updates = data.model_dump(exclude_unset=True)
    user_updates = {key: updates.pop(key) for key in list(updates) if key in {"fullName", "phone"}}
    parent.update(updates)
    user = _store.users[parent["userId"]]
    user.update(user_updates)
    user["updatedAt"] = now()
    return with_user(parent)


def link_student(parent_id: str, data: LinkStudentRequest, unlink: bool = False) -> dict[str, Any]:
    parent = _store.parents.get(parent_id)
    if not parent:
        raise not_found("Parent")
    get_student(data.studentId)
    if unlink:
        parent["linkedStudentIds"] = [student_id for student_id in parent["linkedStudentIds"] if student_id != data.studentId]
    elif data.studentId not in parent["linkedStudentIds"]:
        parent["linkedStudentIds"].append(data.studentId)
    return with_user(parent)


def create_class(data: ClassCreate) -> dict[str, Any]:
    item = {"id": make_id("class"), "name": data.name, "academicYearId": data.academicYearId, "sectionIds": [], "createdAt": now()}
    _store.classes[item["id"]] = item
    return item


def update_class(class_id: str, data: ClassUpdate) -> dict[str, Any]:
    item = _store.classes.get(class_id)
    if not item:
        raise not_found("Class")
    item.update(data.model_dump(exclude_unset=True))
    return item


def delete_class(class_id: str) -> bool:
    if class_id not in _store.classes:
        raise not_found("Class")
    if any(student["classId"] == class_id for student in _store.students.values()):
        raise bad_request("Class has students and cannot be deleted")
    del _store.classes[class_id]
    return True


def create_section(data: SectionCreate) -> dict[str, Any]:
    if data.classId not in _store.classes:
        raise not_found("Class")
    item = {"id": make_id("section"), "classId": data.classId, "name": data.name, "capacity": data.capacity, "classTeacherId": data.classTeacherId, "studentIds": []}
    _store.sections[item["id"]] = item
    _store.classes[data.classId]["sectionIds"].append(item["id"])
    return item


def update_section(section_id: str, data: SectionUpdate) -> dict[str, Any]:
    item = _store.sections.get(section_id)
    if not item:
        raise not_found("Section")
    item.update(data.model_dump(exclude_unset=True))
    return item


def delete_section(section_id: str) -> bool:
    item = _store.sections.get(section_id)
    if not item:
        raise not_found("Section")
    if item["studentIds"]:
        raise bad_request("Section has students and cannot be deleted")
    _store.classes[item["classId"]]["sectionIds"].remove(section_id)
    del _store.sections[section_id]
    return True


def create_subject(data: SubjectCreate) -> dict[str, Any]:
    if data.code in _store.indexes["subjectByCode"]:
        raise bad_request("Subject code already exists")
    item = data.model_dump() | {"id": make_id("subject"), "active": True}
    _store.subjects[item["id"]] = item
    _store.indexes["subjectByCode"][data.code] = item["id"]
    return item


def update_subject(subject_id: str, data: SubjectUpdate) -> dict[str, Any]:
    item = _store.subjects.get(subject_id)
    if not item:
        raise not_found("Subject")
    item.update(data.model_dump(exclude_unset=True))
    return item


def assign_subject(subject_id: str, data: AssignSubjectRequest) -> dict[str, Any]:
    item = _store.subjects.get(subject_id)
    if not item:
        raise not_found("Subject")
    item["teacherIds"] = data.teacherIds
    item["classIds"] = data.classIds
    return item


def create_timetable(data: TimetableEntryCreate) -> dict[str, Any]:
    item = data.model_dump() | {"id": make_id("timetable")}
    _store.timetables[item["id"]] = item
    return item


def update_timetable(entry_id: str, data: TimetableEntryUpdate) -> dict[str, Any]:
    item = _store.timetables.get(entry_id)
    if not item:
        raise not_found("Timetable entry")
    item.update(data.model_dump(exclude_unset=True))
    return item


def create_calendar_event(data: CalendarEventCreate) -> dict[str, Any]:
    item = data.model_dump() | {"id": make_id("event")}
    _store.calendarEvents[item["id"]] = item
    return item


def create_holiday(data: HolidayCreate) -> dict[str, Any]:
    item = data.model_dump() | {"id": make_id("holiday")}
    _store.holidays[item["id"]] = item
    return item


def create_attendance_session(data: AttendanceSessionCreate) -> dict[str, Any]:
    unique = f"{data.date}:{data.classId}:{data.sectionId}:{data.subjectId}"
    if unique in _store.indexes["attendanceSessionUnique"]:
        raise bad_request("Attendance session already exists for this date, class, section, and subject")
    item = data.model_dump() | {
        "id": make_id("att_session"),
        "academicYearId": active_academic_year_id(),
        "status": AttendanceSessionStatus.DRAFT,
        "submittedAt": None,
        "submittedBy": None,
        "lockedAt": None,
        "unlockExpiresAt": None,
        "records": [],
    }
    _store.attendanceSessions[item["id"]] = item
    _store.indexes["attendanceSessionUnique"][unique] = item["id"]
    return item


def get_attendance_session(session_id: str) -> dict[str, Any]:
    item = _store.attendanceSessions.get(session_id)
    if not item:
        raise not_found("Attendance session")
    hydrated = dict(item)
    hydrated["records"] = [record for record in _store.attendanceRecords.values() if record["sessionId"] == session_id]
    return hydrated


def save_attendance_records(session_id: str, records: list[AttendanceRecordInput], user: dict[str, Any], submit: bool = False) -> dict[str, Any]:
    session = _store.attendanceSessions.get(session_id)
    if not session:
        raise not_found("Attendance session")
    if session["status"] == AttendanceSessionStatus.LOCKED and (not session.get("unlockExpiresAt") or session["unlockExpiresAt"] < now()):
        raise bad_request("Attendance session is locked")
    existing = {record["studentId"]: record for record in _store.attendanceRecords.values() if record["sessionId"] == session_id}
    for incoming in records:
        if incoming.studentId in existing:
            record = existing[incoming.studentId]
            record["status"] = incoming.status
            record["remarks"] = incoming.remarks
            record["updatedAt"] = now()
        else:
            record = {
                "id": make_id("att_record"),
                "sessionId": session_id,
                "studentId": incoming.studentId,
                "status": incoming.status,
                "remarks": incoming.remarks,
                "markedBy": user["id"],
                "markedAt": now(),
                "updatedAt": now(),
            }
            _store.attendanceRecords[record["id"]] = record
    if submit:
        session["status"] = AttendanceSessionStatus.SUBMITTED
        session["submittedAt"] = now()
        session["submittedBy"] = user["id"]
        session["lockedAt"] = now()
        audit("ATTENDANCE_SUBMITTED", user["id"], session_id, {"records": len(records)})
    else:
        session["status"] = AttendanceSessionStatus.DRAFT
    return get_attendance_session(session_id)


def undo_attendance(session_id: str) -> dict[str, Any]:
    session = _store.attendanceSessions.get(session_id)
    if not session:
        raise not_found("Attendance session")
    session["status"] = AttendanceSessionStatus.DRAFT
    session["submittedAt"] = None
    session["submittedBy"] = None
    session["lockedAt"] = None
    return get_attendance_session(session_id)


def unlock_attendance(session_id: str, data: UnlockAttendanceRequest, user: dict[str, Any]) -> dict[str, Any]:
    session = _store.attendanceSessions.get(session_id)
    if not session:
        raise not_found("Attendance session")
    session["status"] = AttendanceSessionStatus.UNLOCKED
    session["unlockExpiresAt"] = data.unlockExpiresAt
    audit("ATTENDANCE_UNLOCKED", user["id"], session_id, {"reason": data.reason})
    return get_attendance_session(session_id)


def update_attendance_record(record_id: str, data: AttendanceRecordInput, user: dict[str, Any]) -> dict[str, Any]:
    record = _store.attendanceRecords.get(record_id)
    if not record:
        raise not_found("Attendance record")
    record["status"] = data.status
    record["remarks"] = data.remarks
    record["updatedAt"] = now()
    audit("ATTENDANCE_RECORD_UPDATED", user["id"], record_id, data.model_dump())
    return record


def student_attendance(student_id: str) -> dict[str, Any]:
    records = student_attendance_history(student_id)
    total = len(records)
    present = len([record for record in records if record["status"] == AttendanceStatus.PRESENT])
    return {"studentId": student_id, "total": total, "present": present, "percentage": round((present / total) * 100, 2) if total else 0, "records": records}


def create_leave(data: LeaveCreate, user: dict[str, Any]) -> dict[str, Any]:
    item = data.model_dump() | {"id": make_id("leave"), "requesterUserId": user["id"], "status": LeaveStatus.PENDING, "reviewedBy": None, "reviewedAt": None, "reviewComment": None, "createdAt": now()}
    _store.leaves[item["id"]] = item
    return item


def review_leave(leave_id: str, data: LeaveReviewRequest, user: dict[str, Any], status_value: LeaveStatus) -> dict[str, Any]:
    item = _store.leaves.get(leave_id)
    if not item:
        raise not_found("Leave")
    item["status"] = status_value
    item["reviewedBy"] = user["id"]
    item["reviewedAt"] = now()
    item["reviewComment"] = data.comment
    return item


def cancel_leave(leave_id: str) -> dict[str, Any]:
    item = _store.leaves.get(leave_id)
    if not item:
        raise not_found("Leave")
    item["status"] = LeaveStatus.CANCELLED
    return item


def notify(recipient_user_id: str, title: str, message: str, type_value: str = "INFO", related_type: str | None = None, related_id: str | None = None) -> dict[str, Any]:
    item = {"id": make_id("notification"), "recipientUserId": recipient_user_id, "title": title, "message": message, "type": type_value, "status": "UNREAD", "relatedEntityType": related_type, "relatedEntityId": related_id, "createdAt": now()}
    _store.notifications[item["id"]] = item
    return item


def create_announcement(data: AnnouncementCreate, user: dict[str, Any]) -> dict[str, Any]:
    item = data.model_dump() | {"id": make_id("announcement"), "createdBy": user["id"], "createdAt": now()}
    _store.announcements[item["id"]] = item
    return item


def build_report(data: ReportRequest) -> dict[str, Any]:
    rows: list[dict[str, Any]] = []
    if "leave" in data.reportType.lower():
        rows = list(_store.leaves.values())
    elif "teacher" in data.reportType.lower():
        rows = list_teachers()
    else:
        rows = list(_store.attendanceRecords.values())
    return {"reportType": data.reportType, "generatedAt": now(), "summary": {"rowCount": len(rows), "students": len(_store.students), "sessions": len(_store.attendanceSessions)}, "rows": rows}


def dashboard(role: Role) -> dict[str, Any]:
    metrics = {
        "students": len(_store.students),
        "teachers": len(_store.teachers),
        "attendanceSessions": len(_store.attendanceSessions),
        "pendingLeaves": len([leave for leave in _store.leaves.values() if leave["status"] == LeaveStatus.PENDING]),
        "unreadNotifications": len([item for item in _store.notifications.values() if item["status"] == "UNREAD"]),
    }
    return {"role": role, "metrics": metrics, "recentActivity": list(_store.auditLogs.values())[-5:], "alerts": ["Low attendance threshold is monitored", "Demo data resets on restart"]}


def audit(action: str, user_id: str, entity_id: str, details: dict[str, Any]) -> None:
    item = {"id": make_id("audit"), "action": action, "userId": user_id, "entityId": entity_id, "details": details, "createdAt": now()}
    _store.auditLogs[item["id"]] = item


def update_school_settings(data: SchoolSettingsUpdate) -> dict[str, Any]:
    _store.schoolSettings.update(data.model_dump(exclude_unset=True))
    return _store.schoolSettings


def update_attendance_rules(data: AttendanceRulesUpdate) -> dict[str, Any]:
    _store.attendanceRules.update(data.model_dump(exclude_unset=True))
    return _store.attendanceRules


def export_store() -> dict[str, Any]:
    return {key: deepcopy(value) for key, value in _store.__dict__.items() if key != "sessions"}


def import_store(payload: ImportPayload) -> dict[str, Any]:
    data = payload.data
    for key, value in data.items():
        if hasattr(_store, key) and key != "sessions":
            setattr(_store, key, value)
    return export_store()


def _seed() -> None:
    if _store.users:
        return
    year = {"id": "academic_year_demo", "name": "2026-2027", "startDate": date(2026, 4, 1), "endDate": date(2027, 3, 31), "active": True}
    _store.academicYears[year["id"]] = year
    grade = {"id": "class_grade8", "name": "Grade 8", "academicYearId": year["id"], "sectionIds": [], "createdAt": now()}
    _store.classes[grade["id"]] = grade
    section_a = {"id": "section_grade8_a", "classId": grade["id"], "name": "A", "capacity": 40, "classTeacherId": None, "studentIds": []}
    section_b = {"id": "section_grade8_b", "classId": grade["id"], "name": "B", "capacity": 40, "classTeacherId": None, "studentIds": []}
    _store.sections[section_a["id"]] = section_a
    _store.sections[section_b["id"]] = section_b
    grade["sectionIds"] = [section_a["id"], section_b["id"]]
    subject = {"id": "subject_math8", "name": "Mathematics", "code": "MATH8", "classIds": [grade["id"]], "teacherIds": [], "active": True}
    _store.subjects[subject["id"]] = subject
    _store.indexes["subjectByCode"][subject["code"]] = subject["id"]
    admin = create_user("Demo Admin", "admin@demo.school", "9000000001", "Admin123", Role.ADMIN)
    teacher_user = create_user("Demo Teacher", "teacher@demo.school", "9000000002", "Teacher123", Role.TEACHER)
    teacher = create_teacher_profile(RegisterRequest(fullName="Demo Teacher", email="teacher@demo.school", phone="9000000002", password="Teacher123", role=Role.TEACHER, employeeId="EMP-001", subjectIds=[subject["id"]], classId=grade["id"], sectionId=section_a["id"]), teacher_user["id"])
    subject["teacherIds"].append(teacher["id"])
    section_a["classTeacherId"] = teacher["id"]
    student_user = create_user("Demo Student", "student@demo.school", "9000000003", "Student123", Role.STUDENT)
    student = create_student_profile(RegisterRequest(fullName="Demo Student", email="student@demo.school", phone="9000000003", password="Student123", role=Role.STUDENT, rollNumber="12", classId=grade["id"], sectionId=section_a["id"], admissionNumber="ADM-001"), student_user["id"])
    parent_user = create_user("Demo Parent", "parent@demo.school", "9000000004", "Parent123", Role.PARENT)
    parent = create_parent_profile(RegisterRequest(fullName="Demo Parent", email="parent@demo.school", phone="9000000004", password="Parent123", role=Role.PARENT, linkedStudentIds=[student["id"]]), parent_user["id"])
    student["parentIds"] = [parent["id"]]
    _store.schoolSettings.update({"schoolName": "Demo Public School", "logoUrl": None, "address": "42 Learning Avenue", "timezone": "Asia/Kolkata", "activeAcademicYearId": year["id"]})
    _store.attendanceRules.update({"lateThresholdMinutes": 10, "halfDayThresholdPeriods": 4, "attendanceLockTime": "17:00", "lowAttendanceThreshold": 75, "consecutiveAbsenceThreshold": 3, "otpExpiryMinutes": 10})
    _store.timetables["timetable_demo_math"] = {"id": "timetable_demo_math", "academicYearId": year["id"], "classId": grade["id"], "sectionId": section_a["id"], "subjectId": subject["id"], "teacherId": teacher["id"], "room": "204", "dayOfWeek": "MONDAY", "dateOverride": None, "startTime": "09:00", "endTime": "09:45", "type": "PERIOD"}
    _store.holidays["holiday_demo"] = {"id": "holiday_demo", "title": "Founders Day", "startDate": date(2026, 7, 24), "endDate": date(2026, 7, 24), "description": "School holiday"}
    notify(admin["id"], "Welcome to service-desk", "Demo data has been seeded.", "SYSTEM")


_seed()
