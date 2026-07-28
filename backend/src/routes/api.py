from fastapi import APIRouter, HTTPException, Query, status

from src.schemas import (
    Client,
    ErrorResponse,
    FlatWorklistResponse,
    HealthResponse,
    Step,
    Task,
    TaskCreate,
    TaskStatusUpdate,
    User,
    WorklistFilterRequest,
    WorklistResponse,
)
from src.services.core import (
    create_task,
    filter_worklist,
    get_profile,
    get_task,
    get_worklist,
    list_clients,
    list_steps,
    search_worklist,
    update_task_status,
)

router = APIRouter()


@router.get("/api/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get("/api/v1/user/profile", response_model=User)
async def read_profile() -> User:
    return get_profile()


@router.get("/api/v1/clients", response_model=list[Client])
async def read_clients() -> list[Client]:
    return list_clients()


@router.get("/api/v1/steps", response_model=list[Step])
async def read_steps() -> list[Step]:
    return list_steps()


@router.get("/api/v1/worklist", response_model=WorklistResponse)
async def read_worklist(search: str | None = Query(default=None)) -> WorklistResponse:
    return get_worklist(search=search)


@router.get("/api/v1/worklist/search", response_model=FlatWorklistResponse)
async def read_worklist_search(
    q: str = Query(default=""),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
) -> FlatWorklistResponse:
    return search_worklist(q, page=page, page_size=page_size)


@router.post("/api/v1/worklist/filter", response_model=FlatWorklistResponse)
async def apply_worklist_filter(payload: WorklistFilterRequest) -> FlatWorklistResponse:
    return filter_worklist(payload)


@router.post("/api/v1/tasks", response_model=Task, status_code=status.HTTP_201_CREATED)
async def add_task(payload: TaskCreate) -> Task:
    task = create_task(payload)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Step or user not found")
    return task


@router.get("/api/v1/tasks/{task_id}", response_model=Task, responses={404: {"model": ErrorResponse}})
async def read_task(task_id: str) -> Task:
    task = get_task(task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


@router.patch("/api/v1/tasks/{task_id}/status", response_model=Task, responses={404: {"model": ErrorResponse}})
async def patch_task_status(task_id: str, payload: TaskStatusUpdate) -> Task:
    task = update_task_status(task_id, payload.status)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task
