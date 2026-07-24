"""In-memory store singleton for the SRT application."""
from dataclasses import dataclass, field

from src.store.models import (
    User,
    Session,
    Category,
    Request,
    Comment,
    Attachment,
    ActivityLogEntry,
    SLARule,
    GeneralSettings,
    NotificationPrefs,
)


@dataclass
class InMemoryStore:
    users: dict[str, User] = field(default_factory=dict)
    sessions: dict[str, Session] = field(default_factory=dict)
    categories: dict[str, Category] = field(default_factory=dict)
    requests: dict[str, Request] = field(default_factory=dict)
    comments: dict[str, Comment] = field(default_factory=dict)
    attachments: dict[str, Attachment] = field(default_factory=dict)
    activity_log: dict[str, list[ActivityLogEntry]] = field(default_factory=dict)
    sla_rules: dict[str, SLARule] = field(default_factory=dict)
    settings: GeneralSettings = field(default_factory=GeneralSettings)
    notification_prefs: dict[str, NotificationPrefs] = field(default_factory=dict)
    ticket_counter: int = 0


# Module-level singleton
store = InMemoryStore()


def get_store() -> InMemoryStore:
    """Dependency that returns the store singleton."""
    return store


def reset_store() -> None:
    """Reset the store to initial state (useful for testing)."""
    global store
    store = InMemoryStore()
    # Re-run seed after reset
    from src.store.seed import seed_data
    seed_data(store)
