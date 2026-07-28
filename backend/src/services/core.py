from __future__ import annotations

from collections import OrderedDict
from datetime import datetime, timezone
from math import ceil
from typing import Any
from uuid import uuid4

from fastapi import HTTPException

from src.schemas import (
    ChatResponse,
    ClientGroupResponse,
    ClientsResponse,
    GroupedSummaryResponse,
    GroupedTaskResponse,
    GroupedTasksResponse,
    PaginationResponse,
    ProjectGroupResponse,
    StoreChat,
    StoreTask,
    TasksResponse,
    UserResponse,
    WorklistTaskResponse,
)

CURRENT_USER_ID = "user-001"
SUPPORTED_PAGE_SIZES = {5, 10, 15, 20, 25, 50}

_store: dict[str, Any] = {"user": {}, "tasks": {}, "chats": {}}


def _seed() -> None:
    if _store["tasks"]:
        return

    _store["user"] = {
        "id": CURRENT_USER_ID,
        "name": "Matthew Hogger",
        "role": "Solution Architect",
    }

    tasks = [
        ("task-001", "Blue Wave", "Technology Reinvention", "Profile and Insights", "Review", "Review"),
        ("task-002", "Blue Wave", "Technology Reinvention", "Profile and Insights", "Approval", "Completed"),
        ("task-003", "Blue Wave", "Technology Reinvention", "Strategy Development", "Input Required", "Input Required"),
        ("task-004", "Blue Wave", "SAP S/4HANA Enhancement", "Feedback Phase / Analysis", "Approval", "Completed"),
        ("task-005", "Blue Wave", "SAP S/4HANA Enhancement", "Implementation Review", "Review", "Review"),
        ("task-006", "Apex Global", "SAP S/4HANA Optimization", "Post-Implementation / Review", "Input Required", "Input Required"),
        ("task-007", "Apex Global", "SAP S/4HANA Optimization", "Performance Testing", "Review", "Review"),
        ("task-008", "Apex Global", "SAP S/4HANA Future", "Strategic Phase / Future Planning", "Input Required", "Input Required"),
        ("task-009", "Meridian Corp", "SAP S/4HANA Maintenance", "Maintenance Phase / Updates", "Approval", "Approval"),
        ("task-010", "Meridian Corp", "SAP S/4HANA Maintenance", "Security Patching", "Input Required", "Input Required"),
        ("task-011", "Northstar Energy", "Cloud Migration", "Architecture Review", "Review", "Review"),
        ("task-012", "Northstar Energy", "Cloud Migration", "Executive Alignment", "Approval", "Approval"),
        ("task-013", "Northstar Energy", "Data Platform Modernization", "Data Quality Assessment", "Input Required", "Input Required"),
        ("task-014", "Orion Retail", "Customer 360", "Journey Mapping", "Review", "Review"),
        ("task-015", "Orion Retail", "Customer 360", "Release Readiness", "Approval", "Approval"),
    ]

    _store["tasks"] = {
        task_id: {
            "id": task_id,
            "client": client,
            "project": project,
            "step": step,
            "task": task,
            "status": status,
            "assignedToUserId": CURRENT_USER_ID,
            "createdOrder": index,
        }
        for index, (task_id, client, project, step, task, status) in enumerate(tasks, start=1)
    }

    _store["chats"] = {
        "chat-001": {
            "id": "chat-001",
            "title": "Technology Reinvention",
            "prompt": "Technology Reinvention",
            "createdAt": datetime(2026, 1, 1, 10, 0, tzinfo=timezone.utc),
        },
        "chat-002": {
            "id": "chat-002",
            "title": "Technology Reinvention Actions",
            "prompt": "Technology Reinvention Actions",
            "createdAt": datetime(2026, 1, 1, 10, 1, tzinfo=timezone.utc),
        },
    }


def _normalize_page(page: int) -> int:
    return max(page, 1)


def _normalize_page_size(page_size: int) -> int:
    if page_size not in SUPPORTED_PAGE_SIZES:
        raise HTTPException(status_code=422, detail="Unsupported pageSize")
    return page_size


def _task_response(task: dict[str, Any]) -> WorklistTaskResponse:
    parsed = StoreTask(**task)
    return WorklistTaskResponse(
        id=parsed.id,
        client=parsed.client,
        project=parsed.project,
        step=parsed.step,
        task=parsed.task,
        status=parsed.status,
        canMarkCompleted=parsed.status != "Completed",
    )


def _grouped_task_response(task: dict[str, Any]) -> GroupedTaskResponse:
    parsed = StoreTask(**task)
    return GroupedTaskResponse(
        id=parsed.id,
        step=parsed.step,
        task=parsed.task,
        status=parsed.status,
        canMarkCompleted=parsed.status != "Completed",
    )


def _filtered_tasks(clients: list[str] | None = None, search: str | None = None) -> list[dict[str, Any]]:
    selected_clients = {client for client in clients or [] if client}
    query = (search or "").strip().casefold()

    tasks = [task for task in _store["tasks"].values() if task["assignedToUserId"] == CURRENT_USER_ID]

    if selected_clients:
        tasks = [task for task in tasks if task["client"] in selected_clients]

    if query:
        fields = ("client", "project", "step", "task")
        tasks = [
            task
            for task in tasks
            if any(query in str(task[field]).casefold() for field in fields)
        ]

    return sorted(tasks, key=lambda item: item["createdOrder"])


def _pagination(total_items: int, page: int, page_size: int) -> PaginationResponse:
    total_pages = max(ceil(total_items / page_size), 1)
    if total_items == 0:
        start_item = 0
        end_item = 0
    else:
        start_item = ((page - 1) * page_size) + 1
        end_item = min(page * page_size, total_items)
        if start_item > total_items:
            start_item = 0
            end_item = 0

    return PaginationResponse(
        page=page,
        pageSize=page_size,
        totalItems=total_items,
        totalPages=total_pages,
        startItem=start_item,
        endItem=end_item,
    )


def get_user() -> UserResponse:
    return UserResponse(**_store["user"])


def list_tasks(
    page: int = 1,
    page_size: int = 10,
    clients: list[str] | None = None,
    search: str | None = None,
) -> TasksResponse:
    normalized_page = _normalize_page(page)
    normalized_page_size = _normalize_page_size(page_size)
    tasks = _filtered_tasks(clients=clients, search=search)
    start = (normalized_page - 1) * normalized_page_size
    end = start + normalized_page_size
    items = [_task_response(task) for task in tasks[start:end]]
    return TasksResponse(
        items=items,
        pagination=_pagination(len(tasks), normalized_page, normalized_page_size),
    )


def list_grouped_tasks(
    page: int = 1,
    page_size: int = 5,
    clients: list[str] | None = None,
    search: str | None = None,
) -> GroupedTasksResponse:
    normalized_page = _normalize_page(page)
    normalized_page_size = _normalize_page_size(page_size)
    tasks = _filtered_tasks(clients=clients, search=search)

    grouped: OrderedDict[str, OrderedDict[str, list[dict[str, Any]]]] = OrderedDict()
    for task in tasks:
        grouped.setdefault(task["client"], OrderedDict()).setdefault(task["project"], []).append(task)

    client_names = list(grouped.keys())
    start = (normalized_page - 1) * normalized_page_size
    end = start + normalized_page_size
    paged_clients = client_names[start:end]

    client_groups: list[ClientGroupResponse] = []
    for client in paged_clients:
        projects = grouped[client]
        project_groups = [
            ProjectGroupResponse(
                project=project,
                stepCount=len({task["step"] for task in project_tasks}),
                taskCount=len(project_tasks),
                tasks=[_grouped_task_response(task) for task in project_tasks],
            )
            for project, project_tasks in projects.items()
        ]
        client_groups.append(
            ClientGroupResponse(
                client=client,
                projectCount=len(projects),
                taskCount=sum(len(project_tasks) for project_tasks in projects.values()),
                projects=project_groups,
            )
        )

    return GroupedTasksResponse(
        clients=client_groups,
        summary=GroupedSummaryResponse(totalTasks=len(tasks), totalClients=len(client_names)),
        pagination=_pagination(len(client_names), normalized_page, normalized_page_size),
    )


def complete_task(task_id: str) -> WorklistTaskResponse:
    task = _store["tasks"].get(task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    task["status"] = "Completed"
    return _task_response(task)


def list_clients() -> ClientsResponse:
    clients = sorted({task["client"] for task in _store["tasks"].values()})
    return ClientsResponse(clients=clients)


def list_chats() -> list[ChatResponse]:
    chats = [StoreChat(**chat) for chat in _store["chats"].values()]
    chats.sort(key=lambda item: item.createdAt, reverse=True)
    return [ChatResponse(**chat.model_dump()) for chat in chats]


def create_chat(prompt: str) -> ChatResponse:
    cleaned_prompt = prompt.strip()
    if not cleaned_prompt:
        raise HTTPException(status_code=422, detail="Prompt is required")

    title = cleaned_prompt[:48]
    chat_id = f"chat-{uuid4()}"
    chat = {
        "id": chat_id,
        "title": title,
        "prompt": cleaned_prompt,
        "createdAt": datetime.now(timezone.utc),
    }
    _store["chats"][chat_id] = chat
    return ChatResponse(**chat)


_seed()
