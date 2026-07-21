import uuid
from datetime import datetime, date
from typing import Optional, List, Dict, Any

from ..schemas import (
    ProjectStatus, UserRole, UserStatus,
    MemberSummary, ProjectSummary, TaskSummary,
    ProjectResponse, ProjectDetailResponse, ProjectListResponse, ProjectStatsResponse,
    UserResponse, UserDetailResponse, UserListResponse, UserStatsResponse,
    CreateProjectRequest, UpdateProjectRequest,
    CreateUserRequest, UpdateUserRequest,
    AddMemberRequest, SuccessResponse,
    DashboardStatsResponse,
    WorkspaceSettingsResponse, UpdateWorkspaceSettingsRequest,
    PaginationMeta
)

_store: Dict[str, Any] = {"projects": {}, "users": {}, "memberships": {}, "tasks": {}, "workspace": None}


def _get_initials(full_name: Optional[str], email: str) -> str:
    if full_name:
        parts = full_name.split()
        if len(parts) >= 2:
            return (parts[0][0] + parts[1][0]).upper()
        elif len(parts) == 1:
            return parts[0][:2].upper()
    return email[:2].upper()


def _compute_progress(completed: int, total: int) -> int:
    return int((completed / total) * 100) if total > 0 else 0


def _get_project_members(project_id: str) -> List[MemberSummary]:
    members = []
    for key, m in _store["memberships"].items():
        if m["project_id"] == project_id:
            user = _store["users"].get(m["user_id"])
            if user:
                members.append(MemberSummary(
                    id=user["id"], full_name=user["full_name"], email=user["email"],
                    avatar_color=user["avatar_color"], initials=_get_initials(user["full_name"], user["email"])
                ))
    return members


def _get_project_task_counts(project_id: str) -> tuple:
    completed = total = 0
    for task in _store["tasks"].values():
        if task["project_id"] == project_id:
            total += 1
            if task["status"] == "completed":
                completed += 1
    return completed, total


def _get_user_assigned_projects(user_id: str) -> List[ProjectSummary]:
    projects = []
    for m in _store["memberships"].values():
        if m["user_id"] == user_id:
            p = _store["projects"].get(m["project_id"])
            if p:
                c, t = _get_project_task_counts(p["id"])
                projects.append(ProjectSummary(id=p["id"], name=p["name"], status=p["status"], due_date=p["due_date"], completed_tasks=c, total_tasks=t))
    return projects


def _get_user_task_count(user_id: str) -> int:
    return sum(1 for t in _store["tasks"].values() if t.get("assignee_id") == user_id)


def _project_to_response(p: dict) -> ProjectResponse:
    members = _get_project_members(p["id"])
    c, t = _get_project_task_counts(p["id"])
    return ProjectResponse(id=p["id"], name=p["name"], description=p["description"], status=p["status"],
        due_date=p["due_date"], members=members, completed_tasks=c, total_tasks=t,
        progress=_compute_progress(c, t), created_at=p["created_at"], updated_at=p["updated_at"])


def _user_to_response(u: dict) -> UserResponse:
    return UserResponse(id=u["id"], full_name=u["full_name"], email=u["email"], role=u["role"],
        status=u["status"], avatar_color=u["avatar_color"], initials=_get_initials(u["full_name"], u["email"]),
        assigned_projects=_get_user_assigned_projects(u["id"]), task_count=_get_user_task_count(u["id"]),
        joined_at=u["joined_at"], created_at=u["created_at"], updated_at=u["updated_at"])


def create_project(data: CreateProjectRequest) -> ProjectResponse:
    now = datetime.utcnow()
    pid = str(uuid.uuid4())
    p = {"id": pid, "name": data.name, "description": data.description, "status": data.status,
         "due_date": data.due_date, "created_at": now, "updated_at": now}
    _store["projects"][pid] = p
    for uid in data.member_ids:
        if uid in _store["users"]:
            _store["memberships"][f"{pid}:{uid}"] = {"id": str(uuid.uuid4()), "project_id": pid, "user_id": uid, "assigned_at": now, "created_at": now}
    return _project_to_response(p)


def list_projects(search: Optional[str] = None, status: Optional[ProjectStatus] = None,
                  sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> ProjectListResponse:
    projects = list(_store["projects"].values())
    if search:
        projects = [p for p in projects if search.lower() in p["name"].lower()]
    if status:
        projects = [p for p in projects if p["status"] == status]
    reverse = order == "desc"
    projects.sort(key=lambda p: p.get(sort_by, p["created_at"]), reverse=reverse)
    total_items = len(projects)
    total_pages = (total_items + page_size - 1) // page_size if page_size > 0 else 0
    paginated = projects[(page - 1) * page_size: page * page_size]
    return ProjectListResponse(items=[_project_to_response(p) for p in paginated],
        pagination=PaginationMeta(page=page, page_size=page_size, total_items=total_items, total_pages=total_pages))


def get_project(project_id: str) -> Optional[ProjectDetailResponse]:
    p = _store["projects"].get(project_id)
    if not p:
        return None
    c, t = _get_project_task_counts(project_id)
    ts = TaskSummary(completed=c, in_progress=0, overdue=0, total=t)
    return ProjectDetailResponse(id=p["id"], name=p["name"], description=p["description"], status=p["status"],
        due_date=p["due_date"], members=_get_project_members(project_id), task_summary=ts,
        completed_tasks=c, total_tasks=t, progress=_compute_progress(c, t), created_at=p["created_at"], updated_at=p["updated_at"])


def update_project(project_id: str, data: UpdateProjectRequest) -> Optional[ProjectResponse]:
    p = _store["projects"].get(project_id)
    if not p:
        return None
    now = datetime.utcnow()
    if data.name is not None: p["name"] = data.name
    if data.description is not None: p["description"] = data.description
    if data.status is not None: p["status"] = data.status
    if data.due_date is not None: p["due_date"] = data.due_date
    p["updated_at"] = now
    if data.member_ids is not None:
        for k in [k for k in _store["memberships"] if k.startswith(f"{project_id}:")]:
            del _store["memberships"][k]
        for uid in data.member_ids:
            if uid in _store["users"]:
                _store["memberships"][f"{project_id}:{uid}"] = {"id": str(uuid.uuid4()), "project_id": project_id, "user_id": uid, "assigned_at": now, "created_at": now}
    return _project_to_response(p)


def delete_project(project_id: str) -> bool:
    if project_id not in _store["projects"]:
        return False
    del _store["projects"][project_id]
    for k in [k for k in _store["memberships"] if k.startswith(f"{project_id}:")]:
        del _store["memberships"][k]
    for tid in [t["id"] for t in _store["tasks"].values() if t["project_id"] == project_id]:
        del _store["tasks"][tid]
    return True


def get_project_stats() -> ProjectStatsResponse:
    projects = list(_store["projects"].values())
    return ProjectStatsResponse(
        total=len(projects),
        on_track=sum(1 for p in projects if p["status"] == ProjectStatus.on_track),
        at_risk=sum(1 for p in projects if p["status"] == ProjectStatus.at_risk),
        planning=sum(1 for p in projects if p["status"] == ProjectStatus.planning),
        overdue=sum(1 for p in projects if p["status"] == ProjectStatus.overdue),
        total_tasks=len(_store["tasks"]))


def add_project_member(project_id: str, data: AddMemberRequest) -> Optional[SuccessResponse]:
    if project_id not in _store["projects"] or data.user_id not in _store["users"]:
        return None
    key = f"{project_id}:{data.user_id}"
    if key in _store["memberships"]:
        return None
    now = datetime.utcnow()
    _store["memberships"][key] = {"id": str(uuid.uuid4()), "project_id": project_id, "user_id": data.user_id, "assigned_at": now, "created_at": now}
    return SuccessResponse(message="Member added successfully")


def remove_project_member(project_id: str, user_id: str) -> bool:
    key = f"{project_id}:{user_id}"
    if key not in _store["memberships"]:
        return False
    del _store["memberships"][key]
    return True


def create_user(data: CreateUserRequest) -> UserResponse:
    now = datetime.utcnow()
    uid = str(uuid.uuid4())
    u = {"id": uid, "full_name": data.full_name, "email": data.email, "role": data.role,
         "status": UserStatus.pending, "avatar_color": data.avatar_color, "joined_at": now, "created_at": now, "updated_at": now}
    _store["users"][uid] = u
    return _user_to_response(u)


def list_users(search: Optional[str] = None, role: Optional[UserRole] = None, status: Optional[UserStatus] = None,
               sort_by: str = "joined_at", order: str = "desc", page: int = 1, page_size: int = 20) -> UserListResponse:
    users = list(_store["users"].values())
    if search:
        users = [u for u in users if search.lower() in (u["full_name"] or "").lower() or search.lower() in u["email"].lower()]
    if role:
        users = [u for u in users if u["role"] == role]
    if status:
        users = [u for u in users if u["status"] == status]
    reverse = order == "desc"
    users.sort(key=lambda u: u.get(sort_by, u["joined_at"]), reverse=reverse)
    total_items = len(users)
    total_pages = (total_items + page_size - 1) // page_size if page_size > 0 else 0
    paginated = users[(page - 1) * page_size: page * page_size]
    return UserListResponse(items=[_user_to_response(u) for u in paginated],
        pagination=PaginationMeta(page=page, page_size=page_size, total_items=total_items, total_pages=total_pages))


def get_user(user_id: str) -> Optional[UserDetailResponse]:
    u = _store["users"].get(user_id)
    if not u:
        return None
    all_projects = [ProjectSummary(id=p["id"], name=p["name"], status=p["status"], due_date=p["due_date"],
        completed_tasks=_get_project_task_counts(p["id"])[0], total_tasks=_get_project_task_counts(p["id"])[1]) for p in _store["projects"].values()]
    return UserDetailResponse(id=u["id"], full_name=u["full_name"], email=u["email"], role=u["role"],
        status=u["status"], avatar_color=u["avatar_color"], initials=_get_initials(u["full_name"], u["email"]),
        assigned_projects=_get_user_assigned_projects(user_id), all_projects=all_projects,
        task_count=_get_user_task_count(user_id), joined_at=u["joined_at"], created_at=u["created_at"], updated_at=u["updated_at"])


def update_user(user_id: str, data: UpdateUserRequest) -> Optional[UserResponse]:
    u = _store["users"].get(user_id)
    if not u:
        return None
    now = datetime.utcnow()
    if data.full_name is not None: u["full_name"] = data.full_name
    if data.email is not None: u["email"] = data.email
    if data.role is not None: u["role"] = data.role
    if data.status is not None: u["status"] = data.status
    if data.avatar_color is not None: u["avatar_color"] = data.avatar_color
    u["updated_at"] = now
    if data.project_ids is not None:
        for k in [k for k in _store["memberships"] if k.endswith(f":{user_id}")]:
            del _store["memberships"][k]
        for pid in data.project_ids:
            if pid in _store["projects"]:
                _store["memberships"][f"{pid}:{user_id}"] = {"id": str(uuid.uuid4()), "project_id": pid, "user_id": user_id, "assigned_at": now, "created_at": now}
    return _user_to_response(u)


def delete_user(user_id: str) -> bool:
    if user_id not in _store["users"]:
        return False
    del _store["users"][user_id]
    for k in [k for k in _store["memberships"] if k.endswith(f":{user_id}")]:
        del _store["memberships"][k]
    for t in _store["tasks"].values():
        if t.get("assignee_id") == user_id:
            t["assignee_id"] = None
    return True


def get_user_stats() -> UserStatsResponse:
    users = list(_store["users"].values())
    return UserStatsResponse(total=len(users), admins=sum(1 for u in users if u["role"] == UserRole.admin),
        members=sum(1 for u in users if u["role"] == UserRole.member), active=sum(1 for u in users if u["status"] == UserStatus.active),
        pending=sum(1 for u in users if u["status"] == UserStatus.pending), total_tasks=sum(_get_user_task_count(u["id"]) for u in users))


def resend_user_invite(user_id: str) -> Optional[SuccessResponse]:
    u = _store["users"].get(user_id)
    if not u or u["status"] != UserStatus.pending:
        return None
    return SuccessResponse(message="Invitation resent successfully")


def revoke_user_invite(user_id: str) -> bool:
    u = _store["users"].get(user_id)
    if not u or u["status"] != UserStatus.pending:
        return False
    return delete_user(user_id)


def get_dashboard_stats() -> DashboardStatsResponse:
    projects = list(_store["projects"].values())
    users = list(_store["users"].values())
    tasks = list(_store["tasks"].values())
    recent = sorted(projects, key=lambda p: p["created_at"], reverse=True)[:5]
    return DashboardStatsResponse(
        total_projects=len(projects), projects_on_track=sum(1 for p in projects if p["status"] == ProjectStatus.on_track),
        projects_at_risk=sum(1 for p in projects if p["status"] == ProjectStatus.at_risk),
        projects_overdue=sum(1 for p in projects if p["status"] == ProjectStatus.overdue),
        total_users=len(users), active_users=sum(1 for u in users if u["status"] == UserStatus.active),
        total_tasks=len(tasks), completed_tasks=sum(1 for t in tasks if t["status"] == "completed"), overdue_tasks=0,
        recent_projects=[ProjectSummary(id=p["id"], name=p["name"], status=p["status"], due_date=p["due_date"],
            completed_tasks=_get_project_task_counts(p["id"])[0], total_tasks=_get_project_task_counts(p["id"])[1]) for p in recent], recent_activity=[])


def get_workspace_settings() -> WorkspaceSettingsResponse:
    if not _store["workspace"]:
        _init_workspace()
    ws = _store["workspace"]
    return WorkspaceSettingsResponse(id=ws["id"], name=ws["name"], default_project_status=ws["default_project_status"],
        invitation_expiry_hours=ws["invitation_expiry_hours"], allow_member_project_creation=ws["allow_member_project_creation"],
        created_at=ws["created_at"], updated_at=ws["updated_at"])


def update_workspace_settings(data: UpdateWorkspaceSettingsRequest) -> WorkspaceSettingsResponse:
    if not _store["workspace"]:
        _init_workspace()
    ws = _store["workspace"]
    now = datetime.utcnow()
    if data.name is not None: ws["name"] = data.name
    if data.default_project_status is not None: ws["default_project_status"] = data.default_project_status
    if data.invitation_expiry_hours is not None: ws["invitation_expiry_hours"] = data.invitation_expiry_hours
    if data.allow_member_project_creation is not None: ws["allow_member_project_creation"] = data.allow_member_project_creation
    ws["updated_at"] = now
    return get_workspace_settings()


def _init_workspace():
    now = datetime.utcnow()
    _store["workspace"] = {"id": str(uuid.uuid4()), "name": "Acme Workspace", "default_project_status": ProjectStatus.planning,
        "invitation_expiry_hours": 72, "allow_member_project_creation": True, "created_at": now, "updated_at": now}


def _seed():
    if _store["projects"]:
        return
    now = datetime.utcnow()
    _init_workspace()
    
    # Users
    users = [
        ("You", "you@acme.com", UserRole.admin, "#818CF8"),
        ("Sarah Lin", "sarah@acme.com", UserRole.admin, "#818CF8"),
        ("James M.", "james@acme.com", UserRole.member, "#F472B6"),
        ("Kira P.", "kira@acme.com", UserRole.member, "#34D399"),
        ("Tom R.", "tom@acme.com", UserRole.member, "#60A5FA"),
        ("Nina B.", "nina@acme.com", UserRole.member, "#A78BFA"),
        ("Raj K.", "raj@acme.com", UserRole.member, "#F97316"),
        ("Amy L.", "amy@acme.com", UserRole.member, "#10B981"),
        ("Dan M.", "dan@acme.com", UserRole.member, "#EF4444"),
        ("Pat R.", "pat@acme.com", UserRole.member, "#8B5CF6"),
    ]
    user_ids = {}
    for name, email, role, color in users:
        uid = str(uuid.uuid4())
        _store["users"][uid] = {"id": uid, "full_name": name, "email": email, "role": role, "status": UserStatus.active,
            "avatar_color": color, "joined_at": now, "created_at": now, "updated_at": now}
        user_ids[email.split("@")[0]] = uid
    
    # Projects with tasks
    projects = [
        ("Website Redesign Q3", "Redesign the company website", ProjectStatus.on_track, date(2026, 9, 30), ["sarah", "james"], 18, 29),
        ("Mobile App v2", "Mobile app version 2", ProjectStatus.at_risk, date(2026, 8, 15), ["kira", "sarah"], 7, 20),
        ("Q3 Marketing Campaign", "Marketing campaign", ProjectStatus.on_track, date(2026, 7, 31), ["james", "you"], 24, 30),
        ("Brand Refresh", "Brand refresh project", ProjectStatus.planning, date(2026, 10, 15), ["you", "kira"], 3, 25),
        ("API Integration v3", "API integration", ProjectStatus.on_track, date(2026, 11, 1), ["sarah", "tom"], 9, 34),
        ("Customer Portal Redesign", "Portal redesign", ProjectStatus.at_risk, date(2026, 8, 30), ["james", "nina", "kira"], 11, 22),
        ("Data Analytics Dashboard", "Analytics dashboard", ProjectStatus.planning, date(2026, 12, 1), ["raj", "sarah"], 2, 18),
        ("Onboarding Revamp", "Onboarding revamp", ProjectStatus.on_track, date(2026, 9, 15), ["amy", "james"], 14, 20),
        ("Security Audit 2026", "Security audit", ProjectStatus.overdue, date(2026, 7, 10), ["you", "dan"], 6, 15),
        ("Internal Tools Platform", "Internal tools", ProjectStatus.on_track, date(2026, 10, 30), ["pat", "kira", "sarah"], 20, 40),
    ]
    for name, desc, status, due, members, completed, total in projects:
        pid = str(uuid.uuid4())
        _store["projects"][pid] = {"id": pid, "name": name, "description": desc, "status": status, "due_date": due, "created_at": now, "updated_at": now}
        for m in members:
            uid = user_ids.get(m)
            if uid:
                _store["memberships"][f"{pid}:{uid}"] = {"id": str(uuid.uuid4()), "project_id": pid, "user_id": uid, "assigned_at": now, "created_at": now}
        for i in range(total):
            tid = str(uuid.uuid4())
            _store["tasks"][tid] = {"id": tid, "project_id": pid, "assignee_id": None, "title": f"Task {i+1}", "status": "completed" if i < completed else "todo", "due_date": None, "created_at": now, "updated_at": now}


_seed()
