"""Settings schemas."""
from pydantic import BaseModel


class GeneralSettingsOut(BaseModel):
    organizationName: str
    supportEmail: str
    defaultPriority: str
    defaultAssigneeId: str | None = None
    timezone: str


class GeneralSettingsPatch(BaseModel):
    organizationName: str | None = None
    supportEmail: str | None = None
    defaultPriority: str | None = None
    defaultAssigneeId: str | None = None
    timezone: str | None = None


class NotificationPrefsOut(BaseModel):
    newRequestCreated: bool
    statusChanged: bool
    commentAdded: bool
    slaBreached: bool
    assigned: bool


class NotificationPrefsPatch(BaseModel):
    newRequestCreated: bool | None = None
    statusChanged: bool | None = None
    commentAdded: bool | None = None
    slaBreached: bool | None = None
    assigned: bool | None = None
