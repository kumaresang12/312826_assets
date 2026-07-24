"""Search router with global search endpoint."""

from typing import Optional
from fastapi import APIRouter, Depends, Query

from src.search.schemas import (
    SearchResponse,
    SearchResult,
    SearchType,
)
from src.store import store
from src.dependencies import get_current_user

router = APIRouter(prefix="/api/search", tags=["Search"])


@router.get("", response_model=SearchResponse)
async def search(
    q: str = Query(..., min_length=1),
    type: Optional[SearchType] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Global search across students, teachers, and classes."""
    query_lower = q.lower()
    results = []

    # Search students
    if type is None or type == SearchType.ALL or type == SearchType.STUDENT:
        for student in store.students.values():
            if student.get("is_archived"):
                continue

            user = store.users.get(student["user_id"], {})
            full_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".lower()
            roll = student.get("roll_number", "").lower()

            if query_lower in full_name or query_lower in roll:
                cls = store.classes.get(student["class_id"], {})
                section = store.sections.get(student["section_id"], {})

                results.append(SearchResult(
                    type="student",
                    id=student["id"],
                    title=f"{user.get('first_name', '')} {user.get('last_name', '')}",
                    subtitle=f"{cls.get('name', '')} - {section.get('name', '')} | Roll: {student.get('roll_number', '')}",
                    url=f"/students/{student['id']}",
                ))

    # Search teachers
    if type is None or type == SearchType.ALL or type == SearchType.TEACHER:
        for teacher in store.teachers.values():
            if not teacher.get("is_active", True):
                continue

            user = store.users.get(teacher["user_id"], {})
            full_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".lower()
            emp_id = teacher.get("employee_id", "").lower()

            if query_lower in full_name or query_lower in emp_id:
                results.append(SearchResult(
                    type="teacher",
                    id=teacher["id"],
                    title=f"{user.get('first_name', '')} {user.get('last_name', '')}",
                    subtitle=f"Employee ID: {teacher.get('employee_id', '')}",
                    url=f"/teachers/{teacher['id']}",
                ))

    # Search classes
    if type is None or type == SearchType.ALL or type == SearchType.CLASS:
        for cls in store.classes.values():
            if not cls.get("is_active", True):
                continue

            if query_lower in cls.get("name", "").lower():
                results.append(SearchResult(
                    type="class",
                    id=cls["id"],
                    title=cls.get("name", ""),
                    subtitle=f"Grade Level: {cls.get('grade_level', '')}",
                    url=f"/classes/{cls['id']}",
                ))

    # Limit results
    results = results[:20]

    return SearchResponse(
        query=q,
        results=results,
        total=len(results),
    )
