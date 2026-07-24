"""Request routes."""
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from src.schemas.requests import (
    RequestCreate,
    RequestPatch,
    RequestOut,
    PaginatedRequests,
    ActivityLogEntryOut,
    AttachmentOut,
)
from src.store.store import InMemoryStore, get_store
from src.store.models import Request, Attachment, User
from src.dependencies.auth import get_current_user, require_roles
from src.dependencies.pagination import PaginationParams, get_pagination
from src.services.sla_service import compute_sla_status
from src.services.activity_service import append_activity_log

router = APIRouter(prefix="/requests", tags=["requests"])


def request_to_out(
    request: Request,
    store: InMemoryStore,
    include_attachments: bool = False
) -> RequestOut:
    """Convert a Request model to RequestOut schema."""
    # Get category and subcategory names
    category = store.categories.get(request.category_id)
    category_name = category.name if category else "[Deleted Category]"
    
    sub_category_name = "[Deleted Subcategory]"
    if category and request.sub_category_id in category.sub_categories:
        sub_category_name = category.sub_categories[request.sub_category_id].name
    
    # Get requester and assignee names
    requester = store.users.get(request.requester_id)
    requester_name = requester.name if requester else "[Unknown User]"
    
    assignee_name = None
    if request.assignee_id:
        assignee = store.users.get(request.assignee_id)
        assignee_name = assignee.name if assignee else "[Unknown User]"
    
    # Compute SLA status
    sla_status, sla_breach_at = compute_sla_status(request, store.sla_rules)
    
    # Count comments
    comment_count = sum(
        1 for c in store.comments.values()
        if c.request_id == request.id and not c.is_deleted
    )
    
    # Get attachments
    attachments_list = [
        a for a in store.attachments.values() if a.request_id == request.id
    ]
    
    attachments_out = []
    if include_attachments:
        attachments_out = [
            AttachmentOut(
                id=a.id,
                requestId=a.request_id,
                filename=a.filename,
                contentType=a.content_type,
                sizeBytes=a.size_bytes,
                dataUrl=a.data_url,
                createdAt=a.created_at
            )
            for a in attachments_list
        ]
    
    return RequestOut(
        id=request.id,
        ticketNumber=request.ticket_number,
        title=request.title,
        description=request.description,
        categoryId=request.category_id,
        categoryName=category_name,
        subCategoryId=request.sub_category_id,
        subCategoryName=sub_category_name,
        priority=request.priority,
        status=request.status,
        requesterId=request.requester_id,
        requesterName=requester_name,
        assigneeId=request.assignee_id,
        assigneeName=assignee_name,
        dueDate=request.due_date,
        createdAt=request.created_at,
        updatedAt=request.updated_at,
        resolvedAt=request.resolved_at,
        slaStatus=sla_status,
        slaBreachAt=sla_breach_at,
        commentCount=comment_count,
        attachmentCount=len(attachments_list),
        attachments=attachments_out
    )


@router.get("", response_model=PaginatedRequests)
async def list_requests(
    pagination: PaginationParams = Depends(get_pagination),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    categoryId: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    assigneeId: Optional[str] = Query(None),
    myOnly: bool = Query(False),
    startDate: Optional[str] = Query(None),
    endDate: Optional[str] = Query(None),
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> PaginatedRequests:
    """List requests with filtering and pagination."""
    requests = list(store.requests.values())
    
    # Filter by myOnly (requester's own requests)
    if myOnly:
        requests = [r for r in requests if r.requester_id == user.id]
    
    # Filter by status
    if status:
        statuses = [s.strip() for s in status.split(",")]
        requests = [r for r in requests if r.status in statuses]
    
    # Filter by priority
    if priority:
        priorities = [p.strip() for p in priority.split(",")]
        requests = [r for r in requests if r.priority in priorities]
    
    # Filter by category
    if categoryId:
        requests = [r for r in requests if r.category_id == categoryId]
    
    # Filter by assignee
    if assigneeId:
        requests = [r for r in requests if r.assignee_id == assigneeId]
    
    # Filter by search (title or ticket number)
    if search:
        search_lower = search.lower()
        requests = [
            r for r in requests
            if search_lower in r.title.lower() or search_lower in r.ticket_number.lower()
        ]
    
    # Filter by date range
    if startDate:
        try:
            start = datetime.fromisoformat(startDate.replace("Z", "+00:00"))
            requests = [r for r in requests if r.created_at >= start]
        except ValueError:
            pass
    
    if endDate:
        try:
            end = datetime.fromisoformat(endDate.replace("Z", "+00:00"))
            requests = [r for r in requests if r.created_at <= end]
        except ValueError:
            pass
    
    # Sort
    sort_key = pagination.sort_by or "createdAt"
    reverse = pagination.sort_order == "desc"
    
    key_map = {
        "createdAt": lambda r: r.created_at,
        "updatedAt": lambda r: r.updated_at,
        "priority": lambda r: ["Low", "Medium", "High", "Critical"].index(r.priority),
        "status": lambda r: r.status,
        "title": lambda r: r.title.lower(),
        "ticketNumber": lambda r: r.ticket_number,
    }
    
    if sort_key in key_map:
        requests.sort(key=key_map[sort_key], reverse=reverse)
    else:
        requests.sort(key=lambda r: r.created_at, reverse=True)
    
    # Paginate
    total = len(requests)
    start_idx = (pagination.page - 1) * pagination.page_size
    end_idx = start_idx + pagination.page_size
    paginated = requests[start_idx:end_idx]
    
    total_pages = (total + pagination.page_size - 1) // pagination.page_size
    
    return PaginatedRequests(
        items=[request_to_out(r, store) for r in paginated],
        total=total,
        page=pagination.page,
        pageSize=pagination.page_size,
        totalPages=max(1, total_pages)
    )


@router.post("", response_model=RequestOut, status_code=201)
async def create_request(
    body: RequestCreate,
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> RequestOut:
    """Create a new service request."""
    # Validate category exists
    category = store.categories.get(body.categoryId)
    if not category or category.is_deleted:
        raise HTTPException(status_code=400, detail="Invalid category")
    
    # Validate subcategory exists
    if body.subCategoryId not in category.sub_categories:
        raise HTTPException(status_code=400, detail="Invalid subcategory")
    
    sub_category = category.sub_categories[body.subCategoryId]
    if sub_category.is_deleted:
        raise HTTPException(status_code=400, detail="Invalid subcategory")
    
    # Validate assignee if provided
    if body.assigneeId:
        assignee = store.users.get(body.assigneeId)
        if not assignee or assignee.role not in ("Agent", "Admin"):
            raise HTTPException(status_code=400, detail="Invalid assignee")
    
    # Generate ticket number
    store.ticket_counter += 1
    ticket_number = f"SRT-{store.ticket_counter:04d}"
    
    # Create request
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    request = Request(
        id=request_id,
        ticket_number=ticket_number,
        title=body.title,
        description=body.description,
        category_id=body.categoryId,
        sub_category_id=body.subCategoryId,
        priority=body.priority,
        status="Open",
        requester_id=user.id,
        assignee_id=body.assigneeId,
        due_date=body.dueDate,
        created_at=now,
        updated_at=now
    )
    store.requests[request_id] = request
    
    # Create attachments
    for attachment_data in body.attachments:
        attachment_id = str(uuid.uuid4())
        attachment = Attachment(
            id=attachment_id,
            request_id=request_id,
            filename=attachment_data.filename,
            content_type=attachment_data.contentType,
            size_bytes=attachment_data.sizeBytes,
            data_url=attachment_data.dataUrl,
            created_at=now
        )
        store.attachments[attachment_id] = attachment
    
    # Log activity
    append_activity_log(store, request_id, user.id, "CREATED")
    
    return request_to_out(request, store, include_attachments=True)


@router.get("/{request_id}", response_model=RequestOut)
async def get_request(
    request_id: str,
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> RequestOut:
    """Get a single request by ID."""
    request = store.requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    return request_to_out(request, store, include_attachments=True)


@router.patch("/{request_id}", response_model=RequestOut)
async def update_request(
    request_id: str,
    body: RequestPatch,
    user: User = Depends(require_roles("Agent", "Admin")),
    store: InMemoryStore = Depends(get_store)
) -> RequestOut:
    """Update a request (Agent/Admin only)."""
    request = store.requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    now = datetime.utcnow()
    
    # Update status
    if body.status is not None and body.status != request.status:
        old_status = request.status
        request.status = body.status
        request.updated_at = now
        
        # Set resolved_at if status is Resolved or Closed
        if body.status in ("Resolved", "Closed") and not request.resolved_at:
            request.resolved_at = now
        
        append_activity_log(
            store, request_id, user.id, "STATUS_CHANGED",
            old_value=old_status, new_value=body.status
        )
    
    # Update assignee
    if body.assigneeId is not None and body.assigneeId != request.assignee_id:
        # Validate assignee
        if body.assigneeId:
            assignee = store.users.get(body.assigneeId)
            if not assignee or assignee.role not in ("Agent", "Admin"):
                raise HTTPException(status_code=400, detail="Invalid assignee")
        
        old_assignee = request.assignee_id
        request.assignee_id = body.assigneeId
        request.updated_at = now
        
        append_activity_log(
            store, request_id, user.id, "ASSIGNED",
            old_value=old_assignee, new_value=body.assigneeId
        )
    
    # Update priority
    if body.priority is not None and body.priority != request.priority:
        old_priority = request.priority
        request.priority = body.priority
        request.updated_at = now
        
        append_activity_log(
            store, request_id, user.id, "PRIORITY_CHANGED",
            old_value=old_priority, new_value=body.priority
        )
    
    return request_to_out(request, store, include_attachments=True)


@router.get("/{request_id}/activity", response_model=list[ActivityLogEntryOut])
async def get_request_activity(
    request_id: str,
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> list[ActivityLogEntryOut]:
    """Get activity log for a request."""
    request = store.requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    activities = store.activity_log.get(request_id, [])
    
    # Sort by timestamp descending
    activities = sorted(activities, key=lambda a: a.timestamp, reverse=True)
    
    result = []
    for activity in activities:
        activity_user = store.users.get(activity.user_id)
        user_name = activity_user.name if activity_user else "[Unknown User]"
        
        result.append(ActivityLogEntryOut(
            id=activity.id,
            requestId=activity.request_id,
            userId=activity.user_id,
            userName=user_name,
            action=activity.action,
            oldValue=activity.old_value,
            newValue=activity.new_value,
            timestamp=activity.timestamp
        ))
    
    return result
