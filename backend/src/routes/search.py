from typing import List, Optional
from fastapi import APIRouter, Depends, Query

from src.schemas.common import SearchResult
from src.store import store
from src.auth import get_current_user

router = APIRouter()


@router.get("/", response_model=List[SearchResult])
async def global_search(
    q: str = Query(..., min_length=2),
    limit: int = Query(20, ge=1, le=50),
    current_user: dict = Depends(get_current_user)
):
    """Global search across all entities."""
    results = []
    query = q.lower()
    
    # Search students
    for student in store["students"].values():
        if student["status"] != "ACTIVE":
            continue
        
        name = f"{student['first_name']} {student['last_name']}".lower()
        if (query in name 
            or query in student["student_id"].lower()
            or query in student["admission_number"].lower()):
            
            class_obj = store["classes"].get(student["class_id"], {})
            section_obj = store["sections"].get(student["section_id"], {})
            
            results.append(SearchResult(
                type="student",
                id=student["id"],
                name=f"{student['first_name']} {student['last_name']}",
                details=f"{class_obj.get('name', '')} - {section_obj.get('name', '')} | {student['student_id']}"
            ))
    
    # Search teachers
    for teacher in store["teachers"].values():
        if teacher["status"] != "ACTIVE":
            continue
        
        name = f"{teacher['first_name']} {teacher['last_name']}".lower()
        if (query in name
            or query in teacher["teacher_id"].lower()
            or query in teacher["email"].lower()):
            
            results.append(SearchResult(
                type="teacher",
                id=teacher["id"],
                name=f"{teacher['first_name']} {teacher['last_name']}",
                details=f"{teacher.get('department', '')} | {teacher['email']}"
            ))
    
    # Search classes
    for class_obj in store["classes"].values():
        if class_obj["status"] != "ACTIVE":
            continue
        
        if query in class_obj["name"].lower():
            student_count = len([
                s for s in store["students"].values()
                if s["class_id"] == class_obj["id"] and s["status"] == "ACTIVE"
            ])
            
            results.append(SearchResult(
                type="class",
                id=class_obj["id"],
                name=class_obj["name"],
                details=f"{student_count} students | {class_obj['academic_year']}"
            ))
    
    # Search subjects
    for subject in store["subjects"].values():
        if query in subject["name"].lower() or query in subject["code"].lower():
            results.append(SearchResult(
                type="subject",
                id=subject["id"],
                name=subject["name"],
                details=f"Code: {subject['code']} | {subject['weekly_periods']} periods/week"
            ))
    
    # Limit results
    return results[:limit]


@router.get("/students")
async def search_students(
    q: str = Query(..., min_length=2),
    class_id: Optional[str] = None,
    section_id: Optional[str] = None,
    limit: int = Query(20, ge=1, le=50),
    current_user: dict = Depends(get_current_user)
):
    """Search students."""
    results = []
    query = q.lower()
    
    for student in store["students"].values():
        if student["status"] != "ACTIVE":
            continue
        
        if class_id and student["class_id"] != class_id:
            continue
        if section_id and student["section_id"] != section_id:
            continue
        
        name = f"{student['first_name']} {student['last_name']}".lower()
        if (query in name 
            or query in student["student_id"].lower()
            or query in student["admission_number"].lower()
            or query in student["roll_number"]):
            
            class_obj = store["classes"].get(student["class_id"], {})
            section_obj = store["sections"].get(student["section_id"], {})
            
            results.append({
                "id": student["id"],
                "student_id": student["student_id"],
                "name": f"{student['first_name']} {student['last_name']}",
                "roll_number": student["roll_number"],
                "class_name": class_obj.get("name"),
                "section_name": section_obj.get("name"),
            })
    
    return results[:limit]


@router.get("/teachers")
async def search_teachers(
    q: str = Query(..., min_length=2),
    department: Optional[str] = None,
    limit: int = Query(20, ge=1, le=50),
    current_user: dict = Depends(get_current_user)
):
    """Search teachers."""
    results = []
    query = q.lower()
    
    for teacher in store["teachers"].values():
        if teacher["status"] != "ACTIVE":
            continue
        
        if department and teacher.get("department") != department:
            continue
        
        name = f"{teacher['first_name']} {teacher['last_name']}".lower()
        if (query in name
            or query in teacher["teacher_id"].lower()
            or query in teacher["email"].lower()):
            
            results.append({
                "id": teacher["id"],
                "teacher_id": teacher["teacher_id"],
                "name": f"{teacher['first_name']} {teacher['last_name']}",
                "email": teacher["email"],
                "department": teacher.get("department"),
            })
    
    return results[:limit]
