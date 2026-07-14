from datetime import datetime, timedelta
from . import core

def _seed():
    if core._store["users"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Tenant
    core._store["tenants"]["tenant-001"] = {"id": "tenant-001", "name": "Accenture", "created_at": now, "updated_at": now}
    
    # User
    core._store["users"]["user-001"] = {"id": "user-001", "tenant_id": "tenant-001", "email": "matthew.hogger@accenture.com", "display_name": "Matthew Hogger", "role": "Solution Architect", "avatar_url": None, "created_at": now}
    
    # Clients
    clients = [
        {"id": "client-001", "tenant_id": "tenant-001", "name": "Blue Wave", "created_at": now, "updated_at": now},
        {"id": "client-002", "tenant_id": "tenant-001", "name": "Apex Global", "created_at": now, "updated_at": now},
        {"id": "client-003", "tenant_id": "tenant-001", "name": "Meridian Corp", "created_at": now, "updated_at": now},
    ]
    for c in clients:
        core._store["clients"][c["id"]] = c
    
    # Projects
    projects = [
        {"id": "proj-001", "client_id": "client-001", "name": "Technology Reinvention", "description": "Digital transformation initiative", "status": "ACTIVE", "created_at": now, "updated_at": now},
        {"id": "proj-002", "client_id": "client-001", "name": "SAP S/4HANA Enhancement", "description": "SAP system upgrade", "status": "ACTIVE", "created_at": now, "updated_at": now},
        {"id": "proj-003", "client_id": "client-002", "name": "SAP S/4HANA Optimization", "description": "Performance optimization", "status": "ACTIVE", "created_at": now, "updated_at": now},
        {"id": "proj-004", "client_id": "client-002", "name": "SAP S/4HANA Future", "description": "Future planning", "status": "ACTIVE", "created_at": now, "updated_at": now},
        {"id": "proj-005", "client_id": "client-003", "name": "SAP S/4HANA Maintenance", "description": "Ongoing maintenance", "status": "ACTIVE", "created_at": now, "updated_at": now},
    ]
    for p in projects:
        core._store["projects"][p["id"]] = p
    
    # Steps
    steps = [
        {"id": "step-001", "project_id": "proj-001", "name": "Profile and Insights", "phase": "Discovery", "sequence_order": 1, "created_at": now},
        {"id": "step-002", "project_id": "proj-001", "name": "Strategy Development", "phase": "Planning", "sequence_order": 2, "created_at": now},
        {"id": "step-003", "project_id": "proj-002", "name": "Feedback Phase / Analysis", "phase": "Analysis", "sequence_order": 1, "created_at": now},
        {"id": "step-004", "project_id": "proj-002", "name": "Implementation Review", "phase": "Review", "sequence_order": 2, "created_at": now},
        {"id": "step-005", "project_id": "proj-003", "name": "Post-Implementation / Review", "phase": "Review", "sequence_order": 1, "created_at": now},
        {"id": "step-006", "project_id": "proj-003", "name": "Performance Testing", "phase": "Testing", "sequence_order": 2, "created_at": now},
        {"id": "step-007", "project_id": "proj-004", "name": "Strategic Phase / Future Planning", "phase": "Planning", "sequence_order": 1, "created_at": now},
        {"id": "step-008", "project_id": "proj-005", "name": "Maintenance Phase / Updates", "phase": "Maintenance", "sequence_order": 1, "created_at": now},
        {"id": "step-009", "project_id": "proj-005", "name": "Security Patching", "phase": "Security", "sequence_order": 2, "created_at": now},
    ]
    for s in steps:
        core._store["steps"][s["id"]] = s
    
    # Tasks (15 tasks as shown in Figma)
    tasks = [
        {"id": "task-001", "step_id": "step-001", "assignee_id": "user-001", "name": "Review", "status": "PENDING", "due_date": now + timedelta(days=7), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-002", "step_id": "step-001", "assignee_id": "user-001", "name": "Approval", "status": "COMPLETED", "due_date": now - timedelta(days=1), "completed_at": now - timedelta(hours=2), "completed_by": "user-001", "assigned_at": now - timedelta(days=3), "created_at": now - timedelta(days=3), "updated_at": now - timedelta(hours=2)},
        {"id": "task-003", "step_id": "step-002", "assignee_id": "user-001", "name": "Input Required", "status": "INPUT_REQUIRED", "due_date": now + timedelta(days=5), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-004", "step_id": "step-003", "assignee_id": "user-001", "name": "Approval", "status": "COMPLETED", "due_date": now - timedelta(days=2), "completed_at": now - timedelta(days=1), "completed_by": "user-001", "assigned_at": now - timedelta(days=5), "created_at": now - timedelta(days=5), "updated_at": now - timedelta(days=1)},
        {"id": "task-005", "step_id": "step-004", "assignee_id": "user-001", "name": "Review", "status": "IN_REVIEW", "due_date": now + timedelta(days=3), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-006", "step_id": "step-005", "assignee_id": "user-001", "name": "Input Required", "status": "INPUT_REQUIRED", "due_date": now + timedelta(days=4), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-007", "step_id": "step-006", "assignee_id": "user-001", "name": "Review", "status": "PENDING", "due_date": now + timedelta(days=6), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-008", "step_id": "step-007", "assignee_id": "user-001", "name": "Input Required", "status": "INPUT_REQUIRED", "due_date": now + timedelta(days=10), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-009", "step_id": "step-008", "assignee_id": "user-001", "name": "Approval", "status": "APPROVAL", "due_date": now + timedelta(days=2), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-010", "step_id": "step-009", "assignee_id": "user-001", "name": "Input Required", "status": "INPUT_REQUIRED", "due_date": now + timedelta(days=8), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-011", "step_id": "step-001", "assignee_id": "user-001", "name": "Documentation", "status": "PENDING", "due_date": now + timedelta(days=12), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-012", "step_id": "step-002", "assignee_id": "user-001", "name": "Review", "status": "IN_REVIEW", "due_date": now + timedelta(days=5), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-013", "step_id": "step-005", "assignee_id": "user-001", "name": "Testing", "status": "PENDING", "due_date": now + timedelta(days=9), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-014", "step_id": "step-006", "assignee_id": "user-001", "name": "Validation", "status": "APPROVAL", "due_date": now + timedelta(days=4), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
        {"id": "task-015", "step_id": "step-008", "assignee_id": "user-001", "name": "Review", "status": "PENDING", "due_date": now + timedelta(days=11), "completed_at": None, "completed_by": None, "assigned_at": now, "created_at": now, "updated_at": now},
    ]
    for t in tasks:
        core._store["tasks"][t["id"]] = t
    
    # Chats
    chats = [
        {"id": "chat-001", "user_id": "user-001", "title": "Technology Reinvention Discussion", "project_id": "proj-001", "is_archived": False, "last_message_at": now - timedelta(hours=1), "created_at": now - timedelta(days=2)},
        {"id": "chat-002", "user_id": "user-001", "title": "SAP Enhancement Planning", "project_id": "proj-002", "is_archived": False, "last_message_at": now - timedelta(hours=3), "created_at": now - timedelta(days=1)},
        {"id": "chat-003", "user_id": "user-001", "title": "General AI Assistant", "project_id": None, "is_archived": False, "last_message_at": now - timedelta(hours=5), "created_at": now - timedelta(days=3)},
    ]
    for c in chats:
        core._store["chats"][c["id"]] = c
    
    # Marketplace items
    marketplace = [
        {"id": "mp-001", "name": "SAP Migration Template", "description": "Comprehensive template for SAP migrations", "long_description": "A complete template package for SAP S/4HANA migrations including checklists, timelines, and best practices.", "category": "TEMPLATE", "rating": 4.5, "review_count": 128, "thumbnail_url": None, "features": ["Migration checklist", "Timeline templates", "Risk assessment"], "created_at": now, "updated_at": now},
        {"id": "mp-002", "name": "Cloud Integration Accelerator", "description": "Speed up cloud integrations", "long_description": "Pre-built connectors and workflows for common cloud integration scenarios.", "category": "ACCELERATOR", "rating": 4.2, "review_count": 85, "thumbnail_url": None, "features": ["Pre-built connectors", "Workflow templates", "Documentation"], "created_at": now, "updated_at": now},
        {"id": "mp-003", "name": "Data Analytics Solution", "description": "End-to-end analytics platform", "long_description": "Complete analytics solution with dashboards, reports, and AI-powered insights.", "category": "SOLUTION", "rating": 4.8, "review_count": 256, "thumbnail_url": None, "features": ["Real-time dashboards", "Custom reports", "AI insights"], "created_at": now, "updated_at": now},
        {"id": "mp-004", "name": "DevOps Toolkit", "description": "Essential DevOps tools", "long_description": "Collection of DevOps tools for CI/CD, monitoring, and infrastructure management.", "category": "TOOL", "rating": 4.6, "review_count": 192, "thumbnail_url": None, "features": ["CI/CD pipelines", "Monitoring", "IaC templates"], "created_at": now, "updated_at": now},
    ]
    for m in marketplace:
        core._store["marketplace_items"][m["id"]] = m

_seed()
