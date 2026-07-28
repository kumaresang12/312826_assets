from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TaskStatus = Literal["Review", "Approval", "Completed", "Input Required"]


class UserResponse(BaseModel):
    id: str
    name: str
    role: str


class WorklistTaskResponse(BaseModel):
    id: str
    client: str
    project: str
    step: str
    task: str
    status: TaskStatus
    canMarkCompleted: bool


class PaginationResponse(BaseModel):
    page: int
    pageSize: int
    totalItems: int
    totalPages: int
    startItem: int
    endItem: int


class TasksResponse(BaseModel):
    items: list[WorklistTaskResponse]
    pagination: PaginationResponse


class GroupedTaskResponse(BaseModel):
    id: str
    step: str
    task: str
    status: TaskStatus
    canMarkCompleted: bool


class ProjectGroupResponse(BaseModel):
    project: str
    stepCount: int
    taskCount: int
    tasks: list[GroupedTaskResponse]


class ClientGroupResponse(BaseModel):
    client: str
    projectCount: int
    taskCount: int
    projects: list[ProjectGroupResponse]


class GroupedSummaryResponse(BaseModel):
    totalTasks: int
    totalClients: int


class GroupedTasksResponse(BaseModel):
    clients: list[ClientGroupResponse]
    summary: GroupedSummaryResponse
    pagination: PaginationResponse


class ClientsResponse(BaseModel):
    clients: list[str]


class ChatResponse(BaseModel):
    id: str
    title: str
    prompt: str
    createdAt: datetime


class ChatsResponse(BaseModel):
    items: list[ChatResponse]


class CreateChatRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)


class ErrorResponse(BaseModel):
    detail: str


class HealthResponse(BaseModel):
    status: str


class StoreTask(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    client: str
    project: str
    step: str
    task: str
    status: TaskStatus
    assignedToUserId: str
    createdOrder: int


class StoreChat(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    title: str
    prompt: str
    createdAt: datetime
