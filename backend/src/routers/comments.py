"""Comment routes."""
import uuid
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException

from src.schemas.comments import CommentCreate, CommentPatch, CommentOut
from src.store.store import InMemoryStore, get_store
from src.store.models import Comment, User
from src.dependencies.auth import get_current_user
from src.services.activity_service import append_activity_log

router = APIRouter(prefix="/requests", tags=["comments"])


def comment_to_out(comment: Comment, store: InMemoryStore) -> CommentOut:
    """Convert a Comment model to CommentOut schema."""
    author = store.users.get(comment.author_id)
    author_name = author.name if author else "[Unknown User]"
    author_role = author.role if author else "Employee"
    
    return CommentOut(
        id=comment.id,
        requestId=comment.request_id,
        authorId=comment.author_id,
        authorName=author_name,
        authorRole=author_role,
        body=comment.body,
        isInternal=comment.is_internal,
        createdAt=comment.created_at,
        updatedAt=comment.updated_at,
        isDeleted=comment.is_deleted
    )


@router.get("/{request_id}/comments", response_model=list[CommentOut])
async def list_comments(
    request_id: str,
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> list[CommentOut]:
    """List comments for a request."""
    request = store.requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    comments = [
        c for c in store.comments.values()
        if c.request_id == request_id and not c.is_deleted
    ]
    
    # Filter internal comments for employees
    if user.role == "Employee":
        comments = [c for c in comments if not c.is_internal]
    
    # Sort by created_at ascending
    comments.sort(key=lambda c: c.created_at)
    
    return [comment_to_out(c, store) for c in comments]


@router.post("/{request_id}/comments", response_model=CommentOut, status_code=201)
async def create_comment(
    request_id: str,
    body: CommentCreate,
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> CommentOut:
    """Add a comment to a request."""
    request = store.requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Employees cannot create internal comments
    if user.role == "Employee" and body.isInternal:
        raise HTTPException(status_code=403, detail="Employees cannot create internal comments")
    
    comment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    comment = Comment(
        id=comment_id,
        request_id=request_id,
        author_id=user.id,
        body=body.body,
        is_internal=body.isInternal,
        created_at=now,
        updated_at=now
    )
    store.comments[comment_id] = comment
    
    # Update request timestamp
    request.updated_at = now
    
    # Log activity
    append_activity_log(store, request_id, user.id, "COMMENT_ADDED")
    
    return comment_to_out(comment, store)


@router.patch("/{request_id}/comments/{comment_id}", response_model=CommentOut)
async def update_comment(
    request_id: str,
    comment_id: str,
    body: CommentPatch,
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> CommentOut:
    """Edit a comment (author only, within 5 minutes)."""
    request = store.requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    comment = store.comments.get(comment_id)
    if not comment or comment.request_id != request_id:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    if comment.is_deleted:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    # Check author
    if comment.author_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this comment")
    
    # Check 5-minute window
    if datetime.utcnow() > comment.created_at + timedelta(minutes=5):
        raise HTTPException(status_code=403, detail="Edit window has expired")
    
    comment.body = body.body
    comment.updated_at = datetime.utcnow()
    
    return comment_to_out(comment, store)


@router.delete("/{request_id}/comments/{comment_id}")
async def delete_comment(
    request_id: str,
    comment_id: str,
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> dict:
    """Soft-delete a comment (author only, within 5 minutes)."""
    request = store.requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    comment = store.comments.get(comment_id)
    if not comment or comment.request_id != request_id:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    if comment.is_deleted:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    # Check author
    if comment.author_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this comment")
    
    # Check 5-minute window
    if datetime.utcnow() > comment.created_at + timedelta(minutes=5):
        raise HTTPException(status_code=403, detail="Delete window has expired")
    
    comment.is_deleted = True
    
    return {"message": "Comment deleted"}
