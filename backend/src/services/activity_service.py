"""Activity logging service."""
import uuid
from datetime import datetime

from src.store.models import ActivityLogEntry
from src.store.store import InMemoryStore


def append_activity_log(
    store: InMemoryStore,
    request_id: str,
    user_id: str,
    action: str,
    old_value: str | None = None,
    new_value: str | None = None
) -> ActivityLogEntry:
    """
    Add an activity log entry for a request.
    
    Actions include: CREATED, STATUS_CHANGED, ASSIGNED, COMMENT_ADDED, 
    PRIORITY_CHANGED, ATTACHMENT_ADDED, etc.
    """
    entry = ActivityLogEntry(
        id=str(uuid.uuid4()),
        request_id=request_id,
        user_id=user_id,
        action=action,
        old_value=old_value,
        new_value=new_value,
        timestamp=datetime.utcnow()
    )
    
    if request_id not in store.activity_log:
        store.activity_log[request_id] = []
    
    store.activity_log[request_id].append(entry)
    return entry
