"""In-memory store and CRUD operations for Service Desk."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    ActivityLog,
    Agent,
    Attachment,
    Category,
    Comment,
    GeneralSettings,
    Notification,
    Priority,
    RequestStatus,
    ServiceRequest,
    SLARule,
    SLAStatus,
    SubCategory,
    User,
    UserRole,
)

# In-memory data store
_store: dict = {
    "users": {},
    "requests": {},
    "categories": {},
    "agents": {},
    "sla_rules": {},
    "notifications": {},
    "settings": None,
}


def _generate_id() -> str:
    """Generate a unique ID."""
    return str(uuid.uuid4())


def _generate_request_id() -> str:
    """Generate a request ID in format REQ-YYYY-NNN."""
    year = datetime.now().year
    count = len(_store["requests"]) + 1
    return f"REQ-{year}-{count:03d}"


# User operations
def get_user_by_email(email: str) -> Optional[User]:
    """Get user by email."""
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


def get_user_by_id(user_id: str) -> Optional[User]:
    """Get user by ID."""
    return _store["users"].get(user_id)


def get_all_users() -> list[User]:
    """Get all users."""
    return list(_store["users"].values())


def get_users_by_role(role: UserRole) -> list[User]:
    """Get users by role."""
    return [u for u in _store["users"].values() if u.role == role]


def create_user(email: str, password: str, name: str, role: UserRole) -> User:
    """Create a new user."""
    user_id = _generate_id()
    user = User(
        id=user_id,
        email=email,
        name=name,
        role=role,
        created_at=datetime.now(),
    )
    _store["users"][user_id] = user
    # Store password separately (not in User model)
    if "passwords" not in _store:
        _store["passwords"] = {}
    _store["passwords"][email] = password
    return user


def verify_user_password(email: str, password: str) -> bool:
    """Verify user password."""
    if "passwords" not in _store:
        return False
    return _store["passwords"].get(email) == password


def delete_user(user_id: str) -> bool:
    """Delete a user."""
    if user_id in _store["users"]:
        user = _store["users"][user_id]
        if "passwords" in _store and user.email in _store["passwords"]:
            del _store["passwords"][user.email]
        del _store["users"][user_id]
        return True
    return False


# Agent operations
def get_agent_by_id(agent_id: str) -> Optional[Agent]:
    """Get agent by ID."""
    return _store["agents"].get(agent_id)


def get_all_agents() -> list[Agent]:
    """Get all agents."""
    return list(_store["agents"].values())


def create_agent(user: User) -> Agent:
    """Create an agent from a user."""
    agent_id = _generate_id()
    agent = Agent(
        id=agent_id,
        user_id=user.id,
        name=user.name,
        email=user.email,
        assigned_requests=0,
        resolved_requests=0,
    )
    _store["agents"][agent_id] = agent
    return agent


# Category operations
def get_category_by_id(category_id: str) -> Optional[Category]:
    """Get category by ID."""
    return _store["categories"].get(category_id)


def get_category_by_name(name: str) -> Optional[Category]:
    """Get category by name."""
    for cat in _store["categories"].values():
        if cat.name == name:
            return cat
    return None


def get_all_categories() -> list[Category]:
    """Get all categories."""
    return list(_store["categories"].values())


def create_category(name: str, sub_categories: list[str]) -> Category:
    """Create a new category."""
    cat_id = _generate_id()
    subs = [SubCategory(id=_generate_id(), name=s) for s in sub_categories]
    category = Category(id=cat_id, name=name, sub_categories=subs)
    _store["categories"][cat_id] = category
    return category


def update_category(
    category_id: str, name: Optional[str] = None, sub_categories: Optional[list[str]] = None
) -> Optional[Category]:
    """Update a category."""
    cat = _store["categories"].get(category_id)
    if not cat:
        return None
    if name:
        cat = Category(
            id=cat.id,
            name=name,
            sub_categories=cat.sub_categories,
        )
    if sub_categories is not None:
        subs = [SubCategory(id=_generate_id(), name=s) for s in sub_categories]
        cat = Category(id=cat.id, name=cat.name, sub_categories=subs)
    _store["categories"][category_id] = cat
    return cat


def delete_category(category_id: str) -> bool:
    """Delete a category."""
    if category_id in _store["categories"]:
        del _store["categories"][category_id]
        return True
    return False


# Request operations
def get_request_by_id(request_id: str) -> Optional[ServiceRequest]:
    """Get request by ID."""
    return _store["requests"].get(request_id)


def get_all_requests() -> list[ServiceRequest]:
    """Get all requests."""
    return list(_store["requests"].values())


def get_requests_by_requester(requester_id: str) -> list[ServiceRequest]:
    """Get requests by requester ID."""
    return [r for r in _store["requests"].values() if r.requester_id == requester_id]


def get_requests_by_assignee(assignee_id: str) -> list[ServiceRequest]:
    """Get requests by assignee ID."""
    return [r for r in _store["requests"].values() if r.assignee_id == assignee_id]


def create_request(
    title: str,
    description: str,
    category: str,
    sub_category: str,
    priority: Priority,
    requester_id: str,
    requester_name: str,
    due_date: Optional[datetime] = None,
    assignee_id: Optional[str] = None,
) -> ServiceRequest:
    """Create a new service request."""
    request_id = _generate_request_id()
    now = datetime.now()
    
    assignee_name = None
    if assignee_id:
        agent = get_agent_by_id(assignee_id)
        if agent:
            assignee_name = agent.name
    
    # Create initial activity log
    activity = ActivityLog(
        id=_generate_id(),
        request_id=request_id,
        action="created",
        description=f"Request created by {requester_name}",
        user_id=requester_id,
        user_name=requester_name,
        created_at=now,
    )
    
    request = ServiceRequest(
        id=request_id,
        title=title,
        description=description,
        category=category,
        sub_category=sub_category,
        priority=priority,
        status=RequestStatus.NEW,
        requester_id=requester_id,
        requester_name=requester_name,
        assignee_id=assignee_id,
        assignee_name=assignee_name,
        due_date=due_date,
        sla_status=SLAStatus.ON_TRACK,
        created_at=now,
        updated_at=now,
        attachments=[],
        comments=[],
        activity_log=[activity],
    )
    
    _store["requests"][request_id] = request
    
    # Update agent stats
    if assignee_id:
        agent = get_agent_by_id(assignee_id)
        if agent:
            _store["agents"][assignee_id] = Agent(
                id=agent.id,
                user_id=agent.user_id,
                name=agent.name,
                email=agent.email,
                assigned_requests=agent.assigned_requests + 1,
                resolved_requests=agent.resolved_requests,
            )
    
    return request


def update_request(
    request_id: str,
    user_id: str,
    user_name: str,
    **updates,
) -> Optional[ServiceRequest]:
    """Update a service request."""
    req = _store["requests"].get(request_id)
    if not req:
        return None
    
    now = datetime.now()
    activities = list(req.activity_log)
    
    # Track status changes
    if "status" in updates and updates["status"] and updates["status"] != req.status:
        old_status = req.status
        new_status = updates["status"]
        activities.append(ActivityLog(
            id=_generate_id(),
            request_id=request_id,
            action="status_change",
            description=f'Status changed from "{old_status.value}" to "{new_status.value}" by {user_name}',
            user_id=user_id,
            user_name=user_name,
            created_at=now,
        ))
        
        # Update agent resolved count
        if new_status == RequestStatus.RESOLVED and req.assignee_id:
            agent = get_agent_by_id(req.assignee_id)
            if agent:
                _store["agents"][req.assignee_id] = Agent(
                    id=agent.id,
                    user_id=agent.user_id,
                    name=agent.name,
                    email=agent.email,
                    assigned_requests=agent.assigned_requests,
                    resolved_requests=agent.resolved_requests + 1,
                )
    
    # Track assignee changes
    if "assignee_id" in updates and updates["assignee_id"] != req.assignee_id:
        new_assignee_id = updates["assignee_id"]
        new_assignee_name = None
        if new_assignee_id:
            agent = get_agent_by_id(new_assignee_id)
            if agent:
                new_assignee_name = agent.name
                # Update new agent assigned count
                _store["agents"][new_assignee_id] = Agent(
                    id=agent.id,
                    user_id=agent.user_id,
                    name=agent.name,
                    email=agent.email,
                    assigned_requests=agent.assigned_requests + 1,
                    resolved_requests=agent.resolved_requests,
                )
        updates["assignee_name"] = new_assignee_name
        activities.append(ActivityLog(
            id=_generate_id(),
            request_id=request_id,
            action="assignment",
            description=f'Assigned to {new_assignee_name or "Unassigned"} by {user_name}',
            user_id=user_id,
            user_name=user_name,
            created_at=now,
        ))
    
    # Track priority changes
    if "priority" in updates and updates["priority"] and updates["priority"] != req.priority:
        activities.append(ActivityLog(
            id=_generate_id(),
            request_id=request_id,
            action="priority_change",
            description=f'Priority changed from "{req.priority.value}" to "{updates["priority"].value}" by {user_name}',
            user_id=user_id,
            user_name=user_name,
            created_at=now,
        ))
    
    # Build updated request
    updated = ServiceRequest(
        id=req.id,
        title=updates.get("title") or req.title,
        description=updates.get("description") or req.description,
        category=updates.get("category") or req.category,
        sub_category=updates.get("sub_category") or req.sub_category,
        priority=updates.get("priority") or req.priority,
        status=updates.get("status") or req.status,
        requester_id=req.requester_id,
        requester_name=req.requester_name,
        assignee_id=updates.get("assignee_id", req.assignee_id),
        assignee_name=updates.get("assignee_name", req.assignee_name),
        due_date=updates.get("due_date", req.due_date),
        sla_status=req.sla_status,
        created_at=req.created_at,
        updated_at=now,
        attachments=req.attachments,
        comments=req.comments,
        activity_log=activities,
    )
    
    _store["requests"][request_id] = updated
    return updated


def delete_request(request_id: str) -> bool:
    """Delete a request."""
    if request_id in _store["requests"]:
        del _store["requests"][request_id]
        return True
    return False


def bulk_update_status(
    request_ids: list[str], status: RequestStatus, user_id: str, user_name: str
) -> list[ServiceRequest]:
    """Bulk update request status."""
    updated = []
    for rid in request_ids:
        result = update_request(rid, user_id, user_name, status=status)
        if result:
            updated.append(result)
    return updated


def bulk_assign(
    request_ids: list[str], assignee_id: str, user_id: str, user_name: str
) -> list[ServiceRequest]:
    """Bulk assign requests."""
    updated = []
    for rid in request_ids:
        result = update_request(rid, user_id, user_name, assignee_id=assignee_id)
        if result:
            updated.append(result)
    return updated


# Comment operations
def add_comment(
    request_id: str,
    author_id: str,
    author_name: str,
    content: str,
    is_internal: bool = False,
) -> Optional[Comment]:
    """Add a comment to a request."""
    req = _store["requests"].get(request_id)
    if not req:
        return None
    
    now = datetime.now()
    comment = Comment(
        id=_generate_id(),
        request_id=request_id,
        author_id=author_id,
        author_name=author_name,
        content=content,
        is_internal=is_internal,
        created_at=now,
        attachments=[],
    )
    
    # Add to activity log
    activity = ActivityLog(
        id=_generate_id(),
        request_id=request_id,
        action="comment",
        description=f"{'Internal note' if is_internal else 'Comment'} added by {author_name}",
        user_id=author_id,
        user_name=author_name,
        created_at=now,
    )
    
    updated = ServiceRequest(
        id=req.id,
        title=req.title,
        description=req.description,
        category=req.category,
        sub_category=req.sub_category,
        priority=req.priority,
        status=req.status,
        requester_id=req.requester_id,
        requester_name=req.requester_name,
        assignee_id=req.assignee_id,
        assignee_name=req.assignee_name,
        due_date=req.due_date,
        sla_status=req.sla_status,
        created_at=req.created_at,
        updated_at=now,
        attachments=req.attachments,
        comments=req.comments + [comment],
        activity_log=req.activity_log + [activity],
    )
    
    _store["requests"][request_id] = updated
    return comment


def get_comments(request_id: str, include_internal: bool = True) -> list[Comment]:
    """Get comments for a request."""
    req = _store["requests"].get(request_id)
    if not req:
        return []
    if include_internal:
        return req.comments
    return [c for c in req.comments if not c.is_internal]


# SLA operations
def get_all_sla_rules() -> list[SLARule]:
    """Get all SLA rules."""
    return list(_store["sla_rules"].values())


def create_sla_rule(priority: Priority, response_time: int, resolution_time: int) -> SLARule:
    """Create an SLA rule."""
    rule_id = _generate_id()
    rule = SLARule(
        id=rule_id,
        priority=priority,
        response_time_hours=response_time,
        resolution_time_hours=resolution_time,
    )
    _store["sla_rules"][rule_id] = rule
    return rule


def update_sla_rule(rule_id: str, response_time: int, resolution_time: int) -> Optional[SLARule]:
    """Update an SLA rule."""
    rule = _store["sla_rules"].get(rule_id)
    if not rule:
        return None
    updated = SLARule(
        id=rule.id,
        priority=rule.priority,
        response_time_hours=response_time,
        resolution_time_hours=resolution_time,
    )
    _store["sla_rules"][rule_id] = updated
    return updated


# Notification operations
def get_notifications(user_id: str) -> list[Notification]:
    """Get notifications for a user."""
    return [n for n in _store["notifications"].values() if n.user_id == user_id]


def create_notification(
    user_id: str, title: str, message: str, link: Optional[str] = None
) -> Notification:
    """Create a notification."""
    notif_id = _generate_id()
    notif = Notification(
        id=notif_id,
        user_id=user_id,
        title=title,
        message=message,
        is_read=False,
        created_at=datetime.now(),
        link=link,
    )
    _store["notifications"][notif_id] = notif
    return notif


def mark_notification_read(notification_id: str) -> bool:
    """Mark a notification as read."""
    notif = _store["notifications"].get(notification_id)
    if not notif:
        return False
    _store["notifications"][notification_id] = Notification(
        id=notif.id,
        user_id=notif.user_id,
        title=notif.title,
        message=notif.message,
        is_read=True,
        created_at=notif.created_at,
        link=notif.link,
    )
    return True


# Settings operations
def get_settings() -> GeneralSettings:
    """Get general settings."""
    if _store["settings"] is None:
        _store["settings"] = GeneralSettings(
            company_name="Service Desk",
            support_email="support@company.com",
            auto_assign_enabled=True,
            max_attachment_size_mb=10,
        )
    return _store["settings"]


def update_settings(
    company_name: Optional[str] = None,
    support_email: Optional[str] = None,
    auto_assign_enabled: Optional[bool] = None,
    max_attachment_size_mb: Optional[int] = None,
) -> GeneralSettings:
    """Update general settings."""
    current = get_settings()
    _store["settings"] = GeneralSettings(
        company_name=company_name or current.company_name,
        support_email=support_email or current.support_email,
        auto_assign_enabled=auto_assign_enabled if auto_assign_enabled is not None else current.auto_assign_enabled,
        max_attachment_size_mb=max_attachment_size_mb or current.max_attachment_size_mb,
    )
    return _store["settings"]


# Seed data
def _seed():
    """Seed initial data."""
    if _store["users"]:
        return  # Already seeded
    
    # Create employees
    emp1 = create_user("john.doe@company.com", "password123", "John Doe", UserRole.EMPLOYEE)
    emp2 = create_user("jane.smith@company.com", "password123", "Jane Smith", UserRole.EMPLOYEE)
    emp3 = create_user("bob.wilson@company.com", "password123", "Bob Wilson", UserRole.EMPLOYEE)
    emp4 = create_user("alice.brown@company.com", "password123", "Alice Brown", UserRole.EMPLOYEE)
    emp5 = create_user("charlie.davis@company.com", "password123", "Charlie Davis", UserRole.EMPLOYEE)
    
    # Create agents
    agent1_user = create_user("mike.agent@company.com", "password123", "Mike Agent", UserRole.AGENT)
    agent2_user = create_user("sarah.support@company.com", "password123", "Sarah Support", UserRole.AGENT)
    agent1 = create_agent(agent1_user)
    agent2 = create_agent(agent2_user)
    
    # Create admin
    create_user("admin@company.com", "admin123", "System Admin", UserRole.ADMIN)
    
    # Create categories
    create_category("IT Support", ["Hardware", "Software", "Network", "Email", "Account Access"])
    create_category("HR Services", ["Onboarding", "Benefits", "Payroll", "Leave Request", "Policy Question"])
    create_category("Facilities", ["Maintenance", "Cleaning", "Security", "Parking", "Room Booking"])
    create_category("Finance", ["Expense Report", "Invoice Query", "Budget Request", "Payment Issue"])
    create_category("General", ["Information Request", "Feedback", "Other"])
    
    # Create SLA rules
    create_sla_rule(Priority.CRITICAL, 1, 4)
    create_sla_rule(Priority.HIGH, 4, 24)
    create_sla_rule(Priority.MEDIUM, 8, 48)
    create_sla_rule(Priority.LOW, 24, 72)
    
    # Create sample requests
    now = datetime.now()
    
    # Request 1
    req1 = create_request(
        title="Email not syncing on mobile",
        description="My work email stopped syncing on my mobile device since yesterday morning. I've tried restarting the phone and re-adding the account but it keeps asking for credentials and then fails.",
        category="IT Support",
        sub_category="Email",
        priority=Priority.HIGH,
        requester_id=emp1.id,
        requester_name=emp1.name,
        due_date=now + timedelta(days=1),
        assignee_id=agent1.id,
    )
    update_request(req1.id, agent1_user.id, agent1_user.name, status=RequestStatus.IN_PROGRESS)
    add_comment(req1.id, agent1_user.id, agent1_user.name, "I've reset the email sync settings on the server. Please try syncing again and let me know if the issue persists.", False)
    
    # Request 2
    req2 = create_request(
        title="Request for new laptop",
        description="My current laptop is 5 years old and running very slowly. I need a new laptop to improve my productivity. Preferably a MacBook Pro or Dell XPS.",
        category="IT Support",
        sub_category="Hardware",
        priority=Priority.MEDIUM,
        requester_id=emp2.id,
        requester_name=emp2.name,
        due_date=now + timedelta(days=7),
        assignee_id=agent2.id,
    )
    update_request(req2.id, agent2_user.id, agent2_user.name, status=RequestStatus.IN_PROGRESS)
    add_comment(req2.id, agent2_user.id, agent2_user.name, "I've submitted the hardware request to procurement. Expected delivery is within 5-7 business days.", False)
    add_comment(req2.id, agent2_user.id, agent2_user.name, "Budget approved by manager", True)
    
    # Request 3
    req3 = create_request(
        title="Office chair replacement needed",
        description="The hydraulic lift on my office chair is broken - it keeps sinking down. This is causing back pain and I need a replacement.",
        category="Facilities",
        sub_category="Maintenance",
        priority=Priority.LOW,
        requester_id=emp3.id,
        requester_name=emp3.name,
    )
    
    # Request 4
    req4 = create_request(
        title="VPN connection issues",
        description="Cannot connect to the company VPN from home. Getting 'Connection timed out' error. This is blocking me from accessing internal resources.",
        category="IT Support",
        sub_category="Network",
        priority=Priority.CRITICAL,
        requester_id=emp4.id,
        requester_name=emp4.name,
        due_date=now - timedelta(hours=2),
        assignee_id=agent1.id,
    )
    update_request(req4.id, agent1_user.id, agent1_user.name, status=RequestStatus.IN_PROGRESS)
    # Mark as breached due to past due date
    _store["requests"][req4.id] = ServiceRequest(
        **{**_store["requests"][req4.id].model_dump(), "sla_status": SLAStatus.BREACHED}
    )
    
    # Request 5
    req5 = create_request(
        title="Update direct deposit information",
        description="I need to update my direct deposit bank account information for payroll. Please let me know what forms are required.",
        category="HR Services",
        sub_category="Payroll",
        priority=Priority.MEDIUM,
        requester_id=emp5.id,
        requester_name=emp5.name,
        assignee_id=agent2.id,
    )
    update_request(req5.id, agent2_user.id, agent2_user.name, status=RequestStatus.RESOLVED)
    add_comment(req5.id, agent2_user.id, agent2_user.name, "Your direct deposit information has been updated. The changes will take effect from next payroll cycle.", False)
    
    # Request 6
    req6 = create_request(
        title="Printer not working on 3rd floor",
        description="The main printer on the 3rd floor is showing an error message and not printing. Multiple people are affected.",
        category="IT Support",
        sub_category="Hardware",
        priority=Priority.HIGH,
        requester_id=emp1.id,
        requester_name=emp1.name,
        assignee_id=agent1.id,
    )
    update_request(req6.id, agent1_user.id, agent1_user.name, status=RequestStatus.PENDING)
    add_comment(req6.id, agent1_user.id, agent1_user.name, "Waiting for replacement toner cartridge to arrive. Expected tomorrow.", False)
    
    # Request 7
    req7 = create_request(
        title="Need access to SharePoint site",
        description="I need access to the Marketing team's SharePoint site to collaborate on the upcoming campaign.",
        category="IT Support",
        sub_category="Account Access",
        priority=Priority.MEDIUM,
        requester_id=emp2.id,
        requester_name=emp2.name,
        assignee_id=agent2.id,
    )
    update_request(req7.id, agent2_user.id, agent2_user.name, status=RequestStatus.RESOLVED)
    update_request(req7.id, agent2_user.id, agent2_user.name, status=RequestStatus.CLOSED)
    
    # Request 8
    req8 = create_request(
        title="Request for parking pass",
        description="I recently moved closer to the office and would like to apply for a monthly parking pass.",
        category="Facilities",
        sub_category="Parking",
        priority=Priority.LOW,
        requester_id=emp3.id,
        requester_name=emp3.name,
    )
    
    # Request 9
    req9 = create_request(
        title="Software installation - Adobe Creative Suite",
        description="I need Adobe Creative Suite installed on my workstation for the new design project I've been assigned to.",
        category="IT Support",
        sub_category="Software",
        priority=Priority.MEDIUM,
        requester_id=emp4.id,
        requester_name=emp4.name,
        assignee_id=agent1.id,
    )
    
    # Request 10
    req10 = create_request(
        title="Expense report query",
        description="I submitted an expense report two weeks ago (EXP-2024-123) but haven't received reimbursement yet. Please check the status.",
        category="Finance",
        sub_category="Expense Report",
        priority=Priority.MEDIUM,
        requester_id=emp5.id,
        requester_name=emp5.name,
    )
    _store["requests"][req10.id] = ServiceRequest(
        **{**_store["requests"][req10.id].model_dump(), "sla_status": SLAStatus.AT_RISK}
    )
    
    # Create some notifications
    create_notification(emp1.id, "Request Updated", "Your request REQ-2024-001 has been updated", f"/requests/{req1.id}")
    create_notification(emp1.id, "Comment Added", "Mike Agent commented on your request", f"/requests/{req1.id}")
    create_notification(agent1_user.id, "New Assignment", "You have been assigned a new request", f"/requests/{req4.id}")


# Run seed on module load
_seed()
