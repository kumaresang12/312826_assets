"""Settings routes."""
from fastapi import APIRouter, Depends, HTTPException

from src.schemas.settings import (
    GeneralSettingsOut,
    GeneralSettingsPatch,
    NotificationPrefsOut,
    NotificationPrefsPatch,
)
from src.store.store import InMemoryStore, get_store
from src.store.models import User, NotificationPrefs
from src.dependencies.auth import get_current_user, require_roles

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("/general", response_model=GeneralSettingsOut)
async def get_general_settings(
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> GeneralSettingsOut:
    """Get general settings (Admin only)."""
    settings = store.settings
    return GeneralSettingsOut(
        organizationName=settings.organization_name,
        supportEmail=settings.support_email,
        defaultPriority=settings.default_priority,
        defaultAssigneeId=settings.default_assignee_id,
        timezone=settings.timezone
    )


@router.patch("/general", response_model=GeneralSettingsOut)
async def update_general_settings(
    body: GeneralSettingsPatch,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> GeneralSettingsOut:
    """Update general settings (Admin only)."""
    settings = store.settings
    
    if body.organizationName is not None:
        settings.organization_name = body.organizationName
    
    if body.supportEmail is not None:
        settings.support_email = body.supportEmail
    
    if body.defaultPriority is not None:
        settings.default_priority = body.defaultPriority
    
    if body.defaultAssigneeId is not None:
        # Validate assignee
        if body.defaultAssigneeId:
            assignee = store.users.get(body.defaultAssigneeId)
            if not assignee or assignee.role not in ("Agent", "Admin"):
                raise HTTPException(status_code=400, detail="Invalid assignee")
        settings.default_assignee_id = body.defaultAssigneeId
    
    if body.timezone is not None:
        settings.timezone = body.timezone
    
    return GeneralSettingsOut(
        organizationName=settings.organization_name,
        supportEmail=settings.support_email,
        defaultPriority=settings.default_priority,
        defaultAssigneeId=settings.default_assignee_id,
        timezone=settings.timezone
    )


@router.get("/notifications/{user_id}", response_model=NotificationPrefsOut)
async def get_notification_prefs(
    user_id: str,
    current_user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> NotificationPrefsOut:
    """Get notification preferences for a user."""
    # Users can only view their own prefs, admins can view anyone's
    if current_user.id != user_id and current_user.role != "Admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    prefs = store.notification_prefs.get(user_id)
    if not prefs:
        # Create default prefs
        prefs = NotificationPrefs(user_id=user_id)
        store.notification_prefs[user_id] = prefs
    
    return NotificationPrefsOut(
        newRequestCreated=prefs.new_request_created,
        statusChanged=prefs.status_changed,
        commentAdded=prefs.comment_added,
        slaBreached=prefs.sla_breached,
        assigned=prefs.assigned
    )


@router.patch("/notifications/{user_id}", response_model=NotificationPrefsOut)
async def update_notification_prefs(
    user_id: str,
    body: NotificationPrefsPatch,
    current_user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> NotificationPrefsOut:
    """Update notification preferences for a user."""
    # Users can only update their own prefs, admins can update anyone's
    if current_user.id != user_id and current_user.role != "Admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    prefs = store.notification_prefs.get(user_id)
    if not prefs:
        prefs = NotificationPrefs(user_id=user_id)
        store.notification_prefs[user_id] = prefs
    
    if body.newRequestCreated is not None:
        prefs.new_request_created = body.newRequestCreated
    
    if body.statusChanged is not None:
        prefs.status_changed = body.statusChanged
    
    if body.commentAdded is not None:
        prefs.comment_added = body.commentAdded
    
    if body.slaBreached is not None:
        prefs.sla_breached = body.slaBreached
    
    if body.assigned is not None:
        prefs.assigned = body.assigned
    
    return NotificationPrefsOut(
        newRequestCreated=prefs.new_request_created,
        statusChanged=prefs.status_changed,
        commentAdded=prefs.comment_added,
        slaBreached=prefs.sla_breached,
        assigned=prefs.assigned
    )
