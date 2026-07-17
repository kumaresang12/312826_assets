"""Core service with in-memory store and CRUD operations"""

import uuid
from datetime import datetime
from typing import Optional

from ..schemas import (
    TenantStatus,
    TenantCreateRequest,
    TenantUpdateRequest,
    TenantResponse,
    TenantOwnerResponse,
    TenantListResponse,
    TenantMetricsResponse,
    PaginationMeta,
    OwnerRole,
    SortBy,
    SortOrder,
)

# In-memory store
_store: dict = {
    "tenants": {},
    "users": {},
    "tenant_owners": {},
}


def _now() -> datetime:
    return datetime.utcnow()


def _seed() -> None:
    """Seed initial data - idempotent"""
    if _store["tenants"]:
        return

    # Seed users
    users = [
        {"id": str(uuid.uuid4()), "name": "Sarah Mitchell", "email": "sarah.mitchell@reinvention.ai", "avatar_url": None},
        {"id": str(uuid.uuid4()), "name": "John Smith", "email": "john.smith@reinvention.ai", "avatar_url": None},
        {"id": str(uuid.uuid4()), "name": "Emma Wilson", "email": "emma.wilson@reinvention.ai", "avatar_url": None},
    ]
    for user in users:
        _store["users"][user["id"]] = user

    sarah_id = users[0]["id"]
    john_id = users[1]["id"]
    emma_id = users[2]["id"]

    # Seed tenants with various statuses
    tenant_data = [
        {"name": "Coca-Cola", "organisation": "Coca Cola Europe", "region": "eu-west-1", "status": TenantStatus.ACTIVE},
        {"name": "PepsiCo", "organisation": "PepsiCo Americas", "region": "us-east-1", "status": TenantStatus.PROVISIONING},
        {"name": "Unilever", "organisation": "Unilever Global", "region": "eu-west-1", "status": TenantStatus.READY_FOR_ACTIVATION},
        {"name": "Nestle", "organisation": "Nestle Switzerland", "region": "eu-central-1", "status": TenantStatus.PROVISIONING_FAILED},
        {"name": "Procter & Gamble", "organisation": "P&G North America", "region": "us-west-2", "status": TenantStatus.ACTIVE},
        {"name": "Johnson & Johnson", "organisation": "J&J Healthcare", "region": "us-east-1", "status": TenantStatus.DRAFTING},
        {"name": "Pfizer", "organisation": "Pfizer Pharma", "region": "us-east-1", "status": TenantStatus.DRAFTING},
        {"name": "AstraZeneca", "organisation": "AZ Biologics", "region": "eu-west-2", "status": TenantStatus.SUSPENDED},
        {"name": "Microsoft", "organisation": "Microsoft Corp", "region": "us-west-2", "status": TenantStatus.ACTIVE},
        {"name": "Google", "organisation": "Alphabet Inc", "region": "us-central-1", "status": TenantStatus.ACTIVE},
        {"name": "Amazon", "organisation": "Amazon Web Services", "region": "us-east-1", "status": TenantStatus.ACTIVE},
        {"name": "Meta", "organisation": "Meta Platforms", "region": "us-west-1", "status": TenantStatus.ACTIVE},
        {"name": "Apple", "organisation": "Apple Inc", "region": "us-west-2", "status": TenantStatus.ACTIVE},
        {"name": "Tesla", "organisation": "Tesla Motors", "region": "us-west-1", "status": TenantStatus.ACTIVE},
    ]

    owner_assignments = [sarah_id, john_id, emma_id]

    for i, data in enumerate(tenant_data):
        tenant_id = str(uuid.uuid4())
        now = _now()
        tenant = {
            "id": tenant_id,
            "name": data["name"],
            "organisation": data["organisation"],
            "region": data["region"],
            "industry": None,
            "headcount_range": None,
            "mission": None,
            "status": data["status"],
            "created_at": now,
            "updated_at": now,
        }
        _store["tenants"][tenant_id] = tenant

        # Assign owner (round-robin)
        owner_user_id = owner_assignments[i % len(owner_assignments)]
        owner_id = str(uuid.uuid4())
        _store["tenant_owners"][owner_id] = {
            "id": owner_id,
            "tenant_id": tenant_id,
            "user_id": owner_user_id,
            "role": OwnerRole.PRIMARY,
            "created_at": now,
        }


def _get_tenant_owners(tenant_id: str) -> list[TenantOwnerResponse]:
    """Get all owners for a tenant with user details"""
    owners = []
    for owner in _store["tenant_owners"].values():
        if owner["tenant_id"] == tenant_id:
            user = _store["users"].get(owner["user_id"])
            if user:
                owners.append(TenantOwnerResponse(
                    id=owner["id"],
                    user_id=owner["user_id"],
                    user_name=user["name"],
                    user_email=user["email"],
                    role=owner["role"],
                    created_at=owner["created_at"],
                ))
    return owners


def _tenant_to_response(tenant: dict) -> TenantResponse:
    """Convert tenant dict to TenantResponse with owners"""
    owners = _get_tenant_owners(tenant["id"])
    return TenantResponse(
        id=tenant["id"],
        name=tenant["name"],
        organisation=tenant["organisation"],
        region=tenant["region"],
        industry=tenant["industry"],
        headcount_range=tenant["headcount_range"],
        mission=tenant["mission"],
        status=tenant["status"],
        owners=owners,
        created_at=tenant["created_at"],
        updated_at=tenant["updated_at"],
    )


def get_tenants(
    search: Optional[str] = None,
    status: Optional[TenantStatus] = None,
    sort_by: SortBy = SortBy.CREATED_AT,
    order: SortOrder = SortOrder.DESC,
    page: int = 1,
    page_size: int = 20,
) -> TenantListResponse:
    """Get paginated list of tenants with filtering and sorting"""
    tenants = list(_store["tenants"].values())

    # Filter by status
    if status:
        tenants = [t for t in tenants if t["status"] == status]

    # Search by name, organisation, or owner name
    if search:
        search_lower = search.lower()
        filtered = []
        for t in tenants:
            if search_lower in t["name"].lower() or search_lower in t["organisation"].lower():
                filtered.append(t)
            else:
                # Check owner names
                owners = _get_tenant_owners(t["id"])
                if any(search_lower in o.user_name.lower() for o in owners):
                    filtered.append(t)
        tenants = filtered

    # Sort
    reverse = order == SortOrder.DESC
    sort_key = {
        SortBy.NAME: lambda t: t["name"].lower(),
        SortBy.ORGANISATION: lambda t: t["organisation"].lower(),
        SortBy.STATUS: lambda t: t["status"].value if isinstance(t["status"], TenantStatus) else t["status"],
        SortBy.CREATED_AT: lambda t: t["created_at"],
        SortBy.UPDATED_AT: lambda t: t["updated_at"],
    }.get(sort_by, lambda t: t["created_at"])
    tenants.sort(key=sort_key, reverse=reverse)

    # Pagination
    total_items = len(tenants)
    total_pages = max(1, (total_items + page_size - 1) // page_size)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = tenants[start:end]

    return TenantListResponse(
        items=[_tenant_to_response(t) for t in paginated],
        pagination=PaginationMeta(
            page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
    )


def get_tenant(tenant_id: str) -> Optional[TenantResponse]:
    """Get a single tenant by ID"""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None
    return _tenant_to_response(tenant)


def create_tenant(data: TenantCreateRequest) -> TenantResponse:
    """Create a new tenant"""
    tenant_id = str(uuid.uuid4())
    now = _now()
    tenant = {
        "id": tenant_id,
        "name": data.name,
        "organisation": data.organisation,
        "region": data.region or "us-east-1",
        "industry": data.industry,
        "headcount_range": data.headcount_range.value if data.headcount_range else None,
        "mission": data.mission,
        "status": TenantStatus.DRAFTING,
        "created_at": now,
        "updated_at": now,
    }
    _store["tenants"][tenant_id] = tenant
    return _tenant_to_response(tenant)


def update_tenant(tenant_id: str, data: TenantUpdateRequest) -> Optional[TenantResponse]:
    """Update an existing tenant"""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return None

    if data.name is not None:
        tenant["name"] = data.name
    if data.organisation is not None:
        tenant["organisation"] = data.organisation
    if data.region is not None:
        tenant["region"] = data.region
    if data.industry is not None:
        tenant["industry"] = data.industry
    if data.headcount_range is not None:
        tenant["headcount_range"] = data.headcount_range.value
    if data.mission is not None:
        tenant["mission"] = data.mission
    if data.status is not None:
        tenant["status"] = data.status

    tenant["updated_at"] = _now()
    return _tenant_to_response(tenant)


def delete_tenant(tenant_id: str) -> bool:
    """Soft delete a tenant by setting status to suspended"""
    tenant = _store["tenants"].get(tenant_id)
    if not tenant:
        return False
    tenant["status"] = TenantStatus.SUSPENDED
    tenant["updated_at"] = _now()
    return True


def get_tenant_metrics() -> TenantMetricsResponse:
    """Get aggregated tenant metrics by status"""
    tenants = list(_store["tenants"].values())
    metrics = {
        "total": len(tenants),
        "active": 0,
        "ready_for_activation": 0,
        "drafting": 0,
        "provisioning": 0,
        "suspended": 0,
        "provisioning_failed": 0,
    }

    for tenant in tenants:
        status = tenant["status"]
        if isinstance(status, TenantStatus):
            status_value = status.value
        else:
            status_value = status

        if status_value == TenantStatus.ACTIVE.value:
            metrics["active"] += 1
        elif status_value == TenantStatus.READY_FOR_ACTIVATION.value:
            metrics["ready_for_activation"] += 1
        elif status_value == TenantStatus.DRAFTING.value:
            metrics["drafting"] += 1
        elif status_value == TenantStatus.PROVISIONING.value:
            metrics["provisioning"] += 1
        elif status_value == TenantStatus.SUSPENDED.value:
            metrics["suspended"] += 1
        elif status_value == TenantStatus.PROVISIONING_FAILED.value:
            metrics["provisioning_failed"] += 1

    return TenantMetricsResponse(**metrics)


# Initialize seed data on module load
_seed()
