"""Pydantic schemas for the Worklist API."""
from enum import Enum
from typing import Optional
from pydantic import BaseModel


class TaskStatus(str, Enum):
    REVIEW = "Review"
    APPROVAL = "Approval"
    INPUT_REQUIRED = "Input Required"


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


class WorklistTask(BaseModel):
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: str
    status: TaskStatus
    completed: bool = False


class WorklistTaskUpdate(BaseModel):
    completed: Optional[bool] = None
    status: Optional[TaskStatus] = None


class ClientGroup(BaseModel):
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: list["ProjectGroup"]


class ProjectGroup(BaseModel):
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: list[WorklistTask]


# Allow forward references
ClientGroup.model_rebuild()
