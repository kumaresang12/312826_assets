from fastapi import APIRouter, HTTPException, Query, Response
from typing import Optional, List
from ..services.core import (
    DEFAULT_TENANT_ID, DEFAULT_USER_ID, get_worklist, get_worklist_filters,
    export_worklist, get_task, update_task_status, get_user_profile,
    update_user_profile, get_recent_chats, get_projects
)
from ..schemas import (
    WorklistResponse, WorklistFiltersResponse, TaskDetailResponse,
    TaskStatusUpdateRequest, TaskResponse, UserProfileResponse,
    UserProfileUpdateRequest, RecentChatsResponse, ChatSummaryResponse,
    ProjectListResponse, WorklistTaskResponse, PaginationMeta
)

router = APIRouter()

@router.get("/health")
def health_check():
    return {"status": "healthy"}

@router.get("/worklist", response_model=WorklistResponse)
def api_get_worklist(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[List[str]] = Query(None),
    project_id: Optional[List[str]] = Query(None),
    status: Optional[List[str]] = Query(None),
    task_type: Optional[List[str]] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc")
):
    result = get_worklist(
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id,
        project_ids=project_id,
        statuses=status,
        task_types=task_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return WorklistResponse(
        tasks=[WorklistTaskResponse(**t) for t in result["tasks"]],
        pagination=PaginationMeta(**result["pagination"])
    )

@router.get("/worklist/filters", response_model=WorklistFiltersResponse)
def api_get_worklist_filters():
    result = get_worklist_filters(user_id=DEFAULT_USER_ID)
    return result

@router.get("/worklist/export")
def api_export_worklist(
    search: Optional[str] = Query(None),
    client_id: Optional[List[str]] = Query(None),
    status: Optional[List[str]] = Query(None),
    format: str = Query("csv")
):
    result = export_worklist(
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id,
        statuses=status,
        fmt=format
    )
    if format == "json":
        return result
    return Response(content=result, media_type="text/csv", headers={"Content-Disposition": "attachment; filename=worklist.csv"})

@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def api_get_task(task_id: str):
    result = get_task(task_id=task_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result

@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def api_update_task_status(task_id: str, body: TaskStatusUpdateRequest):
    result = update_task_status(task_id=task_id, user_id=DEFAULT_USER_ID, new_status=body.status.value)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result

@router.get("/user/profile", response_model=UserProfileResponse)
def api_get_user_profile():
    result = get_user_profile(user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

@router.put("/user/profile", response_model=UserProfileResponse)
def api_update_user_profile(body: UserProfileUpdateRequest):
    result = update_user_profile(
        user_id=DEFAULT_USER_ID,
        name=body.name,
        avatar_url=body.avatar_url
    )
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

@router.get("/chats/recent", response_model=RecentChatsResponse)
def api_get_recent_chats(limit: int = Query(5, ge=1, le=10)):
    result = get_recent_chats(user_id=DEFAULT_USER_ID, limit=limit)
    return {"chats": result}

@router.get("/projects", response_model=ProjectListResponse)
def api_get_projects(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    search: Optional[str] = Query(None),
    client_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc")
):
    result = get_projects(
        tenant_id=DEFAULT_TENANT_ID,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_id=client_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return result
