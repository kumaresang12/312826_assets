from typing import Annotated

from fastapi import APIRouter, Query

from src.schemas import (
    ChatResponse,
    ChatsResponse,
    ClientsResponse,
    CreateChatRequest,
    GroupedTasksResponse,
    HealthResponse,
    TasksResponse,
    UserResponse,
    WorklistTaskResponse,
)
from src.services import core

router = APIRouter()


@router.get("/api/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get("/api/user", response_model=UserResponse)
async def get_user() -> UserResponse:
    return core.get_user()


@router.get("/api/tasks", response_model=TasksResponse)
async def get_tasks(
    page: int = Query(default=1),
    pageSize: int = Query(default=10),
    clients: Annotated[list[str] | None, Query()] = None,
    search: str | None = Query(default=None),
) -> TasksResponse:
    return core.list_tasks(page=page, page_size=pageSize, clients=clients, search=search)


@router.get("/api/tasks/grouped", response_model=GroupedTasksResponse)
async def get_grouped_tasks(
    page: int = Query(default=1),
    pageSize: int = Query(default=5),
    clients: Annotated[list[str] | None, Query()] = None,
    search: str | None = Query(default=None),
) -> GroupedTasksResponse:
    return core.list_grouped_tasks(page=page, page_size=pageSize, clients=clients, search=search)


@router.patch("/api/tasks/{task_id}/complete", response_model=WorklistTaskResponse)
async def complete_task(task_id: str) -> WorklistTaskResponse:
    return core.complete_task(task_id)


@router.get("/api/clients", response_model=ClientsResponse)
async def get_clients() -> ClientsResponse:
    return core.list_clients()


@router.get("/api/chats", response_model=ChatsResponse)
async def get_chats() -> ChatsResponse:
    return ChatsResponse(items=core.list_chats())


@router.post("/api/chats", response_model=ChatResponse, status_code=201)
async def create_chat(payload: CreateChatRequest) -> ChatResponse:
    return core.create_chat(payload.prompt)
