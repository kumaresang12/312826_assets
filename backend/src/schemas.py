from enum import Enum
from typing import Optional
from pydantic import BaseModel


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


class Task(BaseModel):
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step: str
    status: TaskStatus


class TaskUpdate(BaseModel):
    status: Optional[TaskStatus] = None


class TasksResponse(BaseModel):
    tasks: list[Task]
    total: int
    page: int
    per_page: int
    total_pages: int


class ClientsResponse(BaseModel):
    clients: list[Client]


class ProjectsResponse(BaseModel):
    projects: list[Project]
