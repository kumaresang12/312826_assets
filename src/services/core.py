import uuid
from datetime import datetime
from typing import Any, Optional
import re

from src.schemas import (
    UserCreate, UserUpdate,
    DocumentCreate, DocumentUpdate,
    NotificationCreate, NotificationUpdate,
)
from src.database import get_store

_USERS = "users"
_DOCUMENTS = "documents"
_NOTIFICATIONS = "notifications"


def _is_valid_email(email: str) -> bool:
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


# User Functions
def create_user(store: dict[str, Any], data: UserCreate) -> Optional[dict]:
    if not _is_valid_email(data.email):
        return None
    
    for existing_user in store[_USERS].values():
        if existing_user["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "full_name": data.full_name,
        "role": data.role,
        "status": "pending",
        "avatar_url": data.avatar_url,
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[_USERS].get(user_id)


def get_users(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_USERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("full_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[_USERS].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "email":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[_USERS]:
        return False
    
    del store[_USERS][user_id]
    
    docs_to_delete = [
        doc_id for doc_id, doc in store[_DOCUMENTS].items()
        if doc.get("uploaded_by") == user_id
    ]
    for doc_id in docs_to_delete:
        del store[_DOCUMENTS][doc_id]
    
    notifs_to_delete = [
        notif_id for notif_id, notif in store[_NOTIFICATIONS].items()
        if notif.get("user_id") == user_id
    ]
    for notif_id in notifs_to_delete:
        del store[_NOTIFICATIONS][notif_id]
    
    return True


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    uploader = store[_USERS].get(data.uploaded_by)
    if not uploader:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size": data.file_size,
        "file_type": data.file_type,
        "category": data.category,
        "status": "draft",
        "uploaded_by": data.uploaded_by,
        "uploader_name": uploader.get("full_name"),
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    doc = store[_DOCUMENTS].get(document_id)
    if not doc:
        return None
    
    uploader = store[_USERS].get(doc.get("uploaded_by"))
    if uploader:
        doc["uploader_name"] = uploader.get("full_name")
    
    return doc


def get_documents(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    status: str = None,
    uploaded_by: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DOCUMENTS].values())
    
    for item in items:
        uploader = store[_USERS].get(item.get("uploaded_by"))
        if uploader:
            item["uploader_name"] = uploader.get("full_name")
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if uploaded_by:
        items = [i for i in items if i.get("uploaded_by") == uploaded_by]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    old_status = record.get("status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ("file_name", "file_url", "file_size", "file_type", "uploaded_by"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    new_status = record.get("status")
    if old_status != new_status and new_status in ("approved", "rejected"):
        uploader_id = record.get("uploaded_by")
        if uploader_id:
            notif_type = "document_approved" if new_status == "approved" else "document_rejected"
            notif_title = f"Document {new_status.capitalize()}"
            notif_message = f"Your document '{record.get('title')}' has been {new_status}."
            
            notif_data = NotificationCreate(
                user_id=uploader_id,
                type=notif_type,
                title=notif_title,
                message=notif_message,
                reference_id=document_id,
                reference_type="document",
            )
            create_notification(store, notif_data)
    
    uploader = store[_USERS].get(record.get("uploaded_by"))
    if uploader:
        record["uploader_name"] = uploader.get("full_name")
    
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    
    del store[_DOCUMENTS][document_id]
    
    notifs_to_delete = [
        notif_id for notif_id, notif in store[_NOTIFICATIONS].items()
        if notif.get("reference_type") == "document" and notif.get("reference_id") == document_id
    ]
    for notif_id in notifs_to_delete:
        del store[_NOTIFICATIONS][notif_id]
    
    return True


# Notification Functions
def create_notification(store: dict[str, Any], data: NotificationCreate) -> Optional[dict]:
    user = store[_USERS].get(data.user_id)
    if not user:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": data.user_id,
        "type": data.type,
        "title": data.title,
        "message": data.message,
        "is_read": False,
        "reference_id": data.reference_id,
        "reference_type": data.reference_type,
        "created_at": now,
        "updated_at": now,
    }
    store[_NOTIFICATIONS][record_id] = record
    return record


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store[_NOTIFICATIONS].get(notification_id)


def get_notifications(
    store: dict[str, Any],
    user_id: str = None,
    is_read: bool = None,
    notification_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_NOTIFICATIONS].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    if notification_type:
        items = [i for i in items if i.get("type") == notification_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_notification(store: dict[str, Any], notification_id: str, data: NotificationUpdate) -> Optional[dict]:
    record = store[_NOTIFICATIONS].get(notification_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_notification(store: dict[str, Any], notification_id: str) -> bool:
    if notification_id not in store[_NOTIFICATIONS]:
        return False
    del store[_NOTIFICATIONS][notification_id]
    return True


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for notif in store[_NOTIFICATIONS].values():
        if notif.get("user_id") == user_id and not notif.get("is_read"):
            notif["is_read"] = True
            notif["updated_at"] = datetime.utcnow()
            count += 1
    return count


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    users = list(store[_USERS].values())
    documents = list(store[_DOCUMENTS].values())
    notifications = list(store[_NOTIFICATIONS].values())
    
    total_users = len(users)
    active_users = sum(1 for u in users if u.get("status") == "active")
    pending_users = sum(1 for u in users if u.get("status") == "pending")
    
    total_documents = len(documents)
    documents_pending_review = sum(1 for d in documents if d.get("status") == "pending_review")
    documents_approved = sum(1 for d in documents if d.get("status") == "approved")
    documents_rejected = sum(1 for d in documents if d.get("status") == "rejected")
    
    unread_notifications = sum(1 for n in notifications if not n.get("is_read"))
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "pending_users": pending_users,
        "total_documents": total_documents,
        "documents_pending_review": documents_pending_review,
        "documents_approved": documents_approved,
        "documents_rejected": documents_rejected,
        "unread_notifications": unread_notifications,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_USERS]:
        return
    
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    user4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_USERS][user1_id] = {
        "id": user1_id,
        "email": "admin@company.com",
        "full_name": "John Administrator",
        "role": "admin",
        "status": "active",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_USERS][user2_id] = {
        "id": user2_id,
        "email": "sarah.jones@company.com",
        "full_name": "Sarah Jones",
        "role": "user",
        "status": "active",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_USERS][user3_id] = {
        "id": user3_id,
        "email": "michael.chen@company.com",
        "full_name": "Michael Chen",
        "role": "user",
        "status": "pending",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_USERS][user4_id] = {
        "id": user4_id,
        "email": "emily.wilson@company.com",
        "full_name": "Emily Wilson",
        "role": "viewer",
        "status": "active",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    doc1_id = str(uuid.uuid4())
    doc2_id = str(uuid.uuid4())
    doc3_id = str(uuid.uuid4())
    doc4_id = str(uuid.uuid4())
    doc5_id = str(uuid.uuid4())
    
    store[_DOCUMENTS][doc1_id] = {
        "id": doc1_id,
        "title": "Q4 Financial Report 2024",
        "description": "Quarterly financial report for Q4 2024 including revenue, expenses, and projections.",
        "file_name": "q4_financial_report_2024.pdf",
        "file_url": "/uploads/q4_financial_report_2024.pdf",
        "file_size": 2548000,
        "file_type": "application/pdf",
        "category": "report",
        "status": "approved",
        "uploaded_by": user2_id,
        "uploader_name": "Sarah Jones",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DOCUMENTS][doc2_id] = {
        "id": doc2_id,
        "title": "Vendor Service Agreement - TechCorp",
        "description": "Service agreement contract with TechCorp for cloud infrastructure services.",
        "file_name": "techcorp_service_agreement.pdf",
        "file_url": "/uploads/techcorp_service_agreement.pdf",
        "file_size": 1024000,
        "file_type": "application/pdf",
        "category": "contract",
        "status": "pending_review",
        "uploaded_by": user1_id,
        "uploader_name": "John Administrator",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DOCUMENTS][doc3_id] = {
        "id": doc3_id,
        "title": "Invoice #INV-2024-0892",
        "description": "Invoice for office supplies purchased in December 2024.",
        "file_name": "invoice_2024_0892.pdf",
        "file_url": "/uploads/invoice_2024_0892.pdf",
        "file_size": 256000,
        "file_type": "application/pdf",
        "category": "invoice",
        "status": "approved",
        "uploaded_by": user2_id,
        "uploader_name": "Sarah Jones",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DOCUMENTS][doc4_id] = {
        "id": doc4_id,
        "title": "Employee Handbook 2025",
        "description": "Updated employee handbook with new policies for 2025.",
        "file_name": "employee_handbook_2025.pdf",
        "file_url": "/uploads/employee_handbook_2025.pdf",
        "file_size": 5120000,
        "file_type": "application/pdf",
        "category": "policy",
        "status": "draft",
        "uploaded_by": user1_id,
        "uploader_name": "John Administrator",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DOCUMENTS][doc5_id] = {
        "id": doc5_id,
        "title": "Project Proposal - Mobile App Development",
        "description": "Proposal for new mobile application development project.",
        "file_name": "mobile_app_proposal.docx",
        "file_url": "/uploads/mobile_app_proposal.docx",
        "file_size": 890000,
        "file_type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "category": "other",
        "status": "rejected",
        "uploaded_by": user3_id,
        "uploader_name": "Michael Chen",
        "created_at": now,
        "updated_at": now,
    }
    
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())
    notif4_id = str(uuid.uuid4())
    
    store[_NOTIFICATIONS][notif1_id] = {
        "id": notif1_id,
        "user_id": user2_id,
        "type": "document_approved",
        "title": "Document Approved",
        "message": "Your document 'Q4 Financial Report 2024' has been approved.",
        "is_read": True,
        "reference_id": doc1_id,
        "reference_type": "document",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_NOTIFICATIONS][notif2_id] = {
        "id": notif2_id,
        "user_id": user1_id,
        "type": "document_uploaded",
        "title": "New Document Uploaded",
        "message": "A new document 'Vendor Service Agreement - TechCorp' requires your review.",
        "is_read": False,
        "reference_id": doc2_id,
        "reference_type": "document",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_NOTIFICATIONS][notif3_id] = {
        "id": notif3_id,
        "user_id": user3_id,
        "type": "document_rejected",
        "title": "Document Rejected",
        "message": "Your document 'Project Proposal - Mobile App Development' has been rejected.",
        "is_read": False,
        "reference_id": doc5_id,
        "reference_type": "document",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_NOTIFICATIONS][notif4_id] = {
        "id": notif4_id,
        "user_id": user1_id,
        "type": "user_registered",
        "title": "New User Registration",
        "message": "A new user 'Michael Chen' has registered and is pending approval.",
        "is_read": False,
        "reference_id": user3_id,
        "reference_type": "user",
        "created_at": now,
        "updated_at": now,
    }