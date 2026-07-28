from datetime import datetime
from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class TaskStatus(str, Enum):
    REVIEW = "Review"
    MARK_AS_COMPLETED = "Mark as Completed"
    APPROVAL = "Approval"
    COMPLETED = "Completed"
    INPUT_REQUIRED = "Input Required"


class User(BaseModel):
    id: str
    name: str
    role: str
    email: EmailStr


class Client(BaseModel):
    id: str
    name: str
    project_count: int = 0
    task_count: int = 0


class Project(BaseModel):
    id: str
    client_id: str
    name: str
    step_count: int = 0
    task_count: int = 0


class Step(BaseModel):
    id: str
    project_id: str
    name: str


class Task(BaseModel):
    id: str
    step_id: str
    assigned_user_id: str
    name: str
    status: TaskStatus
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


class TaskCreate(BaseModel):
    step_id: str
    assigned_user_id: str
    name: str = Field(min_length=1)
    status: TaskStatus = TaskStatus.REVIEW


class WorklistTask(BaseModel):
    id: str
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    name: str
    status: TaskStatus
    created_at: datetime
    updated_at: datetime


class StepGroup(BaseModel):
    id: str
    name: str
    tasks: list[Task]


class ProjectGroup(BaseModel):
    id: str
    client_id: str
    name: str
    step_count: int
    task_count: int
    steps: list[StepGroup]


class ClientGroup(BaseModel):
    id: str
    name: str
    project_count: int
    task_count: int
    projects: list[ProjectGroup]


class WorklistResponse(BaseModel):
    clients: list[ClientGroup]
    total_tasks: int
    total_clients: int


class FlatWorklistResponse(BaseModel):
    tasks: list[WorklistTask]
    total: int
    page: int
    page_size: int


class WorklistFilterRequest(BaseModel):
    clients: list[str] = Field(default_factory=list)
    projects: list[str] = Field(default_factory=list)
    steps: list[str] = Field(default_factory=list)
    tasks: list[str] = Field(default_factory=list)
    statuses: list[TaskStatus] = Field(default_factory=list)
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=10, ge=1, le=100)


class HealthResponse(BaseModel):
    status: Literal["ok"]


class ErrorResponse(BaseModel):
    detail: str


class StoreModel(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)
