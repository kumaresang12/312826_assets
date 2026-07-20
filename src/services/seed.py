from datetime import datetime, date, timedelta
import uuid
from .core import _store, _get_initials, add_project_member

def _seed():
    if _store["projects"] or _store["users"]:
        return
    
    now = datetime.utcnow()
    
    # Create workspace
    workspace_id = str(uuid.uuid4())
    _store["workspace"] = {
        "id": workspace_id,
        "name": "Acme Corp",
        "timezone": "UTC",
        "date_format": "MM/DD/YYYY",
        "created_at": now,
        "updated_at": now
    }
    
    # Create current user (You)
    current_user_id = str(uuid.uuid4())
    _store["users"][current_user_id] = {
        "id": current_user_id,
        "full_name": "You",
        "email": "you@acme.com",
        "role": "admin",
        "status": "active",
        "avatar_color": "#FBBF24",
        "joined_at": now,
        "invited_by": None,
        "invite_expiry": None,
        "resend_count": 0
    }
    
    # Create team members with colors from Figma
    team = [
        ("Sarah Lin", "sarah@acme.com", "admin", "#818CF8"),
        ("James M.", "james@acme.com", "member", "#F472B6"),
        ("Kira P.", "kira@acme.com", "member", "#34D399"),
        ("Tom R.", "tom@acme.com", "member", "#60A5FA"),
        ("Nina B.", "nina@acme.com", "member", "#A78BFA"),
        ("Raj K.", "raj@acme.com", "member", "#F97316"),
        ("Amy L.", "amy@acme.com", "member", "#10B981"),
        ("Dan M.", "dan@acme.com", "member", "#EF4444"),
        ("P R", "pr@acme.com", "member", "#8B5CF6"),
    ]
    
    user_map = {"YO": current_user_id}
    for i, (name, email, role, color) in enumerate(team):
        uid = str(uuid.uuid4())
        initials = _get_initials(name)
        user_map[initials] = uid
        _store["users"][uid] = {
            "id": uid,
            "full_name": name,
            "email": email,
            "role": role,
            "status": "active",
            "avatar_color": color,
            "joined_at": now - timedelta(days=i + 1),
            "invited_by": current_user_id,
            "invite_expiry": None,
            "resend_count": 0
        }
    
    # Projects data from Figma (name, status, due_date, members, completed, total, color)
    projects_data = [
        ("Website Redesign Q3", "on_track", date(2026, 9, 30), ["SL", "JM"], 18, 29, "#6366F1"),
        ("Mobile App v2", "at_risk", date(2026, 8, 15), ["KP", "SL"], 7, 20, "#F472B6"),
        ("Q3 Marketing Campaign", "on_track", date(2026, 7, 31), ["JM", "YO"], 24, 30, "#34D399"),
        ("Brand Refresh", "planning", date(2026, 10, 15), ["YO", "KP"], 3, 25, "#FBBF24"),
        ("API Integration v3", "on_track", date(2026, 11, 1), ["SL", "TR"], 9, 34, "#60A5FA"),
        ("Customer Portal Redesign", "at_risk", date(2026, 8, 30), ["JM", "NB", "KP"], 11, 22, "#A78BFA"),
        ("Data Analytics Dashboard", "planning", date(2026, 12, 1), ["RK", "SL"], 2, 18, "#F97316"),
        ("Onboarding Revamp", "on_track", date(2026, 9, 15), ["AL", "JM"], 14, 20, "#10B981"),
        ("Security Audit 2026", "overdue", date(2026, 7, 10), ["YO", "DM"], 6, 15, "#EF4444"),
        ("Internal Tools Platform", "on_track", date(2026, 10, 30), ["PR", "KP", "SL"], 20, 40, "#8B5CF6"),
    ]
    
    for name, status, due_date, members, completed, total, color in projects_data:
        pid = str(uuid.uuid4())
        _store["projects"][pid] = {
            "id": pid,
            "name": name,
            "description": f"Description for {name}",
            "status": status,
            "due_date": due_date,
            "created_at": now - timedelta(days=30),
            "updated_at": now,
            "created_by": current_user_id
        }
        
        # Add members
        for initials in members:
            if initials in user_map:
                add_project_member(pid, user_map[initials], current_user_id)
        
        # Create tasks
        for i in range(total):
            tid = str(uuid.uuid4())
            if i < completed:
                task_status = "completed"
            elif i < completed + (total - completed) // 2:
                task_status = "in_progress"
            else:
                task_status = "todo"
            
            assignee_id = None
            if members and i < len(members):
                assignee_id = user_map.get(members[i % len(members)])
            
            _store["tasks"][tid] = {
                "id": tid,
                "project_id": pid,
                "title": f"Task {i + 1} for {name}",
                "description": f"Task description {i + 1}",
                "status": task_status,
                "assignee_id": assignee_id,
                "due_date": due_date - timedelta(days=i % 10),
                "created_at": now - timedelta(days=20 - i),
                "updated_at": now
            }

# Run seed on module load
_seed()
