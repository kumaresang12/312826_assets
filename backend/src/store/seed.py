"""Seed data for the SRT application."""
import uuid
import random
from datetime import datetime, timedelta, date

from src.store.models import (
    User,
    Category,
    SubCategory,
    Request,
    Comment,
    ActivityLogEntry,
    SLARule,
    NotificationPrefs,
)


def generate_id() -> str:
    return str(uuid.uuid4())


def seed_data(store) -> None:
    """Populate the store with initial seed data."""
    
    # --- Users (5 total) ---
    users_data = [
        {"name": "John Smith", "email": "employee1@srt.dev", "password": "Password123!", "role": "Employee"},
        {"name": "Sarah Johnson", "email": "employee2@srt.dev", "password": "Password123!", "role": "Employee"},
        {"name": "Mike Wilson", "email": "agent1@srt.dev", "password": "Password123!", "role": "Agent"},
        {"name": "Lisa Chen", "email": "agent2@srt.dev", "password": "Password123!", "role": "Agent"},
        {"name": "Admin User", "email": "admin@srt.dev", "password": "Admin123!", "role": "Admin"},
    ]
    
    user_ids = []
    employee_ids = []
    agent_ids = []
    admin_ids = []
    
    for user_data in users_data:
        user_id = generate_id()
        user_ids.append(user_id)
        
        user = User(
            id=user_id,
            name=user_data["name"],
            email=user_data["email"],
            password=user_data["password"],
            role=user_data["role"],
        )
        store.users[user_id] = user
        
        # Create notification prefs for each user
        store.notification_prefs[user_id] = NotificationPrefs(user_id=user_id)
        
        if user_data["role"] == "Employee":
            employee_ids.append(user_id)
        elif user_data["role"] == "Agent":
            agent_ids.append(user_id)
        else:
            admin_ids.append(user_id)
    
    # --- Categories (6 total with 3 subcategories each) ---
    categories_data = [
        {
            "name": "IT Hardware",
            "description": "Hardware-related issues and requests",
            "subs": ["Laptop/Desktop", "Monitor/Display", "Peripherals"]
        },
        {
            "name": "IT Software",
            "description": "Software installation and issues",
            "subs": ["Installation", "License Request", "Bug Report"]
        },
        {
            "name": "Facilities",
            "description": "Office and building maintenance",
            "subs": ["HVAC", "Electrical", "Cleaning"]
        },
        {
            "name": "HR",
            "description": "Human resources requests",
            "subs": ["Benefits", "Time Off", "Onboarding"]
        },
        {
            "name": "Finance",
            "description": "Financial and expense requests",
            "subs": ["Expense Reimbursement", "Budget Request", "Invoice Query"]
        },
        {
            "name": "Security",
            "description": "Security and access control",
            "subs": ["Access Request", "Badge Issue", "Incident Report"]
        },
    ]
    
    category_ids = []
    category_sub_map = {}  # category_id -> [sub_category_ids]
    
    for cat_data in categories_data:
        cat_id = generate_id()
        category_ids.append(cat_id)
        
        category = Category(
            id=cat_id,
            name=cat_data["name"],
            description=cat_data["description"],
        )
        
        sub_ids = []
        for sub_name in cat_data["subs"]:
            sub_id = generate_id()
            sub_ids.append(sub_id)
            category.sub_categories[sub_id] = SubCategory(
                id=sub_id,
                category_id=cat_id,
                name=sub_name,
            )
        
        store.categories[cat_id] = category
        category_sub_map[cat_id] = sub_ids
    
    # --- SLA Rules (10 total - Critical and High for all 6 categories) ---
    priorities_for_sla = ["Critical", "High"]
    
    for cat_id in category_ids[:5]:  # First 5 categories get SLA rules
        for priority in priorities_for_sla:
            rule_id = generate_id()
            
            if priority == "Critical":
                response_hours = 4.0
                resolution_hours = 8.0
            else:  # High
                response_hours = 8.0
                resolution_hours = 24.0
            
            rule = SLARule(
                id=rule_id,
                category_id=cat_id,
                priority=priority,
                response_time_hours=response_hours,
                resolution_time_hours=resolution_hours,
            )
            store.sla_rules[rule_id] = rule
    
    # --- Requests (50 total) ---
    statuses = ["Open", "In Progress", "Pending", "Resolved", "Closed"]
    priorities = ["Low", "Medium", "High", "Critical"]
    
    request_titles = [
        "Laptop not turning on",
        "Need new monitor",
        "Software installation request",
        "Office AC not working",
        "Expense reimbursement pending",
        "Access badge not working",
        "VPN connection issues",
        "Printer not printing",
        "Email not syncing",
        "New employee onboarding",
        "Budget approval needed",
        "Security incident report",
        "License renewal request",
        "Keyboard replacement",
        "Meeting room booking issue",
        "Network connectivity problem",
        "Password reset request",
        "Software update required",
        "Office lighting issue",
        "Time off request query",
    ]
    
    now = datetime.utcnow()
    
    for i in range(50):
        request_id = generate_id()
        store.ticket_counter += 1
        ticket_number = f"SRT-{store.ticket_counter:04d}"
        
        # Spread creation dates over last 90 days
        days_ago = random.randint(0, 90)
        created_at = now - timedelta(days=days_ago, hours=random.randint(0, 23))
        
        status = random.choice(statuses)
        priority = random.choice(priorities)
        cat_id = random.choice(category_ids)
        sub_id = random.choice(category_sub_map[cat_id])
        
        # Requester is always an employee
        requester_id = random.choice(employee_ids)
        
        # Assignee for non-open requests
        assignee_id = None
        if status != "Open":
            assignee_id = random.choice(agent_ids)
        
        # Resolved/Closed requests get resolved_at
        resolved_at = None
        if status in ("Resolved", "Closed"):
            resolved_at = created_at + timedelta(hours=random.randint(2, 72))
        
        # Due date for some requests
        due_date = None
        if random.random() > 0.4:
            due_date = (created_at + timedelta(days=random.randint(1, 14))).date()
        
        request = Request(
            id=request_id,
            ticket_number=ticket_number,
            title=random.choice(request_titles) + f" #{i+1}",
            description=f"This is a detailed description for request #{i+1}. The issue needs attention and resolution. Please review and take appropriate action.",
            category_id=cat_id,
            sub_category_id=sub_id,
            priority=priority,
            status=status,
            requester_id=requester_id,
            assignee_id=assignee_id,
            due_date=due_date,
            created_at=created_at,
            updated_at=created_at + timedelta(hours=random.randint(0, 24)),
            resolved_at=resolved_at,
        )
        store.requests[request_id] = request
        
        # Create activity log for CREATED
        activity_id = generate_id()
        activity = ActivityLogEntry(
            id=activity_id,
            request_id=request_id,
            user_id=requester_id,
            action="CREATED",
            timestamp=created_at,
        )
        
        if request_id not in store.activity_log:
            store.activity_log[request_id] = []
        store.activity_log[request_id].append(activity)
        
        # Add status change activity for resolved/closed
        if status in ("Resolved", "Closed") and assignee_id:
            status_activity = ActivityLogEntry(
                id=generate_id(),
                request_id=request_id,
                user_id=assignee_id,
                action="STATUS_CHANGED",
                old_value="Open",
                new_value=status,
                timestamp=resolved_at or created_at,
            )
            store.activity_log[request_id].append(status_activity)
    
    # --- Comments (150 total, ~3 per request) ---
    comment_bodies = [
        "I'm looking into this issue now.",
        "Can you provide more details?",
        "This has been escalated to the senior team.",
        "The issue has been identified and we're working on a fix.",
        "Please check if the problem persists.",
        "Thanks for your patience. This should be resolved soon.",
        "I've updated the status. Let me know if you need anything else.",
        "This requires additional approval from management.",
        "The hardware has been ordered and should arrive next week.",
        "Could you try restarting your device?",
    ]
    
    internal_comment_bodies = [
        "[Internal] Waiting for vendor response.",
        "[Internal] This is a known issue - patch coming soon.",
        "[Internal] Need to check with IT infrastructure team.",
        "[Internal] Customer has been unresponsive.",
        "[Internal] Escalated per SLA policy.",
    ]
    
    request_ids = list(store.requests.keys())
    
    for i in range(150):
        comment_id = generate_id()
        request_id = random.choice(request_ids)
        request = store.requests[request_id]
        
        # Author can be requester, agent, or admin
        is_internal = random.random() < 0.3
        
        if is_internal:
            # Internal comments only from agents/admins
            author_id = random.choice(agent_ids + admin_ids)
            body = random.choice(internal_comment_bodies)
        else:
            author_id = random.choice([request.requester_id] + agent_ids)
            body = random.choice(comment_bodies)
        
        comment_time = request.created_at + timedelta(hours=random.randint(1, 48))
        
        comment = Comment(
            id=comment_id,
            request_id=request_id,
            author_id=author_id,
            body=body,
            is_internal=is_internal,
            created_at=comment_time,
            updated_at=comment_time,
        )
        store.comments[comment_id] = comment


# Auto-seed on import
from src.store.store import store as _store
seed_data(_store)
