import uuid
from datetime import datetime
from typing import Any, Optional

from src.database import get_store
from src.schemas import ProjectCreateRequest

# Current user ID for MVP (Matthew Hogger)
CURRENT_USER_ID = "550e8400-e29b-41d4-a716-446655440001"


def _get_user_summary(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return {
        "id": user["id"],
        "name": user["name"],
        "initials": user["initials"],
        "avatar_url": user.get("avatar_url")
    }


def _get_client_response(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return {
        "id": client["id"],
        "name": client["name"],
        "description": client.get("description"),
        "created_at": client["created_at"]
    }


def _build_project_response(store: dict[str, Any], project: dict) -> dict:
    client = _get_client_response(store, project["client_id"])
    created_by = _get_user_summary(store, project["created_by_id"])
    
    # Get assigned users
    assigned_users = []
    for assignment in store["project_assignments"].values():
        if assignment["project_id"] == project["id"]:
            user_summary = _get_user_summary(store, assignment["user_id"])
            if user_summary:
                assigned_users.append(user_summary)
    
    # Check if favorite for current user
    is_favorite = any(
        f["project_id"] == project["id"] and f["user_id"] == CURRENT_USER_ID
        for f in store["favorites"].values()
    )
    
    return {
        "id": project["id"],
        "name": project["name"],
        "description": project.get("description"),
        "client": client,
        "status": project["status"],
        "is_shared": project["is_shared"],
        "is_favorite": is_favorite,
        "created_by": created_by,
        "assigned_users": assigned_users,
        "assigned_users_count": len(assigned_users),
        "created_at": project["created_at"],
        "updated_at": project["updated_at"],
        "archived_at": project.get("archived_at")
    }


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    # Validate client exists
    if data.client_id not in store["clients"]:
        return {"error": "client_not_found"}
    
    # Validate assigned users exist
    if data.assigned_user_ids:
        invalid_users = [uid for uid in data.assigned_user_ids if uid not in store["users"]]
        if invalid_users:
            return {"error": "users_not_found", "invalid_user_ids": invalid_users}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "created_by_id": CURRENT_USER_ID,
        "status": "active",
        "is_shared": len(data.assigned_user_ids) > 0,
        "archived_at": None,
        "archived_by_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = project
    
    # Create project assignments
    for user_id in data.assigned_user_ids:
        assignment_id = str(uuid.uuid4())
        store["project_assignments"][assignment_id] = {
            "id": assignment_id,
            "project_id": record_id,
            "user_id": user_id,
            "created_at": now
        }
    
    return _build_project_response(store, project)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    filter_type: str = "all",
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    # Get all active projects
    all_projects = [p for p in store["projects"].values() if p["status"] == "active"]
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        filtered_projects = []
        for p in all_projects:
            client = store["clients"].get(p["client_id"], {})
            project_name_match = search_lower in p.get("name", "").lower()
            client_name_match = search_lower in client.get("name", "").lower()
            if project_name_match or client_name_match:
                filtered_projects.append(p)
        all_projects = filtered_projects
    
    # Calculate filter counts before applying filter
    def is_created_by_me(project: dict) -> bool:
        return project["created_by_id"] == CURRENT_USER_ID
    
    def is_assigned_to_me(project: dict) -> bool:
        return any(
            a["project_id"] == project["id"] and a["user_id"] == CURRENT_USER_ID
            for a in store["project_assignments"].values()
        )
    
    filter_counts = {
        "all": len(all_projects),
        "created_by_me": len([p for p in all_projects if is_created_by_me(p)]),
        "assigned_to_me": len([p for p in all_projects if is_assigned_to_me(p)])
    }
    
    # Apply ownership filter
    if filter_type == "created_by_me":
        all_projects = [p for p in all_projects if is_created_by_me(p)]
    elif filter_type == "assigned_to_me":
        all_projects = [p for p in all_projects if is_assigned_to_me(p)]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "client_name":
        all_projects.sort(
            key=lambda p: store["clients"].get(p["client_id"], {}).get("name", "").lower(),
            reverse=reverse
        )
    else:
        all_projects.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(all_projects)
    start = (page - 1) * page_size
    paginated = all_projects[start:start + page_size]
    
    # Build response
    items = [_build_project_response(store, p) for p in paginated]
    
    return {
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        },
        "filter_counts": filter_counts
    }


def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50
) -> dict:
    clients = list(store["clients"].values())
    
    # Apply search
    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]
    
    # Sort by name
    clients.sort(key=lambda c: c.get("name", "").lower())
    
    # Paginate
    total = len(clients)
    start = (page - 1) * page_size
    paginated = clients[start:start + page_size]
    
    items = [
        {
            "id": c["id"],
            "name": c["name"],
            "description": c.get("description"),
            "created_at": c["created_at"]
        }
        for c in paginated
    ]
    
    return {
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if not user:
        # Return default user if not found
        return {
            "id": CURRENT_USER_ID,
            "name": "Matthew Hogger",
            "email": "matthew.hogger@company.com",
            "role": "Solution Architect",
            "initials": "MH",
            "avatar_url": None,
            "created_at": datetime.utcnow()
        }
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "initials": user["initials"],
        "avatar_url": user.get("avatar_url"),
        "created_at": user["created_at"]
    }


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    if project["status"] == "archived":
        return {"error": "already_archived"}
    
    now = datetime.utcnow()
    project["status"] = "archived"
    project["archived_at"] = now
    project["archived_by_id"] = CURRENT_USER_ID
    project["updated_at"] = now
    
    project_response = _build_project_response(store, project)
    
    return {
        "message": f"{project['name']} project moved to Archive",
        "project": project_response
    }


def _compute_initials(name: str) -> str:
    parts = name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif len(parts) == 1 and len(parts[0]) >= 1:
        return parts[0][0].upper()
    return "UN"


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create users
    users = [
        {
            "id": CURRENT_USER_ID,
            "name": "Matthew Hogger",
            "email": "matthew.hogger@company.com",
            "role": "Solution Architect",
            "initials": "MH",
            "avatar_url": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "550e8400-e29b-41d4-a716-446655440002",
            "name": "Sarah Chen",
            "email": "sarah.chen@company.com",
            "role": "Project Manager",
            "initials": "SC",
            "avatar_url": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "550e8400-e29b-41d4-a716-446655440003",
            "name": "James Wilson",
            "email": "james.wilson@company.com",
            "role": "Technical Lead",
            "initials": "JW",
            "avatar_url": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "550e8400-e29b-41d4-a716-446655440004",
            "name": "Emily Rodriguez",
            "email": "emily.rodriguez@company.com",
            "role": "Business Analyst",
            "initials": "ER",
            "avatar_url": None,
            "created_at": now,
            "updated_at": now
        },
    ]
    for user in users:
        store["users"][user["id"]] = user
    
    # Create clients
    clients = [
        {
            "id": "650e8400-e29b-41d4-a716-446655440001",
            "name": "Acme Corporation",
            "description": "Global manufacturing and technology conglomerate",
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "650e8400-e29b-41d4-a716-446655440002",
            "name": "TechVentures Inc",
            "description": "Innovation-focused technology startup accelerator",
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "650e8400-e29b-41d4-a716-446655440003",
            "name": "Global Finance Partners",
            "description": "International financial services and consulting firm",
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "650e8400-e29b-41d4-a716-446655440004",
            "name": "HealthCare Solutions",
            "description": "Healthcare technology and services provider",
            "created_at": now,
            "updated_at": now
        },
    ]
    for client in clients:
        store["clients"][client["id"]] = client
    
    # Create projects
    projects = [
        {
            "id": "750e8400-e29b-41d4-a716-446655440001",
            "name": "SAP S/4HANA Migration",
            "description": "Enterprise-wide SAP S/4HANA migration and transformation project",
            "client_id": "650e8400-e29b-41d4-a716-446655440001",
            "created_by_id": CURRENT_USER_ID,
            "status": "active",
            "is_shared": True,
            "archived_at": None,
            "archived_by_id": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "750e8400-e29b-41d4-a716-446655440002",
            "name": "Cloud Infrastructure Modernization",
            "description": "Modernizing legacy infrastructure to cloud-native architecture",
            "client_id": "650e8400-e29b-41d4-a716-446655440002",
            "created_by_id": CURRENT_USER_ID,
            "status": "active",
            "is_shared": False,
            "archived_at": None,
            "archived_by_id": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "750e8400-e29b-41d4-a716-446655440003",
            "name": "Digital Banking Platform",
            "description": "Next-generation digital banking platform development",
            "client_id": "650e8400-e29b-41d4-a716-446655440003",
            "created_by_id": "550e8400-e29b-41d4-a716-446655440002",
            "status": "active",
            "is_shared": True,
            "archived_at": None,
            "archived_by_id": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "750e8400-e29b-41d4-a716-446655440004",
            "name": "Patient Portal Enhancement",
            "description": "Enhancing patient portal with new features and improved UX",
            "client_id": "650e8400-e29b-41d4-a716-446655440004",
            "created_by_id": "550e8400-e29b-41d4-a716-446655440003",
            "status": "active",
            "is_shared": True,
            "archived_at": None,
            "archived_by_id": None,
            "created_at": now,
            "updated_at": now
        },
    ]
    for project in projects:
        store["projects"][project["id"]] = project
    
    # Create project assignments
    assignments = [
        {
            "id": "850e8400-e29b-41d4-a716-446655440001",
            "project_id": "750e8400-e29b-41d4-a716-446655440001",
            "user_id": "550e8400-e29b-41d4-a716-446655440002",
            "created_at": now
        },
        {
            "id": "850e8400-e29b-41d4-a716-446655440002",
            "project_id": "750e8400-e29b-41d4-a716-446655440001",
            "user_id": "550e8400-e29b-41d4-a716-446655440003",
            "created_at": now
        },
        {
            "id": "850e8400-e29b-41d4-a716-446655440003",
            "project_id": "750e8400-e29b-41d4-a716-446655440003",
            "user_id": CURRENT_USER_ID,
            "created_at": now
        },
        {
            "id": "850e8400-e29b-41d4-a716-446655440004",
            "project_id": "750e8400-e29b-41d4-a716-446655440004",
            "user_id": CURRENT_USER_ID,
            "created_at": now
        },
        {
            "id": "850e8400-e29b-41d4-a716-446655440005",
            "project_id": "750e8400-e29b-41d4-a716-446655440004",
            "user_id": "550e8400-e29b-41d4-a716-446655440004",
            "created_at": now
        },
    ]
    for assignment in assignments:
        store["project_assignments"][assignment["id"]] = assignment
    
    # Create favorites
    favorites = [
        {
            "id": "950e8400-e29b-41d4-a716-446655440001",
            "project_id": "750e8400-e29b-41d4-a716-446655440001",
            "user_id": CURRENT_USER_ID,
            "created_at": now
        },
    ]
    for favorite in favorites:
        store["favorites"][favorite["id"]] = favorite