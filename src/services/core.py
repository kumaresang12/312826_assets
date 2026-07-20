import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.database import get_store

_SUBMISSIONS_COLLECTION = "identity_submissions"
_NOTIFICATIONS_COLLECTION = "notifications"
_HISTORY_COLLECTION = "processing_history"

def create_identity_submission(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate priority based on document type
    high_priority_types = ["passport", "government_id"]
    priority = "high" if data.get("document_type") in high_priority_types else "normal"
    
    record = {
        "id": record_id,
        "user_id": f"user_{len(store[_SUBMISSIONS_COLLECTION]) + 1}",  # Mock user ID
        "document_type": data["document_type"],
        "status": "pending",
        "file_url": f"/uploads/{record_id}/{data.get('file_name', 'document')}",
        "file_name": data.get("file_name"),
        "file_size": data.get("file_size"),
        "mime_type": data.get("mime_type"),
        "notes": data.get("notes"),
        "rejection_reason": None,
        "verified_by": None,
        "verified_at": None,
        "expires_at": None,
        "priority": priority,
        "created_at": now,
        "updated_at": now,
        # Mock extracted data and quality metrics
        "extracted_data": {
            "full_name": "John Doe",
            "date_of_birth": "1990-01-01",
            "document_number": f"DOC{record_id[:8].upper()}",
            "expiration_date": "2030-01-01",
            "issuing_country": "US"
        } if data["document_type"] in ["passport", "government_id"] else None,
        "quality_metrics": {
            "dpi": 600,
            "blur_score": 0.2,
            "glare_detected": False,
            "orientation_correct": True
        }
    }
    
    store[_SUBMISSIONS_COLLECTION][record_id] = record
    
    # Create initial processing history
    create_processing_history(store, record_id, "document_uploaded", "Document uploaded for review", "system")
    
    # Create notification
    create_notification(store, record["user_id"], "Document Uploaded", 
                       f"Your {data['document_type'].replace('_', ' ')} has been uploaded and is pending review.", 
                       "status_change", record_id)
    
    return record

def get_identity_submission(store: dict[str, Any], submission_id: str) -> Optional[dict]:
    return store[_SUBMISSIONS_COLLECTION].get(submission_id)

def get_submission_history(store: dict[str, Any], status: str = None, document_type: str = None, 
                          page: int = 1, page_size: int = 10) -> dict:
    items = list(store[_SUBMISSIONS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_submission_details(store: dict[str, Any], submission_id: str) -> Optional[dict]:
    submission = store[_SUBMISSIONS_COLLECTION].get(submission_id)
    if not submission:
        return None
    
    # Get processing history for this submission
    history_items = [
        h for h in store[_HISTORY_COLLECTION].values() 
        if h.get("submission_id") == submission_id
    ]
    history_items.sort(key=lambda h: h.get("created_at") or datetime.min)
    
    # Format processing history
    processing_history = [
        {
            "action": h["action"],
            "reason": h.get("reason"),
            "performed_by": h["performed_by"],
            "performed_at": h["created_at"]
        }
        for h in history_items
    ]
    
    return {
        **submission,
        "processing_history": processing_history
    }

def verify_document(store: dict[str, Any], submission_id: str, action: str, reason: str, notes: Optional[str] = None) -> Optional[dict]:
    submission = store[_SUBMISSIONS_COLLECTION].get(submission_id)
    if not submission:
        return None
    
    now = datetime.utcnow()
    officer_id = "compliance_officer_1"  # Mock officer ID
    
    # Update submission based on action
    if action == "approve":
        submission["status"] = "verified"
        submission["verified_by"] = officer_id
        submission["verified_at"] = now
        submission["expires_at"] = now + timedelta(days=730)  # 2 years
        notification_title = "Document Approved"
        notification_message = f"Your {submission['document_type'].replace('_', ' ')} has been approved."
        notification_type = "document_approved"
    elif action == "reject":
        submission["status"] = "rejected"
        submission["rejection_reason"] = reason
        notification_title = "Document Rejected" 
        notification_message = f"Your {submission['document_type'].replace('_', ' ')} has been rejected: {reason}"
        notification_type = "document_rejected"
    elif action == "flag":
        submission["status"] = "flagged"
        submission["rejection_reason"] = reason
        notification_title = "Document Flagged"
        notification_message = f"Your {submission['document_type'].replace('_', ' ')} has been flagged for review: {reason}"
        notification_type = "status_change"
    
    submission["updated_at"] = now
    
    # Create processing history
    create_processing_history(store, submission_id, f"document_{action}ed", reason, officer_id)
    
    # Create notification
    create_notification(store, submission["user_id"], notification_title, notification_message, notification_type, submission_id)
    
    return submission

def get_compliance_queue(store: dict[str, Any], priority: str = None, document_type: str = None,
                        page: int = 1, page_size: int = 20) -> dict:
    # Get submissions that need review (pending or under_review)
    items = [
        s for s in store[_SUBMISSIONS_COLLECTION].values()
        if s.get("status") in ["pending", "under_review"]
    ]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Calculate days_pending and update priority if needed
    now = datetime.utcnow()
    for item in items:
        created_at = item.get("created_at")
        if isinstance(created_at, datetime):
            days_pending = (now - created_at).days
            item["days_pending"] = days_pending
            # Auto-escalate priority if > 2 days
            if days_pending > 2 and item.get("priority") != "urgent":
                item["priority"] = "urgent"
        else:
            item["days_pending"] = 0
        
        # Mock user email
        item["user_email"] = f"user{item.get('user_id', '').replace('user_', '')}@example.com"
    
    # Sort by priority then created_at
    priority_order = {"urgent": 0, "high": 1, "normal": 2, "low": 3}
    items.sort(key=lambda i: (priority_order.get(i.get("priority", "normal"), 2), i.get("created_at") or datetime.min))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def bulk_approve_documents(store: dict[str, Any], submission_ids: list[str], reason: str) -> dict:
    approved_count = 0
    failed_submissions = []
    officer_id = "compliance_officer_1"  # Mock officer ID
    
    for submission_id in submission_ids:
        submission = store[_SUBMISSIONS_COLLECTION].get(submission_id)
        if not submission or submission.get("status") not in ["pending", "under_review"]:
            failed_submissions.append(submission_id)
            continue
        
        # Approve the submission
        now = datetime.utcnow()
        submission["status"] = "verified"
        submission["verified_by"] = officer_id
        submission["verified_at"] = now
        submission["expires_at"] = now + timedelta(days=730)  # 2 years
        submission["updated_at"] = now
        
        # Create processing history
        create_processing_history(store, submission_id, "bulk_approved", reason, officer_id)
        
        # Create notification
        create_notification(store, submission["user_id"], "Document Approved", 
                           f"Your {submission['document_type'].replace('_', ' ')} has been approved via bulk approval.",
                           "document_approved", submission_id)
        
        approved_count += 1
    
    return {
        "approved_count": approved_count,
        "failed_submissions": failed_submissions
    }

def create_notification(store: dict[str, Any], user_id: str, title: str, message: str, 
                       notification_type: str, related_submission_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": title,
        "message": message,
        "type": notification_type,
        "is_read": False,
        "related_submission_id": related_submission_id,
        "created_at": now
    }
    
    store[_NOTIFICATIONS_COLLECTION][record_id] = record
    return record

def get_notifications(store: dict[str, Any], unread_only: bool = False, 
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_NOTIFICATIONS_COLLECTION].values())
    
    # Filter by unread only
    if unread_only:
        items = [i for i in items if not i.get("is_read", False)]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Calculate unread count
    unread_count = len([i for i in store[_NOTIFICATIONS_COLLECTION].values() if not i.get("is_read", False)])
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
        "unread_count": unread_count
    }

def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store[_NOTIFICATIONS_COLLECTION].get(notification_id)
    if not notification:
        return None
    
    notification["is_read"] = True
    return notification

def create_processing_history(store: dict[str, Any], submission_id: str, action: str, 
                            reason: str = None, performed_by: str = "system") -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "submission_id": submission_id,
        "action": action,
        "reason": reason,
        "performed_by": performed_by,
        "created_at": now
    }
    
    store[_HISTORY_COLLECTION][record_id] = record
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_SUBMISSIONS_COLLECTION]:
        return  # Already seeded
    
    # Create sample identity submissions
    base_time = datetime.utcnow() - timedelta(days=5)
    
    # Sample submission 1 - Government ID (pending)
    submission1 = create_identity_submission(store, {
        "document_type": "government_id",
        "file_name": "drivers_license_front.jpg",
        "file_size": 2048576,  # 2MB
        "mime_type": "image/jpeg",
        "notes": "Clear photo of driver's license front side"
    })
    # Update timestamps to simulate older submission
    submission1["created_at"] = base_time
    submission1["updated_at"] = base_time
    
    # Sample submission 2 - Passport (under review)
    submission2 = create_identity_submission(store, {
        "document_type": "passport",
        "file_name": "passport_photo_page.pdf",
        "file_size": 1536000,  # 1.5MB
        "mime_type": "application/pdf",
        "notes": "Scanned passport photo page"
    })
    submission2["status"] = "under_review"
    submission2["created_at"] = base_time + timedelta(days=1)
    submission2["updated_at"] = base_time + timedelta(days=1)
    
    # Sample submission 3 - Student ID (verified)
    submission3 = create_identity_submission(store, {
        "document_type": "student_id",
        "file_name": "student_id_card.png", 
        "file_size": 1024000,  # 1MB
        "mime_type": "image/png",
        "notes": "University student ID card both sides"
    })
    submission3["status"] = "verified"
    submission3["verified_by"] = "compliance_officer_1"
    submission3["verified_at"] = base_time + timedelta(days=2)
    submission3["expires_at"] = base_time + timedelta(days=2) + timedelta(days=730)
    submission3["created_at"] = base_time + timedelta(days=2)
    submission3["updated_at"] = base_time + timedelta(days=2)
    
    # Sample submission 4 - Birth Certificate (rejected)
    submission4 = create_identity_submission(store, {
        "document_type": "birth_certificate",
        "file_name": "birth_cert_scan.pdf",
        "file_size": 3072000,  # 3MB
        "mime_type": "application/pdf",
        "notes": "Official birth certificate scan"
    })
    submission4["status"] = "rejected"
    submission4["rejection_reason"] = "Document quality too poor - text not legible"
    submission4["created_at"] = base_time + timedelta(days=3)
    submission4["updated_at"] = base_time + timedelta(days=3)
    
    # Sample submission 5 - Utility Bill (flagged)
    submission5 = create_identity_submission(store, {
        "document_type": "utility_bill",
        "file_name": "electric_bill_march.jpg",
        "file_size": 1800000,  # 1.8MB
        "mime_type": "image/jpeg", 
        "notes": "March 2024 electricity bill showing current address"
    })
    submission5["status"] = "flagged"
    submission5["rejection_reason"] = "Address verification required - please contact support"
    submission5["created_at"] = base_time + timedelta(days=4)
    submission5["updated_at"] = base_time + timedelta(days=4)