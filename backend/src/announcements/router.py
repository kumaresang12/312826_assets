"""Announcements router with CRUD endpoints."""

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.announcements.schemas import (
    AnnouncementCreate,
    AnnouncementUpdate,
    AnnouncementResponse,
    AnnouncementListResponse,
)
from src.store import store
from src.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/announcements", tags=["Announcements"])


def get_announcement_response(announcement: dict) -> AnnouncementResponse:
    """Convert announcement dict to AnnouncementResponse."""
    publisher = store.users.get(announcement.get("published_by"), {})

    return AnnouncementResponse(
        id=announcement["id"],
        title=announcement["title"],
        content=announcement["content"],
        target_roles=announcement["target_roles"],
        target_class_ids=announcement.get("target_class_ids"),
        published_by=announcement.get("published_by", ""),
        published_by_name=f"{publisher.get('first_name', '')} {publisher.get('last_name', '')}",
        scheduled_at=datetime.fromisoformat(announcement["scheduled_at"]) if announcement.get("scheduled_at") else None,
        is_published=announcement.get("is_published", False),
        published_at=datetime.fromisoformat(announcement["published_at"]) if announcement.get("published_at") else None,
        created_at=datetime.fromisoformat(announcement["created_at"]),
        updated_at=datetime.fromisoformat(announcement["updated_at"]),
    )


@router.get("", response_model=AnnouncementListResponse)
async def list_announcements(
    current_user: dict = Depends(get_current_user),
):
    """List announcements visible to current user."""
    announcements = []

    for announcement in store.announcements.values():
        # Admin can see all
        if current_user["role"] == "admin":
            announcements.append(announcement)
            continue

        # Others see only published announcements targeting their role
        if announcement.get("is_published") and current_user["role"] in announcement["target_roles"]:
            announcements.append(announcement)

    # Sort by created_at descending
    announcements.sort(key=lambda a: a["created_at"], reverse=True)

    return AnnouncementListResponse(
        items=[get_announcement_response(a) for a in announcements],
        total=len(announcements),
    )


@router.post("", response_model=AnnouncementResponse, status_code=status.HTTP_201_CREATED)
async def create_announcement(
    data: AnnouncementCreate,
    current_user: dict = Depends(require_admin),
):
    """Create an announcement."""
    now = datetime.utcnow().isoformat()

    announcement_id = store.generate_id()
    store.announcements[announcement_id] = {
        "id": announcement_id,
        "title": data.title,
        "content": data.content,
        "target_roles": data.target_roles,
        "target_class_ids": data.target_class_ids,
        "published_by": current_user["id"],
        "scheduled_at": data.scheduled_at.isoformat() if data.scheduled_at else None,
        "is_published": data.scheduled_at is None,  # Publish immediately if not scheduled
        "published_at": now if data.scheduled_at is None else None,
        "created_at": now,
        "updated_at": now,
    }

    return get_announcement_response(store.announcements[announcement_id])


@router.put("/{announcement_id}", response_model=AnnouncementResponse)
async def update_announcement(
    announcement_id: str,
    data: AnnouncementUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update an announcement."""
    announcement = store.announcements.get(announcement_id)
    if not announcement:
        raise HTTPException(status_code=404, detail="Announcement not found")

    now = datetime.utcnow().isoformat()

    if data.title is not None:
        announcement["title"] = data.title
    if data.content is not None:
        announcement["content"] = data.content
    if data.target_roles is not None:
        announcement["target_roles"] = data.target_roles
    if data.target_class_ids is not None:
        announcement["target_class_ids"] = data.target_class_ids
    if data.scheduled_at is not None:
        announcement["scheduled_at"] = data.scheduled_at.isoformat()

    announcement["updated_at"] = now

    return get_announcement_response(announcement)


@router.delete("/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_announcement(
    announcement_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete an announcement."""
    if announcement_id not in store.announcements:
        raise HTTPException(status_code=404, detail="Announcement not found")

    del store.announcements[announcement_id]
    return None
