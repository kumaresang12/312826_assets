import uuid
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest,
    DepartmentCreateRequest, DepartmentUpdateRequest,
    ProgramCreateRequest, ProgramUpdateRequest,
    CourseCreateRequest, CourseUpdateRequest,
    TermCreateRequest, TermUpdateRequest,
    CourseSectionCreateRequest, CourseSectionUpdateRequest,
    EnrollmentCreateRequest, EnrollmentUpdateRequest, EnrollmentStatusUpdateRequest,
    BulkEnrollmentRequest,
    HoldCreateRequest, HoldUpdateRequest, HoldReleaseRequest,
    RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationValidateRequest, DropRegistrationRequest,
    CartItemCreateRequest, CartCheckoutRequest,
    AttendanceSessionCreateRequest, AttendanceSessionUpdateRequest,
    AttendanceRecordCreateRequest, AttendanceRecordUpdateRequest, BulkAttendanceRecordRequest,
    InstructorCreateRequest, InstructorUpdateRequest,
    UserCreateRequest, UserUpdateRequest,
    ReportExportRequest,
    LmsSyncTriggerRequest,
)
from src.database import get_store


def _get_sequence(store: dict[str, Any], name: str) -> int:
    if name not in store["sequences"]:
        store["sequences"][name] = 0
    store["sequences"][name] += 1
    return store["sequences"][name]


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


# Student Management
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    for s in store["students"].values():
        if s.get("email") == data.email and not s.get("is_deleted"):
            return {"error": "Email already exists"}
    
    if data.program_id and data.program_id not in store["programs"]:
        return {"error": "Program not found"}
    if data.department_id and data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    record_id = str(uuid.uuid4())
    seq = _get_sequence(store, "student")
    student_number = f"STU-{seq:06d}"
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_number": student_number,
        **data.model_dump(),
        "status": "active",
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return _enrich_student(store, record)


def get_students(store: dict[str, Any], search: str = None, status: str = None,
                 program_id: str = None, department_id: str = None,
                 enrollment_year: int = None, sort_by: str = "last_name",
                 order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = [s for s in store["students"].values() if not s.get("is_deleted")]
    
    if search:
        search_lower = search.lower()
        items = [s for s in items if (
            search_lower in s.get("first_name", "").lower() or
            search_lower in s.get("last_name", "").lower() or
            search_lower in s.get("email", "").lower() or
            search_lower in s.get("student_number", "").lower()
        )]
    
    if status:
        items = [s for s in items if s.get("status") == status]
    if program_id:
        items = [s for s in items if s.get("program_id") == program_id]
    if department_id:
        items = [s for s in items if s.get("department_id") == department_id]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_student(store, s) for s in items]
    return _paginate(enriched, page, page_size)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student or student.get("is_deleted"):
        return None
    return _enrich_student(store, student)


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student or student.get("is_deleted"):
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != student.get("email"):
        for s in store["students"].values():
            if s.get("email") == update_data["email"] and s["id"] != student_id and not s.get("is_deleted"):
                return {"error": "Email already exists"}
    
    if "program_id" in update_data and update_data["program_id"] and update_data["program_id"] not in store["programs"]:
        return {"error": "Program not found"}
    if "department_id" in update_data and update_data["department_id"] and update_data["department_id"] not in store["departments"]:
        return {"error": "Department not found"}
    
    for field, value in update_data.items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    return _enrich_student(store, student)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    student = store["students"].get(student_id)
    if not student or student.get("is_deleted"):
        return False
    student["is_deleted"] = True
    student["updated_at"] = datetime.utcnow()
    return True


async def import_students(store: dict[str, Any], file, validate_only: bool) -> dict:
    content = await file.read()
    try:
        text = content.decode("utf-8")
    except:
        text = content.decode("latin-1")
    
    reader = csv.DictReader(io.StringIO(text))
    errors = []
    successful = 0
    total_rows = 0
    
    for i, row in enumerate(reader, start=1):
        total_rows += 1
        if not row.get("first_name"):
            errors.append({"row": i, "field": "first_name", "message": "Required"})
            continue
        if not row.get("last_name"):
            errors.append({"row": i, "field": "last_name", "message": "Required"})
            continue
        if not row.get("email"):
            errors.append({"row": i, "field": "email", "message": "Required"})
            continue
        
        if not validate_only:
            try:
                data = StudentCreateRequest(
                    first_name=row["first_name"],
                    last_name=row["last_name"],
                    email=row["email"],
                    date_of_birth=date.fromisoformat(row.get("date_of_birth", "2000-01-01")),
                    gender=row.get("gender", "prefer_not_to_say"),
                )
                result = create_student(store, data)
                if "error" not in result:
                    successful += 1
                else:
                    errors.append({"row": i, "field": "email", "message": result["error"]})
            except Exception as e:
                errors.append({"row": i, "field": "unknown", "message": str(e)})
        else:
            successful += 1
    
    return {
        "total_rows": total_rows,
        "successful": successful,
        "failed": len(errors),
        "errors": errors,
    }


def get_student_history(store: dict[str, Any], student_id: str, page: int, page_size: int) -> Optional[dict]:
    if student_id not in store["students"]:
        return None
    
    items = [h for h in store["student_histories"].values() if h.get("student_id") == student_id]
    items.sort(key=lambda x: x.get("changed_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    result = dict(student)
    if student.get("program_id"):
        program = store["programs"].get(student["program_id"])
        result["program_name"] = program["name"] if program else None
    else:
        result["program_name"] = None
    
    if student.get("department_id"):
        dept = store["departments"].get(student["department_id"])
        result["department_name"] = dept["name"] if dept else None
    else:
        result["department_name"] = None
    
    return result


# Department Management
def create_department(store: dict[str, Any], data: DepartmentCreateRequest) -> dict:
    for d in store["departments"].values():
        if d.get("code") == data.code:
            return {"error": "Department code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["departments"][record_id] = record
    return _enrich_department(store, record)


def get_departments(store: dict[str, Any], search: str = None, is_active: bool = None,
                    sort_by: str = "name", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["departments"].values())
    
    if search:
        search_lower = search.lower()
        items = [d for d in items if search_lower in d.get("name", "").lower() or search_lower in d.get("code", "").lower()]
    
    if is_active is not None:
        items = [d for d in items if d.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_department(store, d) for d in items]
    return _paginate(enriched, page, page_size)


def get_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    dept = store["departments"].get(department_id)
    if not dept:
        return None
    return _enrich_department(store, dept)


def update_department(store: dict[str, Any], department_id: str, data: DepartmentUpdateRequest) -> Optional[dict]:
    dept = store["departments"].get(department_id)
    if not dept:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "code" in update_data and update_data["code"] != dept.get("code"):
        for d in store["departments"].values():
            if d.get("code") == update_data["code"] and d["id"] != department_id:
                return {"error": "Department code already exists"}
    
    for field, value in update_data.items():
        dept[field] = value
    dept["updated_at"] = datetime.utcnow()
    
    return _enrich_department(store, dept)


def delete_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    if department_id not in store["departments"]:
        return None
    
    for p in store["programs"].values():
        if p.get("department_id") == department_id and p.get("is_active"):
            return {"error": "Cannot delete department with active programs"}
    
    del store["departments"][department_id]
    return {}


def _enrich_department(store: dict[str, Any], dept: dict) -> dict:
    result = dict(dept)
    result["student_count"] = sum(1 for s in store["students"].values() if s.get("department_id") == dept["id"] and not s.get("is_deleted"))
    result["instructor_count"] = sum(1 for i in store["instructors"].values() if i.get("department_id") == dept["id"])
    result["course_count"] = sum(1 for c in store["courses"].values() if c.get("department_id") == dept["id"])
    return result


# Program Management
def create_program(store: dict[str, Any], data: ProgramCreateRequest) -> dict:
    if data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    for p in store["programs"].values():
        if p.get("code") == data.code:
            return {"error": "Program code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["programs"][record_id] = record
    return _enrich_program(store, record)


def get_programs(store: dict[str, Any], search: str = None, department_id: str = None,
                 degree_type: str = None, is_active: bool = None,
                 sort_by: str = "name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["programs"].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower() or search_lower in p.get("code", "").lower()]
    
    if department_id:
        items = [p for p in items if p.get("department_id") == department_id]
    if degree_type:
        items = [p for p in items if p.get("degree_type") == degree_type]
    if is_active is not None:
        items = [p for p in items if p.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_program(store, p) for p in items]
    return _paginate(enriched, page, page_size)


def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    program = store["programs"].get(program_id)
    if not program:
        return None
    return _enrich_program(store, program)


def update_program(store: dict[str, Any], program_id: str, data: ProgramUpdateRequest) -> Optional[dict]:
    program = store["programs"].get(program_id)
    if not program:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "department_id" in update_data and update_data["department_id"] not in store["departments"]:
        return {"error": "Department not found"}
    if "code" in update_data and update_data["code"] != program.get("code"):
        for p in store["programs"].values():
            if p.get("code") == update_data["code"] and p["id"] != program_id:
                return {"error": "Program code already exists"}
    
    for field, value in update_data.items():
        program[field] = value
    program["updated_at"] = datetime.utcnow()
    
    return _enrich_program(store, program)


def delete_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    if program_id not in store["programs"]:
        return None
    
    for e in store["enrollments"].values():
        if e.get("program_id") == program_id and e.get("status") in ["active", "registered"]:
            return {"error": "Cannot delete program with active enrollments"}
    
    del store["programs"][program_id]
    return {}


def _enrich_program(store: dict[str, Any], program: dict) -> dict:
    result = dict(program)
    dept = store["departments"].get(program.get("department_id"))
    result["department_name"] = dept["name"] if dept else ""
    result["enrolled_count"] = sum(1 for e in store["enrollments"].values() if e.get("program_id") == program["id"] and e.get("status") in ["active", "registered"])
    return result


# Course Management
def create_course(store: dict[str, Any], data: CourseCreateRequest) -> dict:
    if data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    for c in store["courses"].values():
        if c.get("code") == data.code:
            return {"error": "Course code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(exclude={"prerequisite_ids", "corequisite_ids"}),
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    
    if data.prerequisite_ids:
        for prereq_id in data.prerequisite_ids:
            if prereq_id in store["courses"]:
                store["course_prerequisites"][str(uuid.uuid4())] = {
                    "course_id": record_id,
                    "prerequisite_course_id": prereq_id,
                    "is_required": True,
                }
    
    if data.corequisite_ids:
        for coreq_id in data.corequisite_ids:
            if coreq_id in store["courses"]:
                store["course_corequisites"][str(uuid.uuid4())] = {
                    "course_id": record_id,
                    "corequisite_course_id": coreq_id,
                }
    
    return _enrich_course(store, record)


def get_courses(store: dict[str, Any], search: str = None, department_id: str = None,
                program_id: str = None, level: str = None,
                credit_hours_min: int = None, credit_hours_max: int = None,
                is_active: bool = None, sort_by: str = "code", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["courses"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("code", "").lower() or search_lower in c.get("title", "").lower()]
    
    if department_id:
        items = [c for c in items if c.get("department_id") == department_id]
    if level:
        items = [c for c in items if c.get("level") == level]
    if credit_hours_min is not None:
        items = [c for c in items if c.get("credit_hours", 0) >= credit_hours_min]
    if credit_hours_max is not None:
        items = [c for c in items if c.get("credit_hours", 0) <= credit_hours_max]
    if is_active is not None:
        items = [c for c in items if c.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_course(store, c) for c in items]
    return _paginate(enriched, page, page_size)


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if not course:
        return None
    return _enrich_course(store, course)


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdateRequest) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if not course:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "department_id" in update_data and update_data["department_id"] not in store["departments"]:
        return {"error": "Department not found"}
    if "code" in update_data and update_data["code"] != course.get("code"):
        for c in store["courses"].values():
            if c.get("code") == update_data["code"] and c["id"] != course_id:
                return {"error": "Course code already exists"}
    
    prereq_ids = update_data.pop("prerequisite_ids", None)
    coreq_ids = update_data.pop("corequisite_ids", None)
    
    for field, value in update_data.items():
        course[field] = value
    course["updated_at"] = datetime.utcnow()
    
    if prereq_ids is not None:
        to_del = [k for k, v in store["course_prerequisites"].items() if v.get("course_id") == course_id]
        for k in to_del:
            del store["course_prerequisites"][k]
        for prereq_id in prereq_ids:
            if prereq_id in store["courses"]:
                store["course_prerequisites"][str(uuid.uuid4())] = {
                    "course_id": course_id,
                    "prerequisite_course_id": prereq_id,
                    "is_required": True,
                }
    
    if coreq_ids is not None:
        to_del = [k for k, v in store["course_corequisites"].items() if v.get("course_id") == course_id]
        for k in to_del:
            del store["course_corequisites"][k]
        for coreq_id in coreq_ids:
            if coreq_id in store["courses"]:
                store["course_corequisites"][str(uuid.uuid4())] = {
                    "course_id": course_id,
                    "corequisite_course_id": coreq_id,
                }
    
    return _enrich_course(store, course)


def delete_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    if course_id not in store["courses"]:
        return None
    
    for s in store["course_sections"].values():
        if s.get("course_id") == course_id and s.get("status") not in ["cancelled"]:
            return {"error": "Cannot delete course with active sections"}
    
    del store["courses"][course_id]
    return {}


def _enrich_course(store: dict[str, Any], course: dict) -> dict:
    result = dict(course)
    dept = store["departments"].get(course.get("department_id"))
    result["department_name"] = dept["name"] if dept else ""
    
    prereqs = []
    for p in store["course_prerequisites"].values():
        if p.get("course_id") == course["id"]:
            prereq_course = store["courses"].get(p.get("prerequisite_course_id"))
            if prereq_course:
                prereqs.append({"id": prereq_course["id"], "code": prereq_course["code"], "title": prereq_course["title"]})
    result["prerequisites"] = prereqs
    
    coreqs = []
    for c in store["course_corequisites"].values():
        if c.get("course_id") == course["id"]:
            coreq_course = store["courses"].get(c.get("corequisite_course_id"))
            if coreq_course:
                coreqs.append({"id": coreq_course["id"], "code": coreq_course["code"], "title": coreq_course["title"]})
    result["corequisites"] = coreqs
    
    result["section_count"] = sum(1 for s in store["course_sections"].values() if s.get("course_id") == course["id"])
    return result


# Term Management
def create_term(store: dict[str, Any], data: TermCreateRequest) -> dict:
    if data.end_date <= data.start_date:
        return {"error": "End date must be after start date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["terms"][record_id] = record
    return _enrich_term(store, record)


def get_terms(store: dict[str, Any], academic_year: str = None, term_type: str = None,
              is_active: bool = None, sort_by: str = "start_date", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["terms"].values())
    
    if academic_year:
        items = [t for t in items if t.get("academic_year") == academic_year]
    if term_type:
        items = [t for t in items if t.get("term_type") == term_type]
    if is_active is not None:
        items = [t for t in items if t.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_term(store, t) for t in items]
    return _paginate(enriched, page, page_size)


def get_term(store: dict[str, Any], term_id: str) -> Optional[dict]:
    term = store["terms"].get(term_id)
    if not term:
        return None
    return _enrich_term(store, term)


def update_term(store: dict[str, Any], term_id: str, data: TermUpdateRequest) -> Optional[dict]:
    term = store["terms"].get(term_id)
    if not term:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    start = update_data.get("start_date", term.get("start_date"))
    end = update_data.get("end_date", term.get("end_date"))
    if end and start and end <= start:
        return {"error": "End date must be after start date"}
    
    for field, value in update_data.items():
        term[field] = value
    term["updated_at"] = datetime.utcnow()
    
    return _enrich_term(store, term)


def delete_term(store: dict[str, Any], term_id: str) -> Optional[dict]:
    if term_id not in store["terms"]:
        return None
    
    for s in store["course_sections"].values():
        if s.get("term_id") == term_id:
            return {"error": "Cannot delete term with sections"}
    
    del store["terms"][term_id]
    return {}


def _enrich_term(store: dict[str, Any], term: dict) -> dict:
    result = dict(term)
    now = datetime.utcnow()
    
    reg_start = term.get("registration_start")
    reg_end = term.get("registration_end")
    late_end = term.get("late_registration_end")
    
    if not reg_start or now < reg_start:
        phase = "closed"
    elif reg_end and now <= reg_end:
        phase = "open"
    elif late_end and now <= late_end:
        phase = "late"
    else:
        phase = "closed"
    
    result["registration_phase"] = phase
    result["section_count"] = sum(1 for s in store["course_sections"].values() if s.get("term_id") == term["id"])
    result["enrollment_count"] = sum(1 for e in store["enrollments"].values() if e.get("term_id") == term["id"])
    return result


# Course Section Management
def create_course_section(store: dict[str, Any], data: CourseSectionCreateRequest) -> dict:
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    if data.term_id not in store["terms"]:
        return {"error": "Term not found"}
    if data.instructor_id and data.instructor_id not in store["instructors"]:
        return {"error": "Instructor not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(exclude={"schedule"}),
        "enrolled_count": 0,
        "waitlist_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["course_sections"][record_id] = record
    
    if data.schedule:
        for sched in data.schedule:
            store["section_schedules"][str(uuid.uuid4())] = {
                "section_id": record_id,
                **sched.model_dump(),
            }
    
    return _enrich_section(store, record)


def get_course_sections(store: dict[str, Any], course_id: str = None, term_id: str = None,
                        instructor_id: str = None, status: str = None,
                        has_availability: bool = None, day_of_week: str = None,
                        sort_by: str = "section_number", order: str = "asc",
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store["course_sections"].values())
    
    if course_id:
        items = [s for s in items if s.get("course_id") == course_id]
    if term_id:
        items = [s for s in items if s.get("term_id") == term_id]
    if instructor_id:
        items = [s for s in items if s.get("instructor_id") == instructor_id]
    if status:
        items = [s for s in items if s.get("status") == status]
    if has_availability is not None:
        items = [s for s in items if (s.get("capacity", 0) - s.get("enrolled_count", 0) > 0) == has_availability]
    if day_of_week:
        section_ids_with_day = set()
        for sched in store["section_schedules"].values():
            if sched.get("day_of_week") == day_of_week:
                section_ids_with_day.add(sched.get("section_id"))
        items = [s for s in items if s["id"] in section_ids_with_day]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_section(store, s) for s in items]
    return _paginate(enriched, page, page_size)


def get_course_section(store: dict[str, Any], section_id: str) -> Optional[dict]:
    section = store["course_sections"].get(section_id)
    if not section:
        return None
    return _enrich_section(store, section)


def update_course_section(store: dict[str, Any], section_id: str, data: CourseSectionUpdateRequest) -> Optional[dict]:
    section = store["course_sections"].get(section_id)
    if not section:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "instructor_id" in update_data and update_data["instructor_id"] and update_data["instructor_id"] not in store["instructors"]:
        return {"error": "Instructor not found"}
    if "capacity" in update_data and update_data["capacity"] < section.get("enrolled_count", 0):
        return {"error": "Capacity cannot be less than enrolled count"}
    
    schedule = update_data.pop("schedule", None)
    
    for field, value in update_data.items():
        section[field] = value
    section["updated_at"] = datetime.utcnow()
    
    if schedule is not None:
        to_del = [k for k, v in store["section_schedules"].items() if v.get("section_id") == section_id]
        for k in to_del:
            del store["section_schedules"][k]
        for sched in schedule:
            store["section_schedules"][str(uuid.uuid4())] = {
                "section_id": section_id,
                **sched.model_dump() if hasattr(sched, 'model_dump') else sched,
            }
    
    return _enrich_section(store, section)


def delete_course_section(store: dict[str, Any], section_id: str) -> Optional[dict]:
    if section_id not in store["course_sections"]:
        return None
    
    for r in store["registrations"].values():
        if r.get("section_id") == section_id and r.get("status") in ["enrolled", "waitlisted"]:
            return {"error": "Cannot delete section with active registrations"}
    
    del store["course_sections"][section_id]
    return {}


def get_section_roster(store: dict[str, Any], section_id: str, status: str = None,
                       page: int = 1, page_size: int = 50) -> Optional[dict]:
    section = store["course_sections"].get(section_id)
    if not section:
        return None
    
    course = store["courses"].get(section.get("course_id"))
    regs = [r for r in store["registrations"].values() if r.get("section_id") == section_id]
    
    if status:
        regs = [r for r in regs if r.get("status") == status]
    
    students = []
    for reg in regs:
        student = store["students"].get(reg.get("student_id"))
        if student:
            students.append({
                "registration_id": reg["id"],
                "student_id": student["id"],
                "student_number": student.get("student_number", ""),
                "first_name": student.get("first_name", ""),
                "last_name": student.get("last_name", ""),
                "email": student.get("email", ""),
                "status": reg.get("status", "enrolled"),
                "registration_date": reg.get("registration_date"),
                "waitlist_position": reg.get("waitlist_position"),
            })
    
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    
    return {
        "section_id": section_id,
        "course_code": course["code"] if course else "",
        "course_title": course["title"] if course else "",
        "section_number": section.get("section_number", ""),
        "students": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def _enrich_section(store: dict[str, Any], section: dict) -> dict:
    result = dict(section)
    course = store["courses"].get(section.get("course_id"))
    term = store["terms"].get(section.get("term_id"))
    instructor = store["instructors"].get(section.get("instructor_id")) if section.get("instructor_id") else None
    
    result["course_code"] = course["code"] if course else ""
    result["course_title"] = course["title"] if course else ""
    result["term_name"] = term["name"] if term else ""
    result["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}" if instructor else None
    result["available_seats"] = section.get("capacity", 0) - section.get("enrolled_count", 0)
    result["credit_hours"] = course["credit_hours"] if course else 0
    
    schedules = [s for s in store["section_schedules"].values() if s.get("section_id") == section["id"]]
    result["schedule"] = [{"day_of_week": s.get("day_of_week"), "start_time": s.get("start_time"), "end_time": s.get("end_time")} for s in schedules]
    
    return result


# Enrollment Management
def create_enrollment(store: dict[str, Any], data: EnrollmentCreateRequest) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    if data.program_id not in store["programs"]:
        return {"error": "Program not found"}
    if data.term_id not in store["terms"]:
        return {"error": "Term not found"}
    
    for e in store["enrollments"].values():
        if (e.get("student_id") == data.student_id and
            e.get("program_id") == data.program_id and
            e.get("status") in ["active", "registered"]):
            return {"error": "Student already enrolled in this program"}
    
    for h in store["holds"].values():
        if h.get("student_id") == data.student_id and h.get("status") == "active" and h.get("blocks_registration"):
            return {"error": "Student has active hold blocking registration"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "application_review",
        "enrollment_date": date.today(),
        "actual_graduation": None,
        "gpa": None,
        "credits_completed": 0,
        "credits_in_progress": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    return _enrich_enrollment(store, record)


def get_enrollments(store: dict[str, Any], student_id: str = None, program_id: str = None,
                    term_id: str = None, status: str = None, enrollment_type: str = None,
                    sort_by: str = "enrollment_date", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["enrollments"].values())
    
    if student_id:
        items = [e for e in items if e.get("student_id") == student_id]
    if program_id:
        items = [e for e in items if e.get("program_id") == program_id]
    if term_id:
        items = [e for e in items if e.get("term_id") == term_id]
    if status:
        items = [e for e in items if e.get("status") == status]
    if enrollment_type:
        items = [e for e in items if e.get("enrollment_type") == enrollment_type]
    
    reverse = order == "desc"
    items.sort(key=lambda x: str(x.get(sort_by) or ""), reverse=reverse)
    
    enriched = [_enrich_enrollment(store, e) for e in items]
    return _paginate(enriched, page, page_size)


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    enrollment = store["enrollments"].get(enrollment_id)
    if not enrollment:
        return None
    return _enrich_enrollment(store, enrollment)


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdateRequest) -> Optional[dict]:
    enrollment = store["enrollments"].get(enrollment_id)
    if not enrollment:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        enrollment[field] = value
    enrollment["updated_at"] = datetime.utcnow()
    
    return _enrich_enrollment(store, enrollment)


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    return True


def update_enrollment_status(store: dict[str, Any], enrollment_id: str, data: EnrollmentStatusUpdateRequest) -> Optional[dict]:
    enrollment = store["enrollments"].get(enrollment_id)
    if not enrollment:
        return None
    
    valid_transitions = {
        "application_review": ["admitted", "withdrawn"],
        "admitted": ["confirmed", "withdrawn"],
        "confirmed": ["registered", "withdrawn"],
        "registered": ["active", "withdrawn"],
        "active": ["on_leave", "withdrawn", "graduated"],
        "on_leave": ["active", "withdrawn"],
    }
    
    current = enrollment.get("status")
    new_status = data.status
    
    if current in valid_transitions and new_status not in valid_transitions.get(current, []):
        return {"error": f"Invalid status transition from {current} to {new_status}"}
    
    enrollment["status"] = new_status
    enrollment["updated_at"] = datetime.utcnow()
    
    if new_status == "graduated":
        enrollment["actual_graduation"] = date.today()
    
    return _enrich_enrollment(store, enrollment)


def bulk_create_enrollments(store: dict[str, Any], data: BulkEnrollmentRequest) -> dict:
    results = []
    successful = 0
    failed = 0
    
    for i, enr_data in enumerate(data.enrollments):
        result = create_enrollment(store, enr_data)
        if "error" in result:
            results.append({"index": i, "success": False, "enrollment_id": None, "error": result["error"]})
            failed += 1
        else:
            results.append({"index": i, "success": True, "enrollment_id": result["id"], "error": None})
            successful += 1
    
    return {
        "total": len(data.enrollments),
        "successful": successful,
        "failed": failed,
        "results": results,
    }


def _enrich_enrollment(store: dict[str, Any], enrollment: dict) -> dict:
    result = dict(enrollment)
    student = store["students"].get(enrollment.get("student_id"))
    program = store["programs"].get(enrollment.get("program_id"))
    term = store["terms"].get(enrollment.get("term_id"))
    advisor = store["instructors"].get(enrollment.get("advisor_id")) if enrollment.get("advisor_id") else None
    
    result["student_name"] = f"{student['first_name']} {student['last_name']}" if student else ""
    result["student_number"] = student.get("student_number", "") if student else ""
    result["program_name"] = program["name"] if program else ""
    result["term_name"] = term["name"] if term else ""
    result["advisor_name"] = f"{advisor['first_name']} {advisor['last_name']}" if advisor else None
    
    has_holds = any(
        h.get("student_id") == enrollment.get("student_id") and h.get("status") == "active"
        for h in store["holds"].values()
    )
    result["has_active_holds"] = has_holds
    
    return result


# Hold Management
def create_hold(store: dict[str, Any], data: HoldCreateRequest) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    default_user_id = list(store["users"].keys())[0] if store["users"] else str(uuid.uuid4())
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "release_date": None,
        "release_reason": None,
        "released_by": None,
        "created_by": default_user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["holds"][record_id] = record
    return _enrich_hold(store, record)


def get_holds(store: dict[str, Any], student_id: str = None, hold_type: str = None,
              status: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["holds"].values())
    
    today = date.today()
    for h in items:
        if h.get("status") == "active" and h.get("expiry_date") and h.get("expiry_date") < today:
            h["status"] = "expired"
    
    if student_id:
        items = [h for h in items if h.get("student_id") == student_id]
    if hold_type:
        items = [h for h in items if h.get("hold_type") == hold_type]
    if status:
        items = [h for h in items if h.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=reverse)
    
    enriched = [_enrich_hold(store, h) for h in items]
    return _paginate(enriched, page, page_size)


def get_hold(store: dict[str, Any], hold_id: str) -> Optional[dict]:
    hold = store["holds"].get(hold_id)
    if not hold:
        return None
    return _enrich_hold(store, hold)


def update_hold(store: dict[str, Any], hold_id: str, data: HoldUpdateRequest) -> Optional[dict]:
    hold = store["holds"].get(hold_id)
    if not hold:
        return None
    
    if hold.get("status") == "released":
        return {"error": "Cannot update released hold"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        hold[field] = value
    hold["updated_at"] = datetime.utcnow()
    
    return _enrich_hold(store, hold)


def delete_hold(store: dict[str, Any], hold_id: str) -> bool:
    if hold_id not in store["holds"]:
        return False
    del store["holds"][hold_id]
    return True


def release_hold(store: dict[str, Any], hold_id: str, data: HoldReleaseRequest) -> Optional[dict]:
    hold = store["holds"].get(hold_id)
    if not hold:
        return None
    
    if hold.get("status") != "active":
        return {"error": "Hold is not active"}
    
    hold["status"] = "released"
    hold["release_date"] = datetime.utcnow()
    hold["release_reason"] = data.release_reason
    default_user_id = list(store["users"].keys())[0] if store["users"] else str(uuid.uuid4())
    hold["released_by"] = default_user_id
    hold["updated_at"] = datetime.utcnow()
    
    return _enrich_hold(store, hold)


def _enrich_hold(store: dict[str, Any], hold: dict) -> dict:
    result = dict(hold)
    student = store["students"].get(hold.get("student_id"))
    result["student_name"] = f"{student['first_name']} {student['last_name']}" if student else ""
    result["student_number"] = student.get("student_number", "") if student else ""
    return result


# Registration Management
def create_registration(store: dict[str, Any], data: RegistrationCreateRequest) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    section = store["course_sections"].get(data.section_id)
    if not section:
        return {"error": "Section not found"}
    
    for r in store["registrations"].values():
        if r.get("student_id") == data.student_id and r.get("section_id") == data.section_id:
            return {"error": "Already registered for this section"}
    
    for h in store["holds"].values():
        if h.get("student_id") == data.student_id and h.get("status") == "active" and h.get("blocks_registration"):
            if not data.override_prerequisites:
                return {"error": "Student has active hold blocking registration"}
    
    available = section.get("capacity", 0) - section.get("enrolled_count", 0)
    status = "enrolled"
    waitlist_position = None
    
    if available <= 0:
        if not data.override_capacity:
            if section.get("waitlist_capacity", 0) > section.get("waitlist_count", 0):
                status = "waitlisted"
                waitlist_position = section.get("waitlist_count", 0) + 1
            else:
                return {"error": "Section is full and waitlist is full"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "section_id": data.section_id,
        "status": status,
        "registration_type": data.registration_type,
        "registration_date": now,
        "waitlist_position": waitlist_position,
        "grade": None,
        "grade_points": None,
        "drop_date": None,
        "drop_reason": None,
        "override_used": data.override_prerequisites or data.override_capacity,
        "override_reason": data.override_reason,
        "created_at": now,
        "updated_at": now,
    }
    store["registrations"][record_id] = record
    
    if status == "enrolled":
        section["enrolled_count"] = section.get("enrolled_count", 0) + 1
    else:
        section["waitlist_count"] = section.get("waitlist_count", 0) + 1
    
    return _enrich_registration(store, record)


def get_registrations(store: dict[str, Any], student_id: str = None, section_id: str = None,
                      term_id: str = None, status: str = None, grade: str = None,
                      sort_by: str = "registration_date", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["registrations"].values())
    
    if student_id:
        items = [r for r in items if r.get("student_id") == student_id]
    if section_id:
        items = [r for r in items if r.get("section_id") == section_id]
    if term_id:
        section_ids = {s["id"] for s in store["course_sections"].values() if s.get("term_id") == term_id}
        items = [r for r in items if r.get("section_id") in section_ids]
    if status:
        items = [r for r in items if r.get("status") == status]
    if grade:
        items = [r for r in items if r.get("grade") == grade]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=reverse)
    
    enriched = [_enrich_registration(store, r) for r in items]
    return _paginate(enriched, page, page_size)


def get_registration(store: dict[str, Any], registration_id: str) -> Optional[dict]:
    reg = store["registrations"].get(registration_id)
    if not reg:
        return None
    return _enrich_registration(store, reg)


def update_registration(store: dict[str, Any], registration_id: str, data: RegistrationUpdateRequest) -> Optional[dict]:
    reg = store["registrations"].get(registration_id)
    if not reg:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        reg[field] = value
    reg["updated_at"] = datetime.utcnow()
    
    return _enrich_registration(store, reg)


def delete_registration(store: dict[str, Any], registration_id: str) -> Optional[dict]:
    reg = store["registrations"].get(registration_id)
    if not reg:
        return None
    
    if reg.get("status") not in ["dropped", "withdrawn"]:
        return {"error": "Can only delete dropped or withdrawn registrations"}
    
    del store["registrations"][registration_id]
    return {}


def validate_registration(store: dict[str, Any], data: RegistrationValidateRequest) -> dict:
    errors = []
    warnings = []
    schedule_conflicts = []
    missing_prerequisites = []
    
    student = store["students"].get(data.student_id)
    section = store["course_sections"].get(data.section_id)
    
    if not student:
        errors.append({"code": "STUDENT_NOT_FOUND", "message": "Student not found"})
    if not section:
        errors.append({"code": "SECTION_NOT_FOUND", "message": "Section not found"})
    
    if errors:
        return {
            "is_valid": False,
            "can_register": False,
            "can_waitlist": False,
            "warnings": warnings,
            "errors": errors,
            "schedule_conflicts": [],
            "missing_prerequisites": [],
        }
    
    for h in store["holds"].values():
        if h.get("student_id") == data.student_id and h.get("status") == "active" and h.get("blocks_registration"):
            errors.append({"code": "ACTIVE_HOLD", "message": "Student has active registration hold"})
    
    for r in store["registrations"].values():
        if r.get("student_id") == data.student_id and r.get("section_id") == data.section_id:
            errors.append({"code": "ALREADY_REGISTERED", "message": "Already registered"})
    
    available = section.get("capacity", 0) - section.get("enrolled_count", 0)
    can_register = available > 0 and not errors
    can_waitlist = section.get("waitlist_capacity", 0) > section.get("waitlist_count", 0) and not errors
    
    return {
        "is_valid": not errors,
        "can_register": can_register,
        "can_waitlist": can_waitlist,
        "warnings": warnings,
        "errors": errors,
        "schedule_conflicts": schedule_conflicts,
        "missing_prerequisites": missing_prerequisites,
    }


def drop_registration(store: dict[str, Any], registration_id: str, data: DropRegistrationRequest) -> Optional[dict]:
    reg = store["registrations"].get(registration_id)
    if not reg:
        return None
    
    if reg.get("status") not in ["enrolled", "waitlisted"]:
        return {"error": "Cannot drop this registration"}
    
    old_status = reg.get("status")
    section = store["course_sections"].get(reg.get("section_id"))
    
    reg["status"] = "dropped"
    reg["drop_date"] = datetime.utcnow()
    reg["drop_reason"] = data.reason
    reg["updated_at"] = datetime.utcnow()
    
    if section:
        if old_status == "enrolled":
            section["enrolled_count"] = max(0, section.get("enrolled_count", 0) - 1)
            _promote_waitlist(store, section)
        elif old_status == "waitlisted":
            section["waitlist_count"] = max(0, section.get("waitlist_count", 0) - 1)
    
    return _enrich_registration(store, reg)


def _promote_waitlist(store: dict[str, Any], section: dict) -> None:
    waitlisted = [r for r in store["registrations"].values()
                  if r.get("section_id") == section["id"] and r.get("status") == "waitlisted"]
    waitlisted.sort(key=lambda x: x.get("waitlist_position") or 999)
    
    if waitlisted:
        first = waitlisted[0]
        first["status"] = "enrolled"
        first["waitlist_position"] = None
        first["updated_at"] = datetime.utcnow()
        section["enrolled_count"] = section.get("enrolled_count", 0) + 1
        section["waitlist_count"] = max(0, section.get("waitlist_count", 0) - 1)


def _enrich_registration(store: dict[str, Any], reg: dict) -> dict:
    result = dict(reg)
    student = store["students"].get(reg.get("student_id"))
    section = store["course_sections"].get(reg.get("section_id"))
    course = store["courses"].get(section.get("course_id")) if section else None
    term = store["terms"].get(section.get("term_id")) if section else None
    
    result["student_name"] = f"{student['first_name']} {student['last_name']}" if student else ""
    result["student_number"] = student.get("student_number", "") if student else ""
    result["course_code"] = course["code"] if course else ""
    result["course_title"] = course["title"] if course else ""
    result["section_number"] = section.get("section_number", "") if section else ""
    result["term_id"] = section.get("term_id") if section else ""
    result["term_name"] = term["name"] if term else ""
    result["credit_hours"] = course["credit_hours"] if course else 0
    
    return result


# Shopping Cart
def get_shopping_cart(store: dict[str, Any], student_id: str, term_id: str) -> dict:
    term = store["terms"].get(term_id)
    items = [c for c in store["shopping_cart_items"].values()
             if c.get("student_id") == student_id and c.get("term_id") == term_id]
    
    cart_items = []
    total_credits = 0
    has_conflicts = False
    
    for item in items:
        section = store["course_sections"].get(item.get("section_id"))
        if section:
            course = store["courses"].get(section.get("course_id"))
            instructor = store["instructors"].get(section.get("instructor_id")) if section.get("instructor_id") else None
            schedules = [s for s in store["section_schedules"].values() if s.get("section_id") == section["id"]]
            
            available = section.get("capacity", 0) - section.get("enrolled_count", 0)
            validation_status = "valid" if available > 0 else "warning"
            messages = [] if available > 0 else ["Section is full"]
            
            cart_items.append({
                "id": item["id"],
                "student_id": student_id,
                "section_id": section["id"],
                "course_code": course["code"] if course else "",
                "course_title": course["title"] if course else "",
                "section_number": section.get("section_number", ""),
                "credit_hours": course["credit_hours"] if course else 0,
                "schedule": [{"day_of_week": s.get("day_of_week"), "start_time": s.get("start_time"), "end_time": s.get("end_time")} for s in schedules],
                "instructor_name": f"{instructor['first_name']} {instructor['last_name']}" if instructor else None,
                "available_seats": available,
                "validation_status": validation_status,
                "validation_messages": messages,
                "created_at": item.get("created_at"),
            })
            total_credits += course["credit_hours"] if course else 0
    
    return {
        "student_id": student_id,
        "term_id": term_id,
        "term_name": term["name"] if term else "",
        "items": cart_items,
        "total_credits": total_credits,
        "has_conflicts": has_conflicts,
        "can_checkout": len(cart_items) > 0 and not has_conflicts,
    }


def add_to_cart(store: dict[str, Any], data: CartItemCreateRequest) -> dict:
    if data.section_id not in store["course_sections"]:
        return {"error": "Section not found"}
    
    for c in store["shopping_cart_items"].values():
        if c.get("student_id") == data.student_id and c.get("section_id") == data.section_id:
            return {"error": "Already in cart"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["shopping_cart_items"][record_id] = record
    
    section = store["course_sections"].get(data.section_id)
    course = store["courses"].get(section.get("course_id")) if section else None
    instructor = store["instructors"].get(section.get("instructor_id")) if section and section.get("instructor_id") else None
    schedules = [s for s in store["section_schedules"].values() if s.get("section_id") == data.section_id]
    available = section.get("capacity", 0) - section.get("enrolled_count", 0) if section else 0
    
    return {
        "id": record_id,
        "student_id": data.student_id,
        "section_id": data.section_id,
        "course_code": course["code"] if course else "",
        "course_title": course["title"] if course else "",
        "section_number": section.get("section_number", "") if section else "",
        "credit_hours": course["credit_hours"] if course else 0,
        "schedule": [{"day_of_week": s.get("day_of_week"), "start_time": s.get("start_time"), "end_time": s.get("end_time")} for s in schedules],
        "instructor_name": f"{instructor['first_name']} {instructor['last_name']}" if instructor else None,
        "available_seats": available,
        "validation_status": "valid" if available > 0 else "warning",
        "validation_messages": [] if available > 0 else ["Section is full"],
        "created_at": now,
    }


def remove_from_cart(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["shopping_cart_items"]:
        return False
    del store["shopping_cart_items"][item_id]
    return True


def checkout_cart(store: dict[str, Any], data: CartCheckoutRequest) -> dict:
    items = [c for c in store["shopping_cart_items"].values()
             if c.get("student_id") == data.student_id and c.get("term_id") == data.term_id]
    
    if not items:
        return {"error": "Cart is empty"}
    
    successful = []
    failed = []
    total_credits = 0
    
    for item in items:
        section = store["course_sections"].get(item.get("section_id"))
        course = store["courses"].get(section.get("course_id")) if section else None
        
        reg_data = RegistrationCreateRequest(
            student_id=data.student_id,
            section_id=item.get("section_id"),
            registration_type="credit",
        )
        result = create_registration(store, reg_data)
        
        if "error" in result:
            failed.append({
                "section_id": item.get("section_id"),
                "course_code": course["code"] if course else "",
                "error": result["error"],
            })
        else:
            successful.append(result)
            total_credits += course["credit_hours"] if course else 0
            del store["shopping_cart_items"][item["id"]]
    
    return {
        "successful_registrations": successful,
        "failed_registrations": failed,
        "total_credits_registered": total_credits,
    }


# Attendance Session Management
def create_attendance_session(store: dict[str, Any], data: AttendanceSessionCreateRequest) -> dict:
    if data.section_id not in store["course_sections"]:
        return {"error": "Section not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_sessions"][record_id] = record
    return _enrich_attendance_session(store, record)


def get_attendance_sessions(store: dict[str, Any], section_id: str = None, instructor_id: str = None,
                            date_from: str = None, date_to: str = None, status: str = None,
                            sort_by: str = "session_date", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance_sessions"].values())
    
    if section_id:
        items = [s for s in items if s.get("section_id") == section_id]
    if instructor_id:
        section_ids = {s["id"] for s in store["course_sections"].values() if s.get("instructor_id") == instructor_id}
        items = [s for s in items if s.get("section_id") in section_ids]
    if date_from:
        date_from_obj = date.fromisoformat(date_from)
        items = [s for s in items if s.get("session_date") and s["session_date"] >= date_from_obj]
    if date_to:
        date_to_obj = date.fromisoformat(date_to)
        items = [s for s in items if s.get("session_date") and s["session_date"] <= date_to_obj]
    if status:
        items = [s for s in items if s.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda x: str(x.get(sort_by) or ""), reverse=reverse)
    
    enriched = [_enrich_attendance_session(store, s) for s in items]
    return _paginate(enriched, page, page_size)


def get_attendance_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    session = store["attendance_sessions"].get(session_id)
    if not session:
        return None
    return _enrich_attendance_session(store, session)


def update_attendance_session(store: dict[str, Any], session_id: str, data: AttendanceSessionUpdateRequest) -> Optional[dict]:
    session = store["attendance_sessions"].get(session_id)
    if not session:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        session[field] = value
    session["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance_session(store, session)


def delete_attendance_session(store: dict[str, Any], session_id: str) -> bool:
    if session_id not in store["attendance_sessions"]:
        return False
    
    to_del = [k for k, v in store["attendance_records"].items() if v.get("session_id") == session_id]
    for k in to_del:
        del store["attendance_records"][k]
    
    del store["attendance_sessions"][session_id]
    return True


def _enrich_attendance_session(store: dict[str, Any], session: dict) -> dict:
    result = dict(session)
    section = store["course_sections"].get(session.get("section_id"))
    course = store["courses"].get(section.get("course_id")) if section else None
    
    result["course_code"] = course["code"] if course else ""
    result["course_title"] = course["title"] if course else ""
    result["section_number"] = section.get("section_number", "") if section else ""
    result["total_enrolled"] = section.get("enrolled_count", 0) if section else 0
    
    records = [r for r in store["attendance_records"].values() if r.get("session_id") == session["id"]]
    result["present_count"] = sum(1 for r in records if r.get("status") == "present")
    result["absent_count"] = sum(1 for r in records if r.get("status") == "absent")
    result["excused_count"] = sum(1 for r in records if r.get("status") == "excused")
    result["late_count"] = sum(1 for r in records if r.get("status") == "late")
    
    total = result["total_enrolled"]
    present = result["present_count"] + result["late_count"]
    result["attendance_rate"] = (present / total * 100) if total > 0 else 0.0
    
    return result


# Attendance Record Management
def create_attendance_record(store: dict[str, Any], data: AttendanceRecordCreateRequest) -> dict:
    if data.session_id not in store["attendance_sessions"]:
        return {"error": "Session not found"}
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    for r in store["attendance_records"].values():
        if r.get("session_id") == data.session_id and r.get("student_id") == data.student_id:
            return {"error": "Attendance record already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    default_user_id = list(store["users"].keys())[0] if store["users"] else str(uuid.uuid4())
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_by": default_user_id,
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return _enrich_attendance_record(store, record)


def bulk_create_attendance_records(store: dict[str, Any], data: BulkAttendanceRecordRequest) -> dict:
    if data.session_id not in store["attendance_sessions"]:
        return {"session_id": data.session_id, "total": 0, "successful": 0, "failed": 0, "results": []}
    
    results = []
    successful = 0
    failed = 0
    
    for rec in data.records:
        rec_data = AttendanceRecordCreateRequest(
            session_id=data.session_id,
            student_id=rec.student_id,
            status=rec.status,
            check_in_time=rec.check_in_time,
            minutes_late=rec.minutes_late,
            notes=rec.notes,
        )
        result = create_attendance_record(store, rec_data)
        
        if "error" in result:
            results.append({"student_id": rec.student_id, "success": False, "record_id": None, "error": result["error"]})
            failed += 1
        else:
            results.append({"student_id": rec.student_id, "success": True, "record_id": result["id"], "error": None})
            successful += 1
    
    return {
        "session_id": data.session_id,
        "total": len(data.records),
        "successful": successful,
        "failed": failed,
        "results": results,
    }


def get_attendance_records(store: dict[str, Any], session_id: str = None, student_id: str = None,
                           section_id: str = None, status: str = None,
                           date_from: str = None, date_to: str = None,
                           sort_by: str = "recorded_at", order: str = "desc",
                           page: int = 1, page_size: int = 50) -> dict:
    items = list(store["attendance_records"].values())
    
    if session_id:
        items = [r for r in items if r.get("session_id") == session_id]
    if student_id:
        items = [r for r in items if r.get("student_id") == student_id]
    if section_id:
        session_ids = {s["id"] for s in store["attendance_sessions"].values() if s.get("section_id") == section_id}
        items = [r for r in items if r.get("session_id") in session_ids]
    if status:
        items = [r for r in items if r.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=reverse)
    
    enriched = [_enrich_attendance_record(store, r) for r in items]
    return _paginate(enriched, page, page_size)


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    return _enrich_attendance_record(store, record)


def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordUpdateRequest) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance_record(store, record)


def delete_attendance_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store["attendance_records"]:
        return False
    del store["attendance_records"][record_id]
    return True


def _enrich_attendance_record(store: dict[str, Any], record: dict) -> dict:
    result = dict(record)
    student = store["students"].get(record.get("student_id"))
    result["student_name"] = f"{student['first_name']} {student['last_name']}" if student else ""
    result["student_number"] = student.get("student_number", "") if student else ""
    return result


# Instructor Management
def create_instructor(store: dict[str, Any], data: InstructorCreateRequest) -> dict:
    if data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    for i in store["instructors"].values():
        if i.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    seq = _get_sequence(store, "instructor")
    employee_id = data.employee_id or f"EMP-{seq:06d}"
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "employee_id": employee_id,
        "created_at": now,
        "updated_at": now,
    }
    store["instructors"][record_id] = record
    return _enrich_instructor(store, record)


def get_instructors(store: dict[str, Any], search: str = None, department_id: str = None,
                    status: str = None, sort_by: str = "last_name", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["instructors"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_instructor(store, i) for i in items]
    return _paginate(enriched, page, page_size)


def get_instructor(store: dict[str, Any], instructor_id: str) -> Optional[dict]:
    instructor = store["instructors"].get(instructor_id)
    if not instructor:
        return None
    return _enrich_instructor(store, instructor)


def update_instructor(store: dict[str, Any], instructor_id: str, data: InstructorUpdateRequest) -> Optional[dict]:
    instructor = store["instructors"].get(instructor_id)
    if not instructor:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "department_id" in update_data and update_data["department_id"] not in store["departments"]:
        return {"error": "Department not found"}
    if "email" in update_data and update_data["email"] != instructor.get("email"):
        for i in store["instructors"].values():
            if i.get("email") == update_data["email"] and i["id"] != instructor_id:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        instructor[field] = value
    instructor["updated_at"] = datetime.utcnow()
    
    return _enrich_instructor(store, instructor)


def delete_instructor(store: dict[str, Any], instructor_id: str) -> Optional[dict]:
    if instructor_id not in store["instructors"]:
        return None
    
    for s in store["course_sections"].values():
        if s.get("instructor_id") == instructor_id and s.get("status") not in ["cancelled"]:
            return {"error": "Cannot delete instructor with active sections"}
    
    del store["instructors"][instructor_id]
    return {}


def _enrich_instructor(store: dict[str, Any], instructor: dict) -> dict:
    result = dict(instructor)
    dept = store["departments"].get(instructor.get("department_id"))
    result["department_name"] = dept["name"] if dept else ""
    result["full_name"] = f"{instructor.get('first_name', '')} {instructor.get('last_name', '')}"
    result["section_count"] = sum(1 for s in store["course_sections"].values() if s.get("instructor_id") == instructor["id"])
    return result


# User Management
def create_user(store: dict[str, Any], data: UserCreateRequest) -> dict:
    for u in store["users"].values():
        if u.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return _enrich_user(store, record)


def get_users(store: dict[str, Any], search: str = None, role: str = None,
              status: str = None, department_id: str = None,
              sort_by: str = "email", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if (
            search_lower in u.get("email", "").lower() or
            search_lower in u.get("first_name", "").lower() or
            search_lower in u.get("last_name", "").lower()
        )]
    
    if role:
        items = [u for u in items if u.get("role") == role]
    if status:
        items = [u for u in items if u.get("status") == status]
    if department_id:
        items = [u for u in items if u.get("department_id") == department_id]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_user(store, u) for u in items]
    return _paginate(enriched, page, page_size)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return _enrich_user(store, user)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    
    return _enrich_user(store, user)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    del store["users"][user_id]
    return True


def _enrich_user(store: dict[str, Any], user: dict) -> dict:
    result = dict(user)
    result["full_name"] = f"{user.get('first_name', '')} {user.get('last_name', '')}"
    dept = store["departments"].get(user.get("department_id")) if user.get("department_id") else None
    result["department_name"] = dept["name"] if dept else None
    return result


# Dashboard
def get_dashboard_stats(store: dict[str, Any], term_id: str = None) -> dict:
    students = list(store["students"].values())
    total_students = sum(1 for s in students if not s.get("is_deleted"))
    active_students = sum(1 for s in students if not s.get("is_deleted") and s.get("status") == "active")
    
    enrollments = list(store["enrollments"].values())
    total_enrollments = len(enrollments)
    active_enrollments = sum(1 for e in enrollments if e.get("status") == "active")
    
    courses = list(store["courses"].values())
    total_courses = len(courses)
    
    sections = list(store["course_sections"].values())
    if term_id:
        sections = [s for s in sections if s.get("term_id") == term_id]
    active_sections = sum(1 for s in sections if s.get("status") in ["open", "scheduled"])
    
    registrations = list(store["registrations"].values())
    total_registrations = len(registrations)
    
    records = list(store["attendance_records"].values())
    total_att = len(records)
    present = sum(1 for r in records if r.get("status") in ["present", "late"])
    attendance_rate = (present / total_att * 100) if total_att > 0 else 0.0
    
    students_with_holds = len(set(h.get("student_id") for h in store["holds"].values() if h.get("status") == "active"))
    pending_enrollments = sum(1 for e in enrollments if e.get("status") == "application_review")
    
    enrollment_by_status = {}
    for e in enrollments:
        st = e.get("status", "unknown")
        enrollment_by_status[st] = enrollment_by_status.get(st, 0) + 1
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_enrollments": total_enrollments,
        "active_enrollments": active_enrollments,
        "total_courses": total_courses,
        "active_sections": active_sections,
        "total_registrations": total_registrations,
        "attendance_rate": round(attendance_rate, 2),
        "students_with_holds": students_with_holds,
        "pending_enrollments": pending_enrollments,
        "enrollment_by_status": [{"status": k, "count": v} for k, v in enrollment_by_status.items()],
        "registration_trend": [],
        "attendance_by_day": [],
    }


# Reports
def get_attendance_summary_report(store: dict[str, Any], section_id: str = None, student_id: str = None,
                                  term_id: str = None, date_from: str = None, date_to: str = None,
                                  group_by: str = "student") -> dict:
    records = list(store["attendance_records"].values())
    
    if student_id:
        records = [r for r in records if r.get("student_id") == student_id]
    if section_id:
        session_ids = {s["id"] for s in store["attendance_sessions"].values() if s.get("section_id") == section_id}
        records = [r for r in records if r.get("session_id") in session_ids]
    
    total = len(records)
    present = sum(1 for r in records if r.get("status") == "present")
    absent = sum(1 for r in records if r.get("status") == "absent")
    excused = sum(1 for r in records if r.get("status") == "excused")
    late = sum(1 for r in records if r.get("status") == "late")
    
    sessions = set(r.get("session_id") for r in records)
    
    return {
        "period": {"from": date_from, "to": date_to},
        "summary": {
            "total_sessions": len(sessions),
            "total_records": total,
            "present_count": present,
            "absent_count": absent,
            "excused_count": excused,
            "late_count": late,
            "overall_rate": ((present + late) / total * 100) if total > 0 else 0.0,
        },
        "data": [],
    }


def get_enrollment_summary_report(store: dict[str, Any], term_id: str = None, program_id: str = None,
                                  department_id: str = None, group_by: str = "program") -> dict:
    enrollments = list(store["enrollments"].values())
    
    if term_id:
        enrollments = [e for e in enrollments if e.get("term_id") == term_id]
    if program_id:
        enrollments = [e for e in enrollments if e.get("program_id") == program_id]
    
    total = len(enrollments)
    active = sum(1 for e in enrollments if e.get("status") == "active")
    graduated = sum(1 for e in enrollments if e.get("status") == "graduated")
    withdrawn = sum(1 for e in enrollments if e.get("status") == "withdrawn")
    
    return {
        "summary": {
            "total_enrollments": total,
            "active_enrollments": active,
            "graduated": graduated,
            "withdrawn": withdrawn,
        },
        "data": [],
    }


def get_registration_summary_report(store: dict[str, Any], term_id: str = None, department_id: str = None,
                                    course_id: str = None, group_by: str = "course") -> dict:
    registrations = list(store["registrations"].values())
    
    if term_id:
        section_ids = {s["id"] for s in store["course_sections"].values() if s.get("term_id") == term_id}
        registrations = [r for r in registrations if r.get("section_id") in section_ids]
    if course_id:
        section_ids = {s["id"] for s in store["course_sections"].values() if s.get("course_id") == course_id}
        registrations = [r for r in registrations if r.get("section_id") in section_ids]
    
    total = len(registrations)
    enrolled = sum(1 for r in registrations if r.get("status") == "enrolled")
    waitlisted = sum(1 for r in registrations if r.get("status") == "waitlisted")
    dropped = sum(1 for r in registrations if r.get("status") == "dropped")
    completed = sum(1 for r in registrations if r.get("status") == "completed")
    
    total_credits = 0
    for r in registrations:
        section = store["course_sections"].get(r.get("section_id"))
        if section:
            course = store["courses"].get(section.get("course_id"))
            if course:
                total_credits += course.get("credit_hours", 0)
    
    return {
        "summary": {
            "total_registrations": total,
            "enrolled": enrolled,
            "waitlisted": waitlisted,
            "dropped": dropped,
            "completed": completed,
            "total_credits": total_credits,
        },
        "data": [],
    }


def export_report(store: dict[str, Any], data: ReportExportRequest) -> dict:
    export_id = str(uuid.uuid4())
    return {
        "export_id": export_id,
        "status": "completed",
        "download_url": f"/api/v1/reports/download/{export_id}",
        "expires_at": datetime.utcnow() + timedelta(hours=24),
    }


def list_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                    user_id: str = None, action: str = None, date_from: str = None,
                    date_to: str = None, sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 50) -> dict:
    items = list(store["audit_logs"].values())
    
    if entity_type:
        items = [l for l in items if l.get("entity_type") == entity_type]
    if entity_id:
        items = [l for l in items if l.get("entity_id") == entity_id]
    if user_id:
        items = [l for l in items if l.get("user_id") == user_id]
    if action:
        items = [l for l in items if l.get("action") == action]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=reverse)
    
    enriched = []
    for log in items:
        user = store["users"].get(log.get("user_id"))
        enriched.append({
            **log,
            "user_name": f"{user['first_name']} {user['last_name']}" if user else "System",
        })
    
    return _paginate(enriched, page, page_size)


# LMS Sync
def get_lms_sync_status(store: dict[str, Any]) -> dict:
    return {
        "is_connected": True,
        "last_sync": datetime.utcnow() - timedelta(hours=1),
        "next_scheduled_sync": datetime.utcnow() + timedelta(hours=5),
        "sync_status": {
            "courses": {"last_sync": datetime.utcnow() - timedelta(hours=1), "synced_count": 50, "error_count": 0},
            "enrollments": {"last_sync": datetime.utcnow() - timedelta(hours=1), "synced_count": 200, "error_count": 2},
            "students": {"last_sync": datetime.utcnow() - timedelta(hours=1), "synced_count": 150, "error_count": 0},
        },
    }


def trigger_lms_sync(store: dict[str, Any], data: LmsSyncTriggerRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "sync_type": data.sync_type,
        "status": "pending",
        "started_at": None,
        "completed_at": None,
        "records_processed": 0,
        "records_synced": 0,
        "records_failed": 0,
        "error_message": None,
        "created_at": now,
    }
    store["lms_sync_jobs"][record_id] = record
    return record


def list_lms_sync_jobs(store: dict[str, Any], sync_type: str = None, status: str = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store["lms_sync_jobs"].values())
    
    if sync_type:
        items = [j for j in items if j.get("sync_type") == sync_type]
    if status:
        items = [j for j in items if j.get("status") == status]
    
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


# Seed Data
def seed_data() -> None:
    store = get_store()
    if store["departments"]:
        return
    
    # Create departments
    dept1_id = str(uuid.uuid4())
    dept2_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store["departments"][dept1_id] = {
        "id": dept1_id,
        "name": "Computer Science",
        "code": "CS",
        "description": "Department of Computer Science and Engineering",
        "head_name": "Dr. Sarah Chen",
        "email": "cs@university.edu",
        "phone": "555-0101",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store["departments"][dept2_id] = {
        "id": dept2_id,
        "name": "Mathematics",
        "code": "MATH",
        "description": "Department of Mathematics and Statistics",
        "head_name": "Dr. Michael Brown",
        "email": "math@university.edu",
        "phone": "555-0102",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create programs
    prog1_id = str(uuid.uuid4())
    store["programs"][prog1_id] = {
        "id": prog1_id,
        "name": "Bachelor of Science in Computer Science",
        "code": "BSCS",
        "department_id": dept1_id,
        "degree_type": "bachelor",
        "description": "Four-year undergraduate program in Computer Science",
        "total_credits": 120,
        "duration_years": 4.0,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create courses
    course1_id = str(uuid.uuid4())
    course2_id = str(uuid.uuid4())
    
    store["courses"][course1_id] = {
        "id": course1_id,
        "code": "CS101",
        "title": "Introduction to Programming",
        "description": "Fundamentals of programming using Python",
        "department_id": dept1_id,
        "credit_hours": 3,
        "level": "100",
        "lecture_hours": 2.0,
        "lab_hours": 2.0,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store["courses"][course2_id] = {
        "id": course2_id,
        "code": "MATH201",
        "title": "Calculus I",
        "description": "Introduction to differential calculus",
        "department_id": dept2_id,
        "credit_hours": 4,
        "level": "200",
        "lecture_hours": 3.0,
        "lab_hours": 1.0,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create term
    term_id = str(uuid.uuid4())
    store["terms"][term_id] = {
        "id": term_id,
        "name": "Fall 2024",
        "academic_year": "2024-2025",
        "term_type": "fall",
        "start_date": date(2024, 8, 26),
        "end_date": date(2024, 12, 13),
        "registration_start": datetime(2024, 4, 1, 8, 0),
        "registration_end": datetime(2024, 8, 20, 23, 59),
        "late_registration_end": datetime(2024, 9, 3, 23, 59),
        "drop_deadline": date(2024, 9, 15),
        "withdrawal_deadline": date(2024, 11, 1),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create instructor