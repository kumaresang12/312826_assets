from enum import Enum
from typing import Optional, List
from pydantic import BaseModel


class TaskStatus(str, Enum):
    Review = "Review"
    Approval = "Approval"
    InputRequired = "Input Required"
    Completed = "Completed"


class Task(BaseModel):
    id: str
    name: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    status: TaskStatus
    due_date: Optional[str] = None


class TaskCreate(BaseModel):
    name: str
    client_id: str
    project_id: str
    step_id: str
    status: TaskStatus = TaskStatus.Review


class TaskUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[str] = None


class Client(BaseModel):
    id: str
    name: str


class ClientWithCounts(BaseModel):
    id: str
    name: str
    project_count: int
    task_count: int


class Project(BaseModel):
    id: str
    name: str
    client_id: str


class ProjectWithCounts(BaseModel):
    id: str
    name: str
    client_id: str
    step_count: int
    task_count: int


class Step(BaseModel):
    id: str
    name: str
    project_id: str


class TasksResponse(BaseModel):
    tasks: List[Task]
    total: int
    page: int
    per_page: int
