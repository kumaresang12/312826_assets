from __future__ import annotations

import csv
import io
import math
import uuid
from collections import Counter, defaultdict
from copy import deepcopy
from datetime import UTC, date, datetime, timedelta
from typing import Any

from fastapi import HTTPException, status

from src.schemas import (
    ActivityLogEntryResponse,
    AgentPerformanceItem,
    AttachmentInput,
    AttachmentResponse,
    BulkAction,
    BulkFailure,
    BulkRequestRequest,
    BulkRequestResponse,
    CategoryCreateRequest,
    CategoryResponse,
    CategoryUpdateRequest,
    CommentCreateRequest,
    CommentResponse,
    CommentVisibility,
    DashboardKpis,
    DashboardResponse,
    GeneralSettings,
    LoginRequest,
    LoginResponse,
    NotificationPreferences,
    PaginatedRequestsResponse,
    Priority,
    ReportExportResponse,
    ReportKpis,
    ReportsResponse,
    RequestStatus,
    RequestTrendItem,
    RequestsByCategoryItem,
    ResolutionTimeTrendItem,
    ServiceRequestCreateRequest,
    ServiceRequestCreateResponse,
    ServiceRequestDetailResponse,
    ServiceRequestSummaryResponse,
    ServiceRequestUpdateRequest,
    ServiceRequestUpdateResponse,
    SettingsResponse,
    SLAStatus,
    SLARuleResponse,
    SLARulesUpdateRequest,
    StatusBreakdownItem,
    SubCategoryResponse,
    UserCreateRequest,
    UserResponse,
    UserRole,
    UserUpdateRequest,
    UserUpdateResponse,
    VolumeByWeekItem,
)

_store: dict[str, Any] = {
    "users": {},
    "sessions": {},
    "requests": {},
    "categories": {},
    "sla_rules": {},
    "general_settings": {},
    "ticket_sequence_by_year": {},
    "seeded": False,
}


def _now() -> datetime:
    return datetime.now(UTC).replace(microsecond=0)


def _id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def _ticket_id() -> str:
    year = _now().year
    current = _store["ticket_sequence_by_year"].get(year, 0) + 1
    _store["ticket_sequence_by_year"][year] = current
    return f"SR-{year}-{current:04d}"


def _user_response(user: dict[str, Any]) -> UserResponse:
    return UserResponse(id=user["id"], name=user["name"], email=user["email"], role=user["role"], active=user["active"])


def _category_response(category: dict[str, Any]) -> CategoryResponse:
    return CategoryResponse(
        id=category["id"],
        name=category["name"],
        subCategories=[SubCategoryResponse(**sub) for sub in category["subCategories"]],
    )


def _sla_status(record: dict[str, Any]) -> SLAStatus:
    if record["status"] in {RequestStatus.RESOLVED, RequestStatus.CLOSED}:
        if record.get("resolvedAt") and record.get("createdAt"):
            hours = _store["sla_rules"].get(record["priority"], {"hours": 72})["hours"]
            elapsed = (record["resolvedAt"] - record["createdAt"]).total_seconds() / 3600
            return SLAStatus.BREACHED if elapsed > hours else SLAStatus.ON_TRACK
        return SLAStatus.ON_TRACK
    hours = _store["sla_rules"].get(record["priority"], {"hours": 72})["hours"]
    elapsed = (_now() - record["createdAt"]).total_seconds() / 3600
    if elapsed > hours:
        return SLAStatus.BREACHED
    if elapsed > hours * 0.75:
        return SLAStatus.AT_RISK
    return SLAStatus.ON_TRACK


def _summary(record: dict[str, Any]) -> ServiceRequestSummaryResponse:
    return ServiceRequestSummaryResponse(
        id=record["id"],
        ticketId=record["ticketId"],
        title=record["title"],
        status=record["status"],
        priority=record["priority"],
        categoryId=record["categoryId"],
        requesterId=record["requesterId"],
        assigneeId=record.get("assigneeId"),
        createdAt=record["createdAt"],
        dueDate=record.get("dueDate"),
        updatedAt=record["updatedAt"],
        slaStatus=_sla_status(record),
    )


def _detail(record: dict[str, Any], viewer: dict[str, Any]) -> ServiceRequestDetailResponse:
    comments = record["comments"]
    if viewer["role"] == UserRole.EMPLOYEE:
        comments = [c for c in comments if c["visibility"] == CommentVisibility.PUBLIC]
    return ServiceRequestDetailResponse(
        **_summary(record).model_dump(),
        description=record["description"],
        subCategoryId=record["subCategoryId"],
        resolvedAt=record.get("resolvedAt"),
        attachments=[AttachmentResponse(**attachment) for attachment in record["attachments"]],
        comments=[CommentResponse(**comment) for comment in comments],
        activityLog=[ActivityLogEntryResponse(**entry) for entry in record["activityLog"]],
    )


def _log(record: dict[str, Any], actor_id: str, action: str, previous: Any = None, new: Any = None) -> None:
    record["activityLog"].append(
        {
            "id": _id("act"),
            "requestId": record["id"],
            "actorId": actor_id,
            "action": action,
            "previousValue": None if previous is None else str(previous),
            "newValue": None if new is None else str(new),
            "createdAt": _now(),
        }
    )


def _require_request_access(record: dict[str, Any], user: dict[str, Any]) -> None:
    if user["role"] == UserRole.EMPLOYEE and record["requesterId"] != user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Employees can only access their own requests")


def _validate_category(category_id: str, sub_category_id: str | None = None) -> None:
    category = _store["categories"].get(category_id)
    if not category:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid category")
    if sub_category_id and sub_category_id not in {sub["id"] for sub in category["subCategories"]}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid sub-category")


def _validate_assignee(assignee_id: str | None) -> None:
    if assignee_id is None or assignee_id == "":
        return
    user = _store["users"].get(assignee_id)
    if not user or not user["active"] or user["role"] not in {UserRole.AGENT, UserRole.ADMIN}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assignee must be an active agent or admin")


def authenticate(token: str | None) -> dict[str, Any]:
    if not token or token not in _store["sessions"]:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing or invalid token")
    user = _store["users"].get(_store["sessions"][token]["userId"])
    if not user or not user["active"]:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Inactive or missing user")
    return user


def require_role(user: dict[str, Any], roles: set[UserRole]) -> None:
    if user["role"] not in roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")


def login(payload: LoginRequest) -> LoginResponse:
    for user in _store["users"].values():
        if user["email"].lower() == payload.email.lower():
            if not user["active"] or user["password"] != payload.password or user["role"] != payload.role:
                break
            token = str(uuid.uuid4())
            _store["sessions"][token] = {"token": token, "userId": user["id"], "createdAt": _now()}
            return LoginResponse(token=token, user=_user_response(user))
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")


def logout(token: str | None) -> None:
    if token:
        _store["sessions"].pop(token, None)


def list_users(current_user: dict[str, Any]) -> list[UserResponse]:
    require_role(current_user, {UserRole.AGENT, UserRole.ADMIN})
    return [_user_response(user) for user in sorted(_store["users"].values(), key=lambda item: item["name"])]


def create_user(payload: UserCreateRequest, current_user: dict[str, Any]) -> UserResponse:
    require_role(current_user, {UserRole.ADMIN})
    if any(user["email"].lower() == payload.email.lower() for user in _store["users"].values()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists")
    user = {
        "id": _id("usr"),
        "name": payload.name,
        "email": str(payload.email),
        "password": "password123",
        "role": payload.role,
        "active": True,
        "notificationPreferences": NotificationPreferences().model_dump(),
    }
    _store["users"][user["id"]] = user
    return _user_response(user)


def update_user(user_id: str, payload: UserUpdateRequest, current_user: dict[str, Any]) -> UserUpdateResponse:
    require_role(current_user, {UserRole.ADMIN})
    user = _store["users"].get(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    data = payload.model_dump(exclude_unset=True)
    user.update(data)
    return UserUpdateResponse(success=True, user=_user_response(user))


def list_requests(
    current_user: dict[str, Any],
    mine: bool = False,
    page: int = 1,
    page_size: int = 10,
    search: str | None = None,
    status_filter: RequestStatus | None = None,
    priority: Priority | None = None,
    category_id: str | None = None,
    sort: str = "updatedAt",
    direction: str = "desc",
) -> PaginatedRequestsResponse:
    if current_user["role"] == UserRole.EMPLOYEE and not mine:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Employees must use mine=true")
    records = list(_store["requests"].values())
    if mine:
        records = [record for record in records if record["requesterId"] == current_user["id"]]
    if search:
        term = search.lower()
        records = [record for record in records if term in record["title"].lower() or term in record["ticketId"].lower() or term in record["description"].lower()]
    if status_filter:
        records = [record for record in records if record["status"] == status_filter]
    if priority:
        records = [record for record in records if record["priority"] == priority]
    if category_id:
        records = [record for record in records if record["categoryId"] == category_id]
    reverse = direction.lower() != "asc"
    allowed = {"createdAt", "updatedAt", "dueDate", "priority", "status", "ticketId", "title"}
    key = sort if sort in allowed else "updatedAt"
    records.sort(key=lambda record: (record.get(key) is None, record.get(key) or ""), reverse=reverse)
    page = max(page, 1)
    page_size = min(max(page_size, 1), 100)
    total = len(records)
    total_pages = max(math.ceil(total / page_size), 1)
    start = (page - 1) * page_size
    return PaginatedRequestsResponse(
        items=[_summary(record) for record in records[start : start + page_size]],
        page=page,
        pageSize=page_size,
        totalItems=total,
        totalPages=total_pages,
    )


def create_request(payload: ServiceRequestCreateRequest, current_user: dict[str, Any]) -> ServiceRequestCreateResponse:
    _validate_category(payload.categoryId, payload.subCategoryId)
    _validate_assignee(payload.assigneeId)
    record_id = _id("req")
    now = _now()
    attachments = [
        {
            **attachment.model_dump(),
            "id": _id("att"),
            "uploadedBy": current_user["id"],
            "uploadedAt": now,
        }
        for attachment in payload.attachments
    ]
    record = {
        "id": record_id,
        "ticketId": _ticket_id(),
        "title": payload.title,
        "status": RequestStatus.OPEN,
        "priority": payload.priority,
        "categoryId": payload.categoryId,
        "subCategoryId": payload.subCategoryId,
        "requesterId": current_user["id"],
        "assigneeId": payload.assigneeId,
        "description": payload.description,
        "createdAt": now,
        "updatedAt": now,
        "dueDate": payload.dueDate,
        "resolvedAt": None,
        "attachments": attachments,
        "comments": [],
        "activityLog": [],
    }
    _log(record, current_user["id"], "Request created", None, record["ticketId"])
    _store["requests"][record_id] = record
    return ServiceRequestCreateResponse(id=record_id, ticketId=record["ticketId"], status=record["status"])


def get_request(request_id: str, current_user: dict[str, Any]) -> ServiceRequestDetailResponse:
    record = _store["requests"].get(request_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
    _require_request_access(record, current_user)
    return _detail(record, current_user)


def update_request(request_id: str, payload: ServiceRequestUpdateRequest, current_user: dict[str, Any]) -> ServiceRequestUpdateResponse:
    require_role(current_user, {UserRole.AGENT, UserRole.ADMIN})
    record = _store["requests"].get(request_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
    data = payload.model_dump(exclude_unset=True)
    if "assigneeId" in data:
        _validate_assignee(data["assigneeId"])
    for field, value in data.items():
        previous = record.get(field)
        if previous != value:
            record[field] = value
            _log(record, current_user["id"], f"Updated {field}", previous, value)
    if data.get("status") in {RequestStatus.RESOLVED, RequestStatus.CLOSED} and record.get("resolvedAt") is None:
        record["resolvedAt"] = _now()
    record["updatedAt"] = _now()
    return ServiceRequestUpdateResponse(success=True, request=_detail(record, current_user))


def add_comment(request_id: str, payload: CommentCreateRequest, current_user: dict[str, Any]) -> CommentResponse:
    record = _store["requests"].get(request_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
    _require_request_access(record, current_user)
    if payload.visibility == CommentVisibility.INTERNAL:
        require_role(current_user, {UserRole.AGENT, UserRole.ADMIN})
    comment = {
        "id": _id("com"),
        "requestId": request_id,
        "authorId": current_user["id"],
        "body": payload.body,
        "visibility": payload.visibility,
        "createdAt": _now(),
    }
    record["comments"].append(comment)
    record["updatedAt"] = _now()
    _log(record, current_user["id"], f"Added {payload.visibility} comment", None, comment["id"])
    return CommentResponse(**comment)


def bulk_update(payload: BulkRequestRequest, current_user: dict[str, Any]) -> BulkRequestResponse:
    require_role(current_user, {UserRole.AGENT, UserRole.ADMIN})
    failures: list[BulkFailure] = []
    updated = 0
    if payload.action == BulkAction.CHANGE_STATUS and payload.status is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Status is required")
    if payload.action == BulkAction.ASSIGN:
        _validate_assignee(payload.assigneeId)
        if payload.assigneeId is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assignee is required")
    for request_id in payload.requestIds:
        record = _store["requests"].get(request_id)
        if not record:
            failures.append(BulkFailure(requestId=request_id, reason="Not found"))
            continue
        if payload.action == BulkAction.CHANGE_STATUS:
            record["status"] = payload.status
            if payload.status in {RequestStatus.RESOLVED, RequestStatus.CLOSED} and record.get("resolvedAt") is None:
                record["resolvedAt"] = _now()
            _log(record, current_user["id"], "Bulk status update", None, payload.status)
        else:
            record["assigneeId"] = payload.assigneeId
            _log(record, current_user["id"], "Bulk assignment", None, payload.assigneeId)
        record["updatedAt"] = _now()
        updated += 1
    return BulkRequestResponse(success=not failures, updatedCount=updated, failed=failures)


def dashboard(current_user: dict[str, Any]) -> DashboardResponse:
    records = list(_store["requests"].values())
    if current_user["role"] == UserRole.EMPLOYEE:
        records = [record for record in records if record["requesterId"] == current_user["id"]]
    return DashboardResponse(
        kpis=_kpis(records, dashboard_model=True),
        statusBreakdown=[StatusBreakdownItem(status=status_item, count=sum(1 for record in records if record["status"] == status_item)) for status_item in RequestStatus],
        requestTrend=_trend(records),
        recentRequests=[_summary(record) for record in sorted(records, key=lambda item: item["updatedAt"], reverse=True)[:6]],
    )


def _avg_resolution(records: list[dict[str, Any]]) -> float | None:
    durations = [
        (record["resolvedAt"] - record["createdAt"]).total_seconds() / 3600
        for record in records
        if record.get("resolvedAt")
    ]
    return round(sum(durations) / len(durations), 1) if durations else None


def _kpis(records: list[dict[str, Any]], dashboard_model: bool = False) -> DashboardKpis | ReportKpis:
    open_count = sum(1 for record in records if record["status"] in {RequestStatus.OPEN, RequestStatus.IN_PROGRESS, RequestStatus.WAITING})
    resolved_count = sum(1 for record in records if record["status"] in {RequestStatus.RESOLVED, RequestStatus.CLOSED})
    if dashboard_model:
        return DashboardKpis(total=len(records), open=open_count, resolved=resolved_count, avgResolutionHours=_avg_resolution(records))
    return ReportKpis(total=len(records), open=open_count, resolved=resolved_count, slaBreaches=sum(1 for record in records if _sla_status(record) == SLAStatus.BREACHED), avgResolutionHours=_avg_resolution(records))


def _trend(records: list[dict[str, Any]]) -> list[RequestTrendItem]:
    today = _now().date()
    counts = Counter(record["createdAt"].date() for record in records)
    return [RequestTrendItem(date=today - timedelta(days=day), count=counts.get(today - timedelta(days=day), 0)) for day in range(6, -1, -1)]


def reports(current_user: dict[str, Any]) -> ReportsResponse:
    require_role(current_user, {UserRole.AGENT, UserRole.ADMIN})
    records = list(_store["requests"].values())
    category_names = {category["id"]: category["name"] for category in _store["categories"].values()}
    by_week = Counter(record["createdAt"].strftime("%G-W%V") for record in records)
    by_category = Counter(category_names.get(record["categoryId"], record["categoryId"]) for record in records)
    agents = [user for user in _store["users"].values() if user["role"] in {UserRole.AGENT, UserRole.ADMIN}]
    performance: list[AgentPerformanceItem] = []
    for agent in agents:
        assigned = [record for record in records if record.get("assigneeId") == agent["id"]]
        performance.append(
            AgentPerformanceItem(
                agentId=agent["id"],
                agentName=agent["name"],
                assignedCount=len(assigned),
                resolvedCount=sum(1 for record in assigned if record["status"] in {RequestStatus.RESOLVED, RequestStatus.CLOSED}),
                avgResolutionHours=_avg_resolution(assigned),
                slaBreachCount=sum(1 for record in assigned if _sla_status(record) == SLAStatus.BREACHED),
            )
        )
    resolved_by_day: defaultdict[date, list[float]] = defaultdict(list)
    for record in records:
        if record.get("resolvedAt"):
            resolved_by_day[record["resolvedAt"].date()].append((record["resolvedAt"] - record["createdAt"]).total_seconds() / 3600)
    return ReportsResponse(
        kpis=_kpis(records),
        volumeByWeek=[VolumeByWeekItem(week=week, count=count) for week, count in sorted(by_week.items())[-8:]],
        requestsByCategory=[RequestsByCategoryItem(category=category, count=count) for category, count in by_category.most_common()],
        resolutionTimeTrend=[ResolutionTimeTrendItem(date=day, avgHours=round(sum(values) / len(values), 1)) for day, values in sorted(resolved_by_day.items())[-8:]],
        agentPerformance=performance,
    )


def export_report(current_user: dict[str, Any]) -> ReportExportResponse:
    require_role(current_user, {UserRole.ADMIN})
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Ticket ID", "Title", "Status", "Priority", "Requester", "Assignee", "Created", "SLA"])
    for record in sorted(_store["requests"].values(), key=lambda item: item["createdAt"]):
        writer.writerow([
            record["ticketId"],
            record["title"],
            record["status"],
            record["priority"],
            _store["users"].get(record["requesterId"], {}).get("name", ""),
            _store["users"].get(record.get("assigneeId"), {}).get("name", "Unassigned"),
            record["createdAt"].isoformat(),
            _sla_status(record),
        ])
    return ReportExportResponse(fileName="service-desk-report.csv", content=output.getvalue())


def get_settings(current_user: dict[str, Any]) -> SettingsResponse:
    general = GeneralSettings(**_store["general_settings"]) if current_user["role"] == UserRole.ADMIN else None
    return SettingsResponse(
        general=general,
        categories=[_category_response(category) for category in _store["categories"].values()],
        slaRules=[SLARuleResponse(**rule) for rule in _store["sla_rules"].values()],
        notificationPreferences=NotificationPreferences(**current_user["notificationPreferences"]),
    )


def update_general(payload: GeneralSettings, current_user: dict[str, Any]) -> GeneralSettings:
    require_role(current_user, {UserRole.ADMIN})
    _store["general_settings"] = payload.model_dump()
    return payload


def list_categories() -> list[CategoryResponse]:
    return [_category_response(category) for category in _store["categories"].values()]


def create_category(payload: CategoryCreateRequest, current_user: dict[str, Any]) -> CategoryResponse:
    require_role(current_user, {UserRole.ADMIN})
    category = {
        "id": _id("cat"),
        "name": payload.name,
        "subCategories": [{"id": sub.id or _id("sub"), "name": sub.name} for sub in payload.subCategories],
    }
    _store["categories"][category["id"]] = category
    return _category_response(category)


def update_category(category_id: str, payload: CategoryUpdateRequest, current_user: dict[str, Any]) -> CategoryResponse:
    require_role(current_user, {UserRole.ADMIN})
    category = _store["categories"].get(category_id)
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    category["name"] = payload.name
    category["subCategories"] = [{"id": sub.id or _id("sub"), "name": sub.name} for sub in payload.subCategories]
    return _category_response(category)


def delete_category(category_id: str, current_user: dict[str, Any]) -> None:
    require_role(current_user, {UserRole.ADMIN})
    if any(record["categoryId"] == category_id for record in _store["requests"].values()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category is in use")
    if category_id not in _store["categories"]:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    del _store["categories"][category_id]


def update_sla_rules(payload: SLARulesUpdateRequest, current_user: dict[str, Any]) -> list[SLARuleResponse]:
    require_role(current_user, {UserRole.ADMIN})
    _store["sla_rules"] = {rule.priority: rule.model_dump() for rule in payload.rules}
    return [SLARuleResponse(**rule) for rule in _store["sla_rules"].values()]


def update_notifications(payload: NotificationPreferences, current_user: dict[str, Any]) -> NotificationPreferences:
    current_user["notificationPreferences"] = payload.model_dump()
    return payload


def _seed() -> None:
    if _store["seeded"]:
        return
    users = [
        ("usr_emma", "Emma Employee", "employee@example.com", UserRole.EMPLOYEE),
        ("usr_owen", "Owen Employee", "owen@example.com", UserRole.EMPLOYEE),
        ("usr_alex", "Alex Agent", "agent@example.com", UserRole.AGENT),
        ("usr_priya", "Priya Agent", "priya@example.com", UserRole.AGENT),
        ("usr_ada", "Ada Admin", "admin@example.com", UserRole.ADMIN),
    ]
    for user_id, name, email, role in users:
        _store["users"][user_id] = {
            "id": user_id,
            "name": name,
            "email": email,
            "password": "password123",
            "role": role,
            "active": True,
            "notificationPreferences": NotificationPreferences().model_dump(),
        }
    categories = [
        ("cat_it", "IT Support", [("sub_vpn", "VPN"), ("sub_laptop", "Laptop"), ("sub_email", "Email")]),
        ("cat_facilities", "Facilities", [("sub_desk", "Desk setup"), ("sub_access", "Building access"), ("sub_hvac", "HVAC")]),
        ("cat_hr", "HR", [("sub_payroll", "Payroll"), ("sub_benefits", "Benefits"), ("sub_onboarding", "Onboarding")]),
        ("cat_finance", "Finance", [("sub_expense", "Expense"), ("sub_invoice", "Invoice"), ("sub_procurement", "Procurement")]),
    ]
    for category_id, name, subs in categories:
        _store["categories"][category_id] = {"id": category_id, "name": name, "subCategories": [{"id": sub_id, "name": sub_name} for sub_id, sub_name in subs]}
    _store["sla_rules"] = {
        Priority.LOW: {"priority": Priority.LOW, "hours": 120},
        Priority.MEDIUM: {"priority": Priority.MEDIUM, "hours": 72},
        Priority.HIGH: {"priority": Priority.HIGH, "hours": 24},
        Priority.CRITICAL: {"priority": Priority.CRITICAL, "hours": 8},
    }
    _store["general_settings"] = {
        "serviceDeskName": "Service Desk",
        "supportEmail": "support@example.com",
        "businessHoursStart": "09:00",
        "businessHoursEnd": "17:00",
        "timezone": "UTC",
    }
    titles = [
        "VPN connection fails", "Laptop battery replacement", "Email forwarding issue", "New starter desk setup",
        "Badge access request", "Conference room temperature", "Payroll correction", "Benefits eligibility question",
        "Onboarding checklist", "Expense report rejected", "Vendor invoice missing", "Procurement approval",
    ]
    statuses = list(RequestStatus)
    priorities = list(Priority)
    cat_values = list(_store["categories"].values())
    for index in range(36):
        category = cat_values[index % len(cat_values)]
        sub = category["subCategories"][index % len(category["subCategories"])]
        requester_id = "usr_emma" if index % 3 else "usr_owen"
        assignee_id = ["usr_alex", "usr_priya", "usr_ada", None][index % 4]
        created = _now() - timedelta(days=index, hours=index % 9)
        status_value = statuses[index % len(statuses)]
        resolved_at = created + timedelta(hours=8 + index) if status_value in {RequestStatus.RESOLVED, RequestStatus.CLOSED} else None
        record = {
            "id": _id("req"),
            "ticketId": _ticket_id(),
            "title": titles[index % len(titles)],
            "status": status_value,
            "priority": priorities[index % len(priorities)],
            "categoryId": category["id"],
            "subCategoryId": sub["id"],
            "requesterId": requester_id,
            "assigneeId": assignee_id,
            "description": f"Detailed request notes for {titles[index % len(titles)].lower()} with enough context for triage and resolution.",
            "createdAt": created,
            "updatedAt": created + timedelta(hours=2),
            "dueDate": (created + timedelta(days=3)).date() if index % 2 == 0 else None,
            "resolvedAt": resolved_at,
            "attachments": [],
            "comments": [
                {"id": _id("com"), "requestId": "", "authorId": requester_id, "body": "Can you provide an update when available?", "visibility": CommentVisibility.PUBLIC, "createdAt": created + timedelta(hours=1)},
            ],
            "activityLog": [],
        }
        if index % 5 == 0:
            record["attachments"].append({"id": _id("att"), "fileName": "screenshot.png", "fileType": "image/png", "fileSize": 245_000, "uploadedBy": requester_id, "uploadedAt": created})
        if index % 4 == 0:
            record["comments"].append({"id": _id("com"), "requestId": record["id"], "authorId": assignee_id or "usr_alex", "body": "Internal triage note with next action.", "visibility": CommentVisibility.INTERNAL, "createdAt": created + timedelta(hours=2)})
        for comment in record["comments"]:
            comment["requestId"] = record["id"]
        _log(record, requester_id, "Request created", None, record["ticketId"])
        _store["requests"][record["id"]] = record
    _store["seeded"] = True


_seed()
