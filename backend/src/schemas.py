from pydantic import BaseModel
from typing import Optional
from enum import Enum


class TaskStatus(str, Enum):
    REVIEW = "Review"
    APPROVAL = "Approval"
    INPUT_REQUIRED = "Input Required"
    COMPLETED = "Completed"


class Client(BaseModel):
    id: str
    name: str


class Project(BaseModel):
    id: str
    name: str
    client_id: str


class Step(BaseModel):
    id: str
    name: str
    project_id: str


class Task(BaseModel):
    id: str
    name: str
    status: TaskStatus
    step_id: str
    completed: bool = False


class TaskDetail(BaseModel):
    id: str
    name: str
    status: TaskStatus
    completed: bool
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str


class TasksResponse(BaseModel):
    tasks: list[TaskDetail]
    total: int
    page: int
    per_page: int
    total_pages: int


class GroupedTaskItem(BaseModel):
    step_name: str
    task_name: str
    status: TaskStatus
    completed: bool
    task_id: str


class GroupedProject(BaseModel):
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: list[GroupedTaskItem]


class GroupedClient(BaseModel):
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: list[GroupedProject]


class GroupedTasksResponse(BaseModel):
    clients: list[GroupedClient]
    total_tasks: int
    total_clients: int


class FilterOptions(BaseModel):
    clients: list[Client]
    projects: list[Project]
    tasks: list[str]


class MarkCompletedRequest(BaseModel):
    task_id: str


class MarkCompletedResponse(BaseModel):
    success: bool
    task: Optional[TaskDetail]


class HealthResponse(BaseModel):
    status: str
    version: str
