import uuid
import re
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate,
    EmergencyContactCreate, EmergencyContactUpdate,
    MedicalInfoUpdate,
    AttendanceCreate, AttendanceCorrection,
    BulkAttendanceCreate,
    DashboardWidgetUpdate,
    NotificationCreate,
    NotificationTemplateCreate, NotificationTemplateUpdate,
    ReportCreate,
    ScheduledReportCreate, ScheduledReportUpdate,
    WorkflowCreate, WorkflowUpdate,
    TaskCreate, TaskUpdate,
    GradeCreate, GradeUpdate,
    SectionCreate, SectionUpdate,
    UserCreate, UserUpdate,
    SettingsUpdate,
    AcademicYearCreate, AcademicYearUpdate,
)

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _get_full_name(first_name: str, middle_name: Optional[str], last_name: str) -> str:
    parts = [first_name]
    if middle_name:
        parts.append(middle_name)
    parts.append(last_name)
    return " ".join(parts)


def _calculate_attendance_stats(store: dict[str, Any], student_id: str) -> tuple[float, bool]:
    records = [r for r in store["attendance_records"].values() if r["student_id"] == student_id]
    if not records:
        return 100.0, False
    total = len(records)
    present = sum(1 for r in records if r["status"] in ["present", "late"])
    percentage = (present / total) * 100 if total > 0 else 100.0
    settings = _get_settings_record(store)
    threshold = settings.get("chronic_absence_threshold", 15)
    is_chronic = (100 - percentage) >= threshold
    return round(percentage, 2), is_chronic


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    grade = store["grades"].get(student["grade_id"], {})
    section = store["sections"].get(student["section_id"], {})
    attendance_pct, is_chronic = _calculate_attendance_stats(store, student["id"])
    return {
        **student,
        "full_name": _get_full_name(student["first_name"], student.get("middle_name"), student["last_name"]),
        "grade_name": grade.get("name", "Unknown"),
        "section_name": section.get("name", "Unknown"),
        "attendance_percentage": attendance_pct,
        "is_chronic_absentee": is_chronic,
    }


def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, action: str, changes: Optional[dict] = None, user_id: str = DEFAULT_USER_ID):
    user = store["users"].get(user_id, {})
    record = {
        "id": str(uuid.uuid4()),
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "user_id": user_id,
        "user_name": _get_full_name(user.get("first_name", "System"), None, user.get("last_name", "User")),
        "user_role": user.get("role", "system"),
        "changes": changes,
        "ip_address": "127.0.0.1",
        "user_agent": "Internal",
        "created_at": datetime.utcnow(),
    }
    store["audit_logs"][record["id"]] = record


def _get_settings_record(store: dict[str, Any]) -> dict:
    settings_list = list(store["settings"].values())
    if settings_list:
        return settings_list[0]
    return {
        "school_name": "Sample School",
        "timezone": "UTC",
        "date_format": "YYYY-MM-DD",
        "time_format": "HH:mm",
        "chronic_absence_threshold": 15.0,
        "escalation_threshold": 20.0,
        "notification_sla_minutes": 30,
        "session_timeout_minutes": 30,
        "mfa_enabled": False,
        "default_language": "en",
        "supported_languages": ["en", "es"],
    }


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    if data.grade_id not in store["grades"]:
        return {"error": "Grade not found", "status_code": 404}
    if data.section_id not in store["sections"]:
        return {"error": "Section not found", "status_code": 404}
    section = store["sections"][data.section_id]
    if section["grade_id"] != data.grade_id:
        return {"error": "Section does not belong to the specified grade", "status_code": 422}
    for s in store["students"].values():
        if s["student_id_number"] == data.student_id_number:
            return {"error": "Student ID number already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    
    medical_id = str(uuid.uuid4())
    store["medical_infos"][medical_id] = {
        "id": medical_id,
        "student_id": record_id,
        "blood_type": None,
        "allergies": None,
        "medications": None,
        "medical_conditions": None,
        "dietary_restrictions": None,
        "emergency_medical_consent": False,
        "insurance_provider": None,
        "insurance_policy_number": None,
        "physician_name": None,
        "physician_phone": None,
        "updated_at": now,
    }
    
    _create_audit_log(store, "student", record_id, "create")
    return _enrich_student(store, record)


def get_students(store: dict[str, Any], search: str = None, grade_level: str = None,
                 section: str = None, status: str = None, chronic_absentee: bool = None,
                 sort_by: str = "created_at", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [s for s in items if 
                 search_lower in s.get("first_name", "").lower() or
                 search_lower in s.get("last_name", "").lower() or
                 search_lower in s.get("student_id_number", "").lower() or
                 search_lower in str(s.get("email", "")).lower()]
    
    if grade_level:
        grade_ids = [g["id"] for g in store["grades"].values() if g["name"] == grade_level]
        items = [s for s in items if s["grade_id"] in grade_ids]
    
    if section:
        section_ids = [sec["id"] for sec in store["sections"].values() if sec["name"] == section]
        items = [s for s in items if s["section_id"] in section_ids]
    
    if status:
        items = [s for s in items if s.get("status") == status]
    
    enriched = [_enrich_student(store, s) for s in items]
    
    if chronic_absentee is not None:
        enriched = [s for s in enriched if s["is_chronic_absentee"] == chronic_absentee]
    
    reverse = (order == "desc")
    enriched.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    return _enrich_student(store, student)


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "grade_id" in update_data and update_data["grade_id"] not in store["grades"]:
        return {"error": "Grade not found", "status_code": 404}
    if "section_id" in update_data and update_data["section_id"] not in store["sections"]:
        return {"error": "Section not found", "status_code": 404}
    
    old_values = {k: student.get(k) for k in update_data.keys()}
    
    for field, value in update_data.items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "student", student_id, "update", {"before": old_values, "after": update_data})
    return _enrich_student(store, student)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    del store["students"][student_id]
    
    contacts_to_delete = [c["id"] for c in store["emergency_contacts"].values() if c["student_id"] == student_id]
    for cid in contacts_to_delete:
        del store["emergency_contacts"][cid]
    
    medical_to_delete = [m["id"] for m in store["medical_infos"].values() if m["student_id"] == student_id]
    for mid in medical_to_delete:
        del store["medical_infos"][mid]
    
    attendance_to_delete = [a["id"] for a in store["attendance_records"].values() if a["student_id"] == student_id]
    for aid in attendance_to_delete:
        del store["attendance_records"][aid]
    
    _create_audit_log(store, "student", student_id, "delete")
    return True


def bulk_import_students(store: dict[str, Any], content: bytes, filename: str, skip_duplicates: bool) -> dict:
    imported_count = 0
    skipped_count = 0
    error_count = 0
    errors = []
    
    try:
        text_content = content.decode('utf-8')
        reader = csv.DictReader(io.StringIO(text_content))
        
        for row_num, row in enumerate(reader, start=2):
            try:
                student_id_number = row.get("student_id_number", "").strip()
                existing = [s for s in store["students"].values() if s["student_id_number"] == student_id_number]
                
                if existing:
                    if skip_duplicates:
                        skipped_count += 1
                        continue
                    else:
                        errors.append({"row": row_num, "message": f"Duplicate student_id_number: {student_id_number}"})
                        error_count += 1
                        continue
                
                grade_name = row.get("grade", "").strip()
                section_name = row.get("section", "").strip()
                
                grade = next((g for g in store["grades"].values() if g["name"] == grade_name), None)
                section = next((s for s in store["sections"].values() if s["name"] == section_name), None)
                
                if not grade:
                    errors.append({"row": row_num, "message": f"Grade not found: {grade_name}"})
                    error_count += 1
                    continue
                
                if not section:
                    errors.append({"row": row_num, "message": f"Section not found: {section_name}"})
                    error_count += 1
                    continue
                
                dob_str = row.get("date_of_birth", "").strip()
                try:
                    dob = datetime.strptime(dob_str, "%Y-%m-%d").date()
                except ValueError:
                    errors.append({"row": row_num, "message": f"Invalid date format: {dob_str}"})
                    error_count += 1
                    continue
                
                student_data = StudentCreate(
                    student_id_number=student_id_number,
                    first_name=row.get("first_name", "").strip(),
                    middle_name=row.get("middle_name", "").strip() or None,
                    last_name=row.get("last_name", "").strip(),
                    date_of_birth=dob,
                    gender=row.get("gender", "other").strip().lower(),
                    grade_id=grade["id"],
                    section_id=section["id"],
                    status=row.get("status", "active").strip().lower() or "active",
                )
                
                result = create_student(store, student_data)
                if isinstance(result, dict) and "error" in result:
                    errors.append({"row": row_num, "message": result["error"]})
                    error_count += 1
                else:
                    imported_count += 1
                    
            except Exception as e:
                errors.append({"row": row_num, "message": str(e)})
                error_count += 1
                
    except Exception as e:
        errors.append({"row": 0, "message": f"File parsing error: {str(e)}"})
        error_count += 1
    
    return {
        "imported_count": imported_count,
        "skipped_count": skipped_count,
        "error_count": error_count,
        "errors": errors,
    }


def list_duplicate_students(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    students = list(store["students"].values())
    duplicate_groups = []
    processed_ids = set()
    
    for i, s1 in enumerate(students):
        if s1["id"] in processed_ids:
            continue
        
        matches = []
        for s2 in students[i+1:]:
            if s2["id"] in processed_ids:
                continue
            
            score = 0
            reason = []
            
            if s1["first_name"].lower() == s2["first_name"].lower() and s1["last_name"].lower() == s2["last_name"].lower():
                score += 50
                reason.append("Same name")
            
            if s1.get("date_of_birth") == s2.get("date_of_birth"):
                score += 30
                reason.append("Same DOB")
            
            if s1["student_id_number"][:5] == s2["student_id_number"][:5]:
                score += 20
                reason.append("Similar ID")
            
            if score >= 50:
                matches.append((s2, score, ", ".join(reason)))
        
        if matches:
            group_students = [_enrich_student(store, s1)]
            processed_ids.add(s1["id"])
            for match, score, reason in matches:
                group_students.append(_enrich_student(store, match))
                processed_ids.add(match["id"])
            
            duplicate_groups.append({
                "group_id": str(uuid.uuid4()),
                "match_score": max(m[1] for m in matches),
                "match_reason": matches[0][2],
                "students": group_students,
            })
    
    total = len(duplicate_groups)
    start = (page - 1) * page_size
    paginated = duplicate_groups[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def merge_duplicate_students(store: dict[str, Any], primary_id: str, merge_ids: List[str]) -> Optional[dict]:
    primary = store["students"].get(primary_id)
    if not primary:
        return None
    
    for merge_id in merge_ids:
        if merge_id not in store["students"]:
            return {"error": f"Student {merge_id} not found", "status_code": 404}
    
    for merge_id in merge_ids:
        for contact in list(store["emergency_contacts"].values()):
            if contact["student_id"] == merge_id:
                contact["student_id"] = primary_id
        
        for record in list(store["attendance_records"].values()):
            if record["student_id"] == merge_id:
                record["student_id"] = primary_id
        
        del store["students"][merge_id]
        
        for med in list(store["medical_infos"].values()):
            if med["student_id"] == merge_id:
                del store["medical_infos"][med["id"]]
    
    _create_audit_log(store, "student", primary_id, "update", {"merged_ids": merge_ids})
    return _enrich_student(store, primary)


def export_students(store: dict[str, Any], format: str, grade_level: str = None, 
                    section: str = None, status: str = None) -> tuple:
    result = get_students(store, grade_level=grade_level, section=section, status=status, page_size=10000)
    students = result["items"]
    
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["ID", "Student ID", "Name", "Grade", "Section", "Status", "Email", "Phone"])
        for s in students:
            writer.writerow([
                s["id"], s["student_id_number"], s["full_name"],
                s["grade_name"], s["section_name"], s["status"],
                s.get("email", ""), s.get("phone", "")
            ])
        content = output.getvalue().encode('utf-8')
        return content, "students.csv", "text/csv"
    
    lines = ["Student Directory Report", "=" * 40, ""]
    for s in students:
        lines.append(f"ID: {s['student_id_number']}")
        lines.append(f"Name: {s['full_name']}")
        lines.append(f"Grade: {s['grade_name']} - Section: {s['section_name']}")
        lines.append(f"Status: {s['status']}")
        lines.append("-" * 20)
    
    content = "\n".join(lines).encode('utf-8')
    
    if format == "pdf":
        return content, "students.pdf", "application/pdf"
    return content, "students.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


# Emergency Contact functions
def list_emergency_contacts(store: dict[str, Any], student_id: str) -> List[dict]:
    contacts = [c for c in store["emergency_contacts"].values() if c["student_id"] == student_id]
    contacts.sort(key=lambda x: x.get("priority", 1))
    return contacts


def create_emergency_contact(store: dict[str, Any], student_id: str, data: EmergencyContactCreate) -> dict:
    existing = [c for c in store["emergency_contacts"].values() if c["student_id"] == student_id]
    if len(existing) >= 5:
        return {"error": "Maximum 5 emergency contacts allowed per student", "status_code": 400}
    
    if data.is_primary:
        for c in existing:
            c["is_primary"] = False
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["emergency_contacts"][record_id] = record
    return record


def update_emergency_contact(store: dict[str, Any], student_id: str, contact_id: str, data: EmergencyContactUpdate) -> Optional[dict]:
    contact = store["emergency_contacts"].get(contact_id)
    if not contact or contact["student_id"] != student_id:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("is_primary"):
        for c in store["emergency_contacts"].values():
            if c["student_id"] == student_id and c["id"] != contact_id:
                c["is_primary"] = False
    
    for field, value in update_data.items():
        contact[field] = value
    contact["updated_at"] = datetime.utcnow()
    
    return contact


def delete_emergency_contact(store: dict[str, Any], student_id: str, contact_id: str) -> bool:
    contact = store["emergency_contacts"].get(contact_id)
    if not contact or contact["student_id"] != student_id:
        return False
    del store["emergency_contacts"][contact_id]
    return True


# Medical Info functions
def get_medical_info(store: dict[str, Any], student_id: str) -> dict:
    for med in store["medical_infos"].values():
        if med["student_id"] == student_id:
            return med
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        "blood_type": None,
        "allergies": None,
        "medications": None,
        "medical_conditions": None,
        "dietary_restrictions": None,
        "emergency_medical_consent": False,
        "insurance_provider": None,
        "insurance_policy_number": None,
        "physician_name": None,
        "physician_phone": None,
        "updated_at": now,
    }
    store["medical_infos"][record_id] = record
    return record


def update_medical_info(store: dict[str, Any], student_id: str, data: MedicalInfoUpdate) -> dict:
    med = get_medical_info(store, student_id)
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        med[field] = value
    med["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "medical_info", med["id"], "update")
    return med


# Attendance functions
def _enrich_attendance(store: dict[str, Any], record: dict) -> dict:
    student = store["students"].get(record["student_id"], {})
    user = store["users"].get(record["marked_by"], {})
    return {
        **record,
        "student_name": _get_full_name(student.get("first_name", ""), student.get("middle_name"), student.get("last_name", "")),
        "student_id_number": student.get("student_id_number", ""),
        "marked_by_name": _get_full_name(user.get("first_name", "System"), None, user.get("last_name", "User")),
    }


def list_attendance_records(store: dict[str, Any], date_param: date = None, grade_level: str = None,
                            section: str = None, status: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["attendance_records"].values())
    
    if date_param:
        items = [r for r in items if r["date"] == date_param]
    
    if grade_level:
        grade_ids = [g["id"] for g in store["grades"].values() if g["name"] == grade_level]
        student_ids = [s["id"] for s in store["students"].values() if s["grade_id"] in grade_ids]
        items = [r for r in items if r["student_id"] in student_ids]
    
    if section:
        section_ids = [s["id"] for s in store["sections"].values() if s["name"] == section]
        student_ids = [s["id"] for s in store["students"].values() if s["section_id"] in section_ids]
        items = [r for r in items if r["student_id"] in student_ids]
    
    if status:
        items = [r for r in items if r["status"] == status]
    
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_attendance(store, r) for r in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def mark_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found", "status_code": 404}
    
    if data.date > date.today():
        return {"error": "Cannot mark attendance for future dates", "status_code": 400}
    
    for r in store["attendance_records"].values():
        if r["student_id"] == data.student_id and r["date"] == data.date:
            return {"error": "Attendance already marked for this student on this date", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "marked_by": DEFAULT_USER_ID,
        "is_corrected": False,
        "correction_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    
    return _enrich_attendance(store, record)


def bulk_mark_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    success_count = 0
    error_count = 0
    errors = []
    
    if data.date > date.today():
        return {"success_count": 0, "error_count": len(data.records), 
                "errors": [{"student_id": r.student_id, "message": "Cannot mark future attendance"} for r in data.records]}
    
    for rec in data.records:
        if rec.student_id not in store["students"]:
            errors.append({"student_id": rec.student_id, "message": "Student not found"})
            error_count += 1
            continue
        
        existing = None
        for r in store["attendance_records"].values():
            if r["student_id"] == rec.student_id and r["date"] == data.date:
                existing = r
                break
        
        if existing:
            existing["status"] = rec.status
            existing["notes"] = rec.notes
            existing["updated_at"] = datetime.utcnow()
        else:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            store["attendance_records"][record_id] = {
                "id": record_id,
                "student_id": rec.student_id,
                "date": data.date,
                "status": rec.status,
                "arrival_time": None,
                "departure_time": None,
                "notes": rec.notes,
                "marked_by": DEFAULT_USER_ID,
                "is_corrected": False,
                "correction_reason": None,
                "created_at": now,
                "updated_at": now,
            }
        success_count += 1
    
    return {"success_count": success_count, "error_count": error_count, "errors": errors}


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    return _enrich_attendance(store, record)


def correct_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceCorrection) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    
    old_status = record["status"]
    record["status"] = data.status
    record["arrival_time"] = data.arrival_time
    record["departure_time"] = data.departure_time
    record["notes"] = data.notes
    record["is_corrected"] = True
    record["correction_reason"] = data.correction_reason
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "attendance", attendance_id, "update", 
                      {"old_status": old_status, "new_status": data.status, "reason": data.correction_reason})
    
    return _enrich_attendance(store, record)


def get_class_attendance(store: dict[str, Any], date_param: date, grade_level: str, section: str) -> dict:
    grade_ids = [g["id"] for g in store["grades"].values() if g["name"] == grade_level]
    section_ids = [s["id"] for s in store["sections"].values() if s["name"] == section]
    
    students = [s for s in store["students"].values() 
                if s["grade_id"] in grade_ids and s["section_id"] in section_ids and s.get("status") == "active"]
    
    attendance_map = {}
    for r in store["attendance_records"].values():
        if r["date"] == date_param:
            attendance_map[r["student_id"]] = r
    
    student_entries = []
    present_count = absent_count = late_count = leave_count = unmarked_count = 0
    
    for student in students:
        att = attendance_map.get(student["id"])
        if att:
            status = att["status"]
            if status == "present":
                present_count += 1
            elif status == "absent":
                absent_count += 1
            elif status == "late":
                late_count += 1
            elif status == "leave":
                leave_count += 1
        else:
            status = "unmarked"
            unmarked_count += 1
        
        student_entries.append({
            "student_id": student["id"],
            "student_id_number": student["student_id_number"],
            "student_name": _get_full_name(student["first_name"], student.get("middle_name"), student["last_name"]),
            "attendance_id": att["id"] if att else None,
            "status": status,
            "notes": att.get("notes") if att else None,
        })
    
    return {
        "date": date_param,
        "grade_level": grade_level,
        "section": section,
        "total_students": len(students),
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "leave_count": leave_count,
        "unmarked_count": unmarked_count,
        "students": student_entries,
    }


def get_student_attendance(store: dict[str, Any], student_id: str, start_date: date = None,
                           end_date: date = None, page: int = 1, page_size: int = 30) -> dict:
    records = [r for r in store["attendance_records"].values() if r["student_id"] == student_id]
    
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    
    records.sort(key=lambda x: x["date"], reverse=True)
    
    total_days = len(records)
    present_days = sum(1 for r in records if r["status"] == "present")
    absent_days = sum(1 for r in records if r["status"] == "absent")
    late_days = sum(1 for r in records if r["status"] == "late")
    leave_days = sum(1 for r in records if r["status"] == "leave")
    attendance_pct = ((present_days + late_days) / total_days * 100) if total_days > 0 else 100.0
    
    total = len(records)
    start = (page - 1) * page_size
    paginated = [_enrich_attendance(store, r) for r in records[start:start + page_size]]
    
    return {
        "items": paginated,
        "summary": {
            "total_days": total_days,
            "present_days": present_days,
            "absent_days": absent_days,
            "late_days": late_days,
            "leave_days": leave_days,
            "attendance_percentage": round(attendance_pct, 2),
        },
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def export_attendance(store: dict[str, Any], format: str, report_type: str, start_date: date,
                      end_date: date, grade_level: str = None, section: str = None) -> tuple:
    records = [r for r in store["attendance_records"].values() 
               if start_date <= r["date"] <= end_date]
    
    if grade_level:
        grade_ids = [g["id"] for g in store["grades"].values() if g["name"] == grade_level]
        student_ids = [s["id"] for s in store["students"].values() if s["grade_id"] in grade_ids]
        records = [r for r in records if r["student_id"] in student_ids]
    
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Date", "Student ID", "Student Name", "Status", "Notes"])
        for r in records:
            enriched = _enrich_attendance(store, r)
            writer.writerow([
                str(r["date"]), enriched["student_id_number"], enriched["student_name"],
                r["status"], r.get("notes", "")
            ])
        content = output.getvalue().encode('utf-8')
        return content, f"attendance_{report_type}.csv", "text/csv"
    
    lines = [f"Attendance Report - {report_type.title()}", f"Period: {start_date} to {end_date}", "=" * 40, ""]
    for r in records:
        enriched = _enrich_attendance(store, r)
        lines.append(f"Date: {r['date']} | {enriched['student_name']} | Status: {r['status']}")
    
    content = "\n".join(lines).encode('utf-8')
    ext = "pdf" if format == "pdf" else "xlsx"
    media = "application/pdf" if format == "pdf" else "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    return content, f"attendance_{report_type}.{ext}", media


def get_student_audit_log(store: dict[str, Any], student_id: str, page: int = 1, page_size: int = 20) -> dict:
    logs = [l for l in store["audit_logs"].values() 
            if l["entity_type"] == "student" and l["entity_id"] == student_id]
    logs.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(logs)
    start = (page - 1) * page_size
    paginated = logs[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], date_param: date = None) -> dict:
    target_date = date_param or date.today()
    
    active_students = [s for s in store["students"].values() if s.get("status") == "active"]
    total_students = len(active_students)
    
    attendance_today = {r["student_id"]: r for r in store["attendance_records"].values() if r["date"] == target_date}
    
    present_count = sum(1 for r in attendance_today.values() if r["status"] == "present")
    absent_count = sum(1 for r in attendance_today.values() if r["status"] == "absent")
    late_count = sum(1 for r in attendance_today.values() if r["status"] == "late")
    leave_count = sum(1 for r in attendance_today.values() if r["status"] == "leave")
    unmarked_count = total_students - len(attendance_today)
    
    attendance_rate = ((present_count + late_count) / total_students * 100) if total_students > 0 else 0
    
    chronic_count = 0
    settings = _get_settings_record(store)
    threshold = settings.get("chronic_absence_threshold", 15)
    for s in active_students:
        _, is_chronic = _calculate_attendance_stats(store, s["id"])
        if is_chronic:
            chronic_count += 1
    
    pending_notifications = sum(1 for n in store["notifications"].values() if n["status"] == "pending")
    pending_tasks = sum(1 for t in store["tasks"].values() if t["status"] in ["pending", "in_progress"])
    
    attendance_by_grade = []
    for grade in store["grades"].values():
        grade_students = [s for s in active_students if s["grade_id"] == grade["id"]]
        grade_att = [attendance_today.get(s["id"]) for s in grade_students]
        grade_present = sum(1 for a in grade_att if a and a["status"] in ["present", "late"])
        grade_rate = (grade_present / len(grade_students) * 100) if grade_students else 0
        attendance_by_grade.append({
            "grade_name": grade["name"],
            "attendance_rate": round(grade_rate, 2),
            "student_count": len(grade_students),
        })
    
    return {
        "date": target_date,
        "total_students": total_students,
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "leave_count": leave_count,
        "unmarked_count": unmarked_count,
        "attendance_rate": round(attendance_rate, 2),
        "chronic_absentee_count": chronic_count,
        "pending_notifications": pending_notifications,
        "pending_tasks": pending_tasks,
        "attendance_by_grade": attendance_by_grade,
    }


def get_attendance_trends(store: dict[str, Any], period: str, grade_level: str = None) -> dict:
    today = date.today()
    
    if period == "week":
        days = 7
    elif period == "month":
        days = 30
    elif period == "quarter":
        days = 90
    else:
        days = 365
    
    start_date = today - timedelta(days=days)
    
    active_students = [s for s in store["students"].values() if s.get("status") == "active"]
    if grade_level:
        grade_ids = [g["id"] for g in store["grades"].values() if g["name"] == grade_level]
        active_students = [s for s in active_students if s["grade_id"] in grade_ids]
    
    student_ids = {s["id"] for s in active_students}
    total_students = len(student_ids)
    
    data_points = []
    current = start_date
    while current <= today:
        day_records = [r for r in store["attendance_records"].values() 
                       if r["date"] == current and r["student_id"] in student_ids]
        present = sum(1 for r in day_records if r["status"] in ["present", "late"])
        absent = sum(1 for r in day_records if r["status"] == "absent")
        rate = (present / total_students * 100) if total_students > 0 else 0
        
        data_points.append({
            "date": current,
            "attendance_rate": round(rate, 2),
            "present_count": present,
            "absent_count": absent,
        })
        current += timedelta(days=1)
    
    return {"period": period, "data_points": data_points}


def get_chronic_absentees(store: dict[str, Any], threshold: float = 15, grade_level: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    active_students = [s for s in store["students"].values() if s.get("status") == "active"]
    
    if grade_level:
        grade_ids = [g["id"] for g in store["grades"].values() if g["name"] == grade_level]
        active_students = [s for s in active_students if s["grade_id"] in grade_ids]
    
    chronic_list = []
    for student in active_students:
        records = [r for r in store["attendance_records"].values() if r["student_id"] == student["id"]]
        if not records:
            continue
        
        total_days = len(records)
        absent_days = sum(1 for r in records if r["status"] == "absent")
        absence_pct = (absent_days / total_days * 100) if total_days > 0 else 0
        
        if absence_pct >= threshold:
            grade = store["grades"].get(student["grade_id"], {})
            section = store["sections"].get(student["section_id"], {})
            
            notifications = [n for n in store["notifications"].values() 
                           if n.get("student_id") == student["id"] and n["type"] == "chronic_absenteeism"]
            last_notif = max((n["created_at"].date() for n in notifications), default=None) if notifications else None
            
            escalation_status = "none"
            if notifications:
                escalation_status = "notified"
                if any(n["type"] == "escalation" for n in notifications):
                    escalation_status = "escalated"
            
            chronic_list.append({
                "student_id": student["id"],
                "student_id_number": student["student_id_number"],
                "student_name": _get_full_name(student["first_name"], student.get("middle_name"), student["last_name"]),
                "grade_name": grade.get("name", ""),
                "section_name": section.get("name", ""),
                "absence_percentage": round(absence_pct, 2),
                "absent_days": absent_days,
                "total_days": total_days,
                "escalation_status": escalation_status,
                "last_notification_date": last_notif,
            })
    
    chronic_list.sort(key=lambda x: x["absence_percentage"], reverse=True)
    
    total = len(chronic_list)
    start = (page - 1) * page_size
    paginated = chronic_list[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def list_dashboard_widgets(store: dict[str, Any]) -> List[dict]:
    widgets = list(store["dashboard_widgets"].values())
    widgets.sort(key=lambda x: x.get("position", 0))
    return widgets


def update_dashboard_widgets(store: dict[str, Any], widgets: List[DashboardWidgetUpdate]) -> List[dict]:
    result = []
    for widget_data in widgets:
        existing = None
        for w in store["dashboard_widgets"].values():
            if w["widget_type"] == widget_data.widget_type:
                existing = w
                break
        
        if existing:
            update_fields = widget_data.model_dump(exclude_unset=True)
            for field, value in update_fields.items():
                existing[field] = value
            result.append(existing)
        else:
            widget_id = str(uuid.uuid4())
            new_widget = {
                "id": widget_id,
                "widget_type": widget_data.widget_type,
                "title": widget_data.widget_type.replace("_", " ").title(),
                "position": widget_data.position or 0,
                "size": widget_data.size or "medium",
                "is_visible": widget_data.is_visible if widget_data.is_visible is not None else True,
                "config": widget_data.config,
            }
            store["dashboard_widgets"][widget_id] = new_widget
            result.append(new_widget)
    
    return result


# Notification functions
def list_notifications(store: dict[str, Any], type: str = None, status: str = None,
                       start_date: date = None, end_date: date = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if type:
        items = [n for n in items if n["type"] == type]
    if status:
        items = [n for n in items if n["status"] == status]
    if start_date:
        items = [n for n in items if n["created_at"].date() >= start_date]
    if end_date:
        items = [n for n in items if n["created_at"].date() <= end_date]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def send_notification(store: dict[str, Any], data: NotificationCreate) -> dict:
    template = store["notification_templates"].get(data.template_id)
    if not template:
        return {"error": "Template not found", "status_code": 404}
    
    recipient_name = "Unknown"
    recipient_contact = ""
    
    contact = store["emergency_contacts"].get(data.recipient_id)
    if contact:
        recipient_name = contact["name"]
        recipient_contact = contact.get("email") or contact.get("phone_primary", "")
    else:
        user = store["users"].get(data.recipient_id)
        if user:
            recipient_name = _get_full_name(user["first_name"], None, user["last_name"])
            recipient_contact = user.get("email", "")
    
    student_name = None
    if data.student_id:
        student = store["students"].get(data.student_id)
        if student:
            student_name = _get_full_name(student["first_name"], student.get("middle_name"), student["last_name"])
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "type": data.type,
        "recipient_id": data.recipient_id,
        "recipient_name": recipient_name,
        "recipient_contact": recipient_contact,
        "student_id": data.student_id,
        "student_name": student_name,
        "channel": data.channel,
        "status": "pending",
        "subject": template["subject"],
        "message": data.custom_message or template["body"],
        "sent_at": None,
        "delivered_at": None,
        "failure_reason": None,
        "retry_count": 0,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store["notifications"].get(notification_id)


def resend_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    
    notification["status"] = "pending"
    notification["retry_count"] += 1
    notification["failure_reason"] = None
    return notification


# Notification Template functions
def _extract_variables(body: str) -> List[str]:
    return re.findall(r'\{\{(\w+)\}\}', body)


def list_notification_templates(store: dict[str, Any], type: str = None, 
                                 channel: str = None, language: str = None) -> List[dict]:
    items = list(store["notification_templates"].values())
    
    if type:
        items = [t for t in items if t["type"] == type]
    if channel:
        items = [t for t in items if t["channel"] == channel]
    if language:
        items = [t for t in items if t["language"] == language]
    
    return items


def create_notification_template(store: dict[str, Any], data: NotificationTemplateCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "variables": _extract_variables(data.body),
        "created_at": now,
        "updated_at": now,
    }
    store["notification_templates"][record_id] = record
    return record


def get_notification_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store["notification_templates"].get(template_id)


def update_notification_template(store: dict[str, Any], template_id: str, data: NotificationTemplateUpdate) -> Optional[dict]:
    template = store["notification_templates"].get(template_id)
    if not template:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        template[field] = value
    
    if "body" in update_data:
        template["variables"] = _extract_variables(template["body"])
    
    template["updated_at"] = datetime.utcnow()
    return template


def delete_notification_template(store: dict[str, Any], template_id: str) -> bool:
    if template_id not in store["notification_templates"]:
        return False
    del store["notification_templates"][template_id]
    return True


# Report functions
def list_reports(store: dict[str, Any], type: str = None, status: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reports"].values())
    
    if type:
        items = [r for r in items if r["type"] == type]
    if status:
        items = [r for r in items if r["status"] == status]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def generate_report(store: dict[str, Any], data: ReportCreate) -> dict:
    user = list(store["users"].values())[0] if store["users"] else {"id": DEFAULT_USER_ID, "first_name": "System", "last_name": "User"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "type": data.type,
        "name": f"{data.type.replace('_', ' ').title()} Report",
        "format": data.format,
        "status": "completed",
        "parameters": data.parameters.model_dump() if data.parameters else {},
        "file_url": f"/api/v1/reports/{record_id}/download",
        "file_size": 1024,
        "generated_by": user["id"],
        "generated_by_name": _get_full_name(user.get("first_name", "System"), None, user.get("last_name", "User")),
        "error_message": None,
        "created_at": now,
        "completed_at": now,
    }
    store["reports"][record_id] = record
    return record


def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    return store["reports"].get(report_id)


def delete_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store["reports"]:
        return False
    del store["reports"][report_id]
    return True


def download_report(store: dict[str, Any], report_id: str) -> Optional[tuple]:
    report = store["reports"].get(report_id)
    if not report or report["status"] != "completed":
        return None
    
    content = f"Report: {report['name']}\nGenerated: {report['created_at']}\n".encode('utf-8')
    ext = report["format"]
    if ext == "pdf":
        media_type = "application/pdf"
    elif ext == "excel":
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        ext = "xlsx"
    else:
        media_type = "text/csv"
    
    return content, f"report_{report_id}.{ext}", media_type


# Scheduled Report functions
def list_scheduled_reports(store: dict[str, Any]) -> List[dict]:
    return list(store["scheduled_reports"].values())


def create_scheduled_report(store: dict[str, Any], data: ScheduledReportCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    next_run = now + timedelta(days=1)
    if data.schedule == "weekly":
        next_run = now + timedelta(days=7)
    elif data.schedule == "monthly":
        next_run = now + timedelta(days=30)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "schedule_time": data.schedule_time or "08:00",
        "parameters": data.parameters or {},
        "last_run_at": None,
        "next_run_at": next_run,
        "created_at": now,
        "updated_at": now,
    }
    store["scheduled_reports"][record_id] = record
    return record


def get_scheduled_report(store: dict[str, Any], scheduled_report_id: str) -> Optional[dict]:
    return store["scheduled_reports"].get(scheduled_report_id)


def update_scheduled_report(store: dict[str, Any], scheduled_report_id: str, data: ScheduledReportUpdate) -> Optional[dict]:
    report = store["scheduled_reports"].get(scheduled_report_id)
    if not report:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        report[field] = value
    report["updated_at"] = datetime.utcnow()
    return report


def delete_scheduled_report(store: dict[str, Any], scheduled_report_id: str) -> bool:
    if scheduled_report_id not in store["scheduled_reports"]:
        return False
    del store["scheduled_reports"][scheduled_report_id]
    return True


# Workflow functions
def list_workflows(store: dict[str, Any], type: str = None, is_active: bool = None) -> List[dict]:
    items = list(store["workflows"].values())
    
    if type:
        items = [w for w in items if w["type"] == type]
    if is_active is not None:
        items = [w for w in items if w["is_active"] == is_active]
    
    return items


def create_workflow(store: dict[str, Any], data: WorkflowCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "type": data.type,
        "trigger_conditions": data.trigger_conditions.model_dump(),
        "actions": [a.model_dump() for a in data.actions],
        "is_active": data.is_active if data.is_active is not None else True,
        "execution_count": 0,
        "last_executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["workflows"][record_id] = record
    return record


def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store["workflows"].get(workflow_id)


def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowUpdate) -> Optional[dict]:
    workflow = store["workflows"].get(workflow_id)
    if not workflow:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        workflow[field] = value
    workflow["updated_at"] = datetime.utcnow()
    return workflow


def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    if workflow_id not in store["workflows"]:
        return False
    del store["workflows"][workflow_id]
    return True


def toggle_workflow(store: dict[str, Any], workflow_id: str, is_active: bool) -> Optional[dict]:
    workflow = store["workflows"].get(workflow_id)
    if not workflow:
        return None
    workflow["is_active"] = is_active
    workflow["updated_at"] = datetime.utcnow()
    return workflow


# Task functions
def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    student_name = None
    if task.get("student_id"):
        student = store["students"].get(task["student_id"])
        if student:
            student_name = _get_full_name(student["first_name"], student.get("middle_name"), student["last_name"])
    
    assigned_to_name = None
    if task.get("assigned_to"):
        user = store["users"].get(task["assigned_to"])
        if user:
            assigned_to_name = _get_full_name(user["first_name"], None, user["last_name"])
    
    created_by_user = store["users"].get(task["created_by"], {})
    created_by_name = _get_full_name(created_by_user.get("first_name", "System"), None, created_by_user.get("last_name", "User"))
    
    is_overdue = False
    if task.get("due_date") and task["status"] in ["pending", "in_progress"]:
        is_overdue = task["due_date"] < date.today()
    
    return {
        **task,
        "student_name": student_name,
        "assigned_to_name": assigned_to_name,
        "created_by_name": created_by_name,
        "is_overdue": is_overdue,
    }


def list_tasks(store: dict[str, Any], status: str = None, priority: str = None,
               assigned_to: str = None, student_id: str = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["tasks"].values())
    
    if status:
        items = [t for t in items if t["status"] == status]
    if priority:
        items = [t for t in items if t["priority"] == priority]
    if assigned_to:
        items = [t for t in items if t.get("assigned_to") == assigned_to]
    if student_id:
        items = [t for t in items if t.get("student_id") == student_id]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_task(store, t) for t in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    if data.student_id and data.student_id not in store["students"]:
        return {"error": "Student not found", "status_code": 404}
    if data.assigned_to and data.assigned_to not in store["users"]:
        return {"error": "Assigned user not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "created_by": DEFAULT_USER_ID,
        "resolution_notes": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    old_status = task["status"]
    for field, value in update_data.items():
        task[field] = value
    
    if update_data.get("status") == "completed" and old_status != "completed":
        task["completed_at"] = datetime.utcnow()
    
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


# Grade functions
def _enrich_grade(store: dict[str, Any], grade: dict) -> dict:
    student_count = sum(1 for s in store["students"].values() if s["grade_id"] == grade["id"])
    section_count = sum(1 for s in store["sections"].values() if s["grade_id"] == grade["id"])
    return {
        **grade,
        "student_count": student_count,
        "section_count": section_count,
    }


def list_grades(store: dict[str, Any]) -> List[dict]:
    grades = list(store["grades"].values())
    grades.sort(key=lambda x: x.get("display_order", 0))
    return [_enrich_grade(store, g) for g in grades]


def create_grade(store: dict[str, Any], data: GradeCreate) -> dict:
    for g in store["grades"].values():
        if g["name"] == data.name:
            return {"error": "Grade name already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["grades"][record_id] = record
    return _enrich_grade(store, record)


def update_grade(store: dict[str, Any], grade_id: str, data: GradeUpdate) -> Optional[dict]:
    grade = store["grades"].get(grade_id)
    if not grade:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        grade[field] = value
    
    return _enrich_grade(store, grade)


def delete_grade(store: dict[str, Any], grade_id: str) -> Optional[Any]:
    if grade_id not in store["grades"]:
        return None
    
    students_in_grade = sum(1 for s in store["students"].values() if s["grade_id"] == grade_id)
    if students_in_grade > 0:
        return {"error": "Cannot delete grade with students", "status_code": 400}
    
    del store["grades"][grade_id]
    return True


# Section functions
def _enrich_section(store: dict[str, Any], section: dict) -> dict:
    grade = store["grades"].get(section["grade_id"], {})
    teacher_name = None
    if section.get("teacher_id"):
        teacher = store["users"].get(section["teacher_id"])
        if teacher:
            teacher_name = _get_full_name(teacher["first_name"], None, teacher["last_name"])
    
    student_count = sum(1 for s in store["students"].values() if s["section_id"] == section["id"])
    
    return {
        **section,
        "grade_name": grade.get("name", ""),
        "teacher_name": teacher_name,
        "student_count": student_count,
    }


def list_sections(store: dict[str, Any], grade_id: str = None) -> List[dict]:
    sections = list(store["sections"].values())
    
    if grade_id:
        sections = [s for s in sections if s["grade_id"] == grade_id]
    
    return [_enrich_section(store, s) for s in sections]


def create_section(store: dict[str, Any], data: SectionCreate) -> dict:
    if data.grade_id not in store["grades"]:
        return {"error": "Grade not found", "status_code": 404}
    
    if data.teacher_id and data.teacher_id not in store["users"]:
        return {"error": "Teacher not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["sections"][record_id] = record
    return _enrich_section(store, record)


def update_section(store: dict[str, Any], section_id: str, data: SectionUpdate) -> Optional[dict]:
    section = store["sections"].get(section_id)
    if not section:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        section[field] = value
    
    return _enrich_section(store, section)


def delete_section(store: dict[str, Any], section_id: str) -> Optional[Any]:
    if section_id not in store["sections"]:
        return None
    
    students_in_section = sum(1 for s in store["students"].values() if s["section_id"] == section_id)
    if students_in_section > 0:
        return {"error": "Cannot delete section with students", "status_code": 400}
    
    del store["sections"][section_id]
    return True


# User functions
def _enrich_user(user: dict) -> dict:
    return {
        **user,
        "full_name": _get_full_name(user["first_name"], None, user["last_name"]),
    }


def list_users(store: dict[str, Any], role: str = None, is_active: bool = None,
               search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if role:
        items = [u for u in items if u["role"] == role]
    if is_active is not None:
        items = [u for u in items if u["is_active"] == is_active]
    if search:
        search_lower = search.lower()
        items = [u for u in items if 
                 search_lower in u["first_name"].lower() or 
                 search_lower in u["last_name"].lower() or
                 search_lower in u["email"].lower()]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_user(u) for u in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    for u in store["users"].values():
        if u["email"] == data.email:
            return {"error": "Email already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return _enrich_user(record)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return _enrich_user(user)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    
    return _enrich_user(user)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    store["users"][user_id]["is_active"] = False
    return True


# Audit Log functions
def list_audit_logs(store: dict[str, Any], entity_type: str = None, action: str = None,
                    user_id: str = None, start_date: datetime = None, end_date: datetime = None,
                    page: int = 1, page_size: int = 50) -> dict:
    items = list(store["audit_logs"].values())
    
    if entity_type:
        items = [l for l in items if l["entity_type"] == entity_type]
    if action:
        items = [l for l in items if l["action"] == action]
    if user_id:
        items = [l for l in items if l["user_id"] == user_id]
    if start_date:
        items = [l for l in items if l["created_at"] >= start_date]
    if end_date:
        items = [l for l in items if l["created_at"] <= end_date]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# Settings functions
def get_settings(store: dict[str, Any]) -> dict:
    settings_list = list(store["settings"].values())
    if settings_list:
        return settings_list[0]
    
    settings_id = str(uuid.uuid4())
    default_settings = {
        "id": settings_id,
        "school_name": "Sample School",
        "school_address": "123 Education Lane",
        "school_phone": "+1-555-0100",
        "school_email": "admin@sampleschool.edu",
        "timezone": "UTC",
        "date_format": "YYYY-MM-DD",
        "time_format": "HH:mm",
        "academic_year_id": None,
        "chronic_absence_threshold": 15.0,
        "escalation_threshold": 20.0,
        "notification_sla_minutes": 30,
        "session_timeout_minutes": 30,
        "mfa_enabled": False,
        "default_language": "en",
        "supported_languages": ["en", "es"],
    }
    store["settings"][settings_id] = default_settings
    return default_settings


def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    settings = get_settings(store)
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        settings[field] = value
    
    return settings


# Academic Year functions
def _enrich_academic_year(academic_year: dict) -> dict:
    total_days = (academic_year["end_date"] - academic_year["start_date"]).days
    return {
        **academic_year,
        "total_school_days": max(total_days, 0),
    }


def list_academic_years(store: dict[str, Any]) -> List[dict]:
    years = list(store["academic_years"].values())
    years.sort(key=lambda x: x["start_date"], reverse=True)
    return [_enrich_academic_year(y) for y in years]


def create_academic_year(store: dict[str, Any], data: AcademicYearCreate) -> dict:
    if data.is_current:
        for y in store["academic_years"].values():
            y["is_current"] = False
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["academic_years"][record_id] = record
    return _enrich_academic_year(record)


def update_academic_year(store: dict[str, Any], academic_year_id: str, data: AcademicYearUpdate) -> Optional[dict]:
    year = store["academic_years"].get(academic_year_id)
    if not year:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("is_current"):
        for y in store["academic_years"].values():
            if y["id"] != academic_year_id:
                y["is_current"] = False
    
    for field, value in update_data.items():
        year[field] = value
    
    return _enrich_academic_year(year)


def delete_academic_year(store: dict[str, Any], academic_year_id: str) -> Optional[Any]:
    if academic_year_id not in store["academic_years"]:
        return None
    
    settings = get_settings(store)
    if settings.get("academic_year_id") == academic_year_id:
        return {"error": "Cannot delete academic year in use by settings", "status_code": 400}
    
    del store["academic_years"][academic_year_id]
    return True


# Seed data function
def seed_data() -> None:
    store = get_store()
    
    if store["users"]:
        return
    
    # Create users
    admin_id = str(uuid.uuid4())
    teacher_id = str(uuid.uuid4())
    office_staff_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store["users"][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "email": "system@school.edu",
        "first_name": "System",
        "last_name": "Admin",
        "role": "admin",
        "phone": None,
        "is_active": True,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "principal@sampleschool.edu",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "role": "administrator",
        "phone": "+1-555-0101",
        "is_active": True,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["users"][teacher_id] = {
        "id": teacher_id,
        "email": "msmith@sampleschool.edu",
        "first_name": "Michael",
        "last_name": "Smith",
        "role": "teacher",
        "phone": "+1-555-0102",
        "is_active": True,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["users"][office_staff_id] = {
        "id": office_staff_id,
        "email": "jdoe@sampleschool.edu",
        "first_name": "Jennifer",
        "last_name": "Doe",
        "role": "office_staff",
        "phone": "+1-555-0103",
        "is_active": True,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create grades
    grade_ids = []
    for i, grade_name in enumerate(["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5"]):
        grade_id = str(uuid.uuid4())
        grade_ids.append(grade_id)
        store["grades"][grade_id] = {
            "id": grade_id,
            "name": grade_name,
            "description": f"{grade_name} - Elementary Level",
            "display_order": i,
            "created_at": now,
        }
    
    # Create sections
    section_ids = []
    for grade_id in grade_ids[:3]:
        for section_name in ["Section A", "Section B"]:
            section_id = str(uuid.uuid4())
            section_ids.append((grade_id, section_id))
            store["sections"][section_id] = {
                "id": section_id,
                "name": section_name,
                "grade_id": grade_id,
                "teacher_id": teacher_id if section_name == "Section A" else None,
                "capacity": 30,
                "created_at": now,
            }
    
    # Create students
    student_data = [
        ("STU-001", "Emma", "Rose", "Watson", date(2016, 4, 15), "female"),
        ("STU-002", "Oliver", None, "Brown", date(2016, 7, 22), "male"),
        ("STU-003", "Sophia", "Marie", "Davis", date(2015, 11, 8), "female"),
        ("STU-004", "Liam", None, "Wilson", date(2016, 2, 3), "male"),
        ("STU-005", "Ava", "Grace", "Miller", date(2015, 9, 17), "female"),
    ]
    
    student_ids = []
    for i, (sid, first, middle, last, dob, gender) in enumerate(student_data):
        student_id = str(uuid.uuid4())
        student_ids.append(student_id)
        grade_id, section_id = section_ids[i % len(section_ids)]
        
        store["students"][student_id] = {
            "id": student_id,
            "student_id_number": sid,
            "first_name": first,
            "middle_name": middle,
            "last_name": last,
            "date_of_birth": dob,
            "gender": gender,
            "grade_id": grade_id,
            "section_id": section_id,
            "enrollment_date": date(2023, 9, 1),
            "status": "active",
            "address_line1": f"{100 + i} Main Street",
            "address_line2": None,
            "city": "Springfield",
            "state": "IL",
            "postal_code": "62701",
            "country": "USA",
            "email": f"parent{i+1}@email.com",
            "phone": f"+1-555-010{i+1}",
            "photo_url": None,
            "created_at": now,
            "updated_at": now,
        }
        
        # Create medical info
        med_id = str(uuid.uuid4())
        store["medical_infos"][med_id] = {
            "id": med_id,
            "student_id": student_id,
            "blood_type": ["A+", "B+", "O+", "AB+", None][i % 5],
            "allergies": "Peanuts" if i == 0 else None,
            "medications": None,
            "medical_conditions": None,
            "dietary_restrictions": None,
            "emergency_medical_consent": True,
            "insurance_provider": "HealthCare Plus",
            "insurance_policy_number": f"HCP-{10000 + i}",
            "physician_name": "Dr. Robert Chen",
            "physician_phone": "+1-555-0200",
            "updated_at": now,
        }
        
        # Create emergency contacts
        contact_id = str(uuid.uuid4())
        store["emergency_contacts"][contact_id] = {
            "id": contact_id,
            "student_id": student_id,
            "name": f"Parent of {first}",
            "relationship": "parent",
            "phone_primary": f"+1-555-020{i+1}",
            "phone_secondary": None,
            "email": f"parent{i+1}@email.com",
            "is_primary": True,
            "can_pickup": True,
            "priority": 1,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create attendance records for past week
    today = date.today()
    for day_offset in range(7):
        att_date = today - timedelta(days=day_offset)
        if att_date.weekday() >= 5:
            continue
        
        for i, student_id in enumerate(student_ids):
            att_id = str(uuid.uuid4())
            statuses = ["present", "present", "present", "late", "absent"]
            store["attendance_records"][att_id] = {
                "id": att_id,
                "student_id": student_id,
                "date": att_date,
                "status": statuses[(i + day_offset) % 5],
                "arrival_time": "08:00" if statuses[(i + day_offset) % 5] == "present" else "08:15" if statuses[(i + day_offset) % 5] == "late" else None,
                "departure_time": "15:00",
                "notes": None,
                "marked_by": DEFAULT_USER_ID,
                "is_corrected": False,
                "correction_reason": None,
                "created_at": now,
                "updated_at": now,
            }
    
    # Create notification templates
    template_id = str(uuid.uuid4())
    store["notification_templates"][template_id] = {
        "id": template_id,
        "name": "Daily Absence Notification",
        "type": "absence",
        "channel": "email",
        "language": "en",
        "subject": "Absence Notification for {{student_name}}",
        "body": "Dear {{parent_name}},\n\nThis is to notify you that your child, {{student_name}}, was marked absent on {{date}}.\n\nPlease contact the school office if you have any questions.\n\nBest regards,\nSchool Administration",
        "is_default": True,
        "variables": ["student_name", "parent_name", "date"],
        "created_at": now,
        "updated_at": now,
    }
    
    # Create academic year
    academic_year_id = str(uuid.uuid4())
    store["academic_years"][academic_year_id] = {
        "id": academic_year_id,
        "name": "2024-2025",
        "start_date": date(2024, 9, 1),
        "end_date": date(2025, 6, 30),
        "is_current": True,
        "created_at": now,
    }
    
    # Create settings
    settings_id = str(uuid.uuid4())
    store["settings"][settings_id] = {
        "id": settings_id,
        "school_name": "Sample Elementary School",
        "school_address": "123 Education Lane, Springfield, IL 62701",
        "school_phone": "+1-555-0100",
        "school_email": "admin@sampleschool.edu",
        "timezone": "America/Chicago",
        "date_format": "YYYY-MM-DD",
        "time_format": "HH:mm",
        "academic_year_id": academic_year_id,
        "chronic_absence_threshold": 15.0,
        "escalation_threshold": 20.0,
        "notification_sla_minutes": 30,
        "session_timeout_minutes": 30,
        "mfa_enabled": False,
        "default_language": "en",
        "supported_languages": ["en", "es"],
    }
    
    # Create sample workflow
    workflow_id = str(uuid.uuid4())
    store["workflows"][workflow_id] = {
        "id": workflow_id,
        "name": "Absence Notification Workflow",
        "description": "Automatically notify parents when a student is marked absent",
        "type": "absence_notification",
        "trigger_conditions": {"event": "absence_marked"},
        "actions": [{"action_type": "send_notification", "template_id": template_id, "recipient_type": "parent", "delay_minutes": 0}],
        "is_active": True,
        "execution_count": 0,
        "last_executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create sample task
    task_id = str(uuid.uuid4())
    store["tasks"][task_id] = {
        "id": task_id,
        "title": "Review attendance records for chronic absentees",
        "description": "Weekly review of students with attendance issues",
        "type": "admin_review",
        "priority": "medium",
        "status": "pending",
        "student_id": None,
        "assigned_to": admin_id,
        "created_by": DEFAULT_USER_ID,
        "due_date": today + timedelta(days=7),
        "resolution_notes": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create dashboard widgets
    widget_types = ["attendance_overview", "chronic_absentees", "attendance_trends", "pending_tasks"]
    for i, wtype in enumerate(widget_types):
        widget_id = str(uuid.uuid4())
        store["dashboard_widgets"][widget_id] = {
            "id": widget_id,
            "widget_type": wtype,
            "title": wtype.replace("_", " ").title(),
            "position": i,
            "size": "medium",
            "is_visible": True,
            "config": {},
        }