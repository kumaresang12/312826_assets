import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    DocumentCreate, DocumentUpdate,
    FAQCreate, FAQUpdate
)


# Collection names
DOCUMENTS = "documents"
FAQS = "faqs"
NOTIFICATIONS = "notifications"
SUPPORT_CONTACTS = "support_contacts"

# FAQ category labels
FAQ_CATEGORY_LABELS = {
    "general": "General",
    "construct": "Construct",
    "projects": "Projects",
    "prompts": "Prompts",
    "agents": "Agents"
}


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "view_count": 0,
        "download_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[DOCUMENTS][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[DOCUMENTS].get(document_id)


def get_documents(
    store: dict[str, Any],
    category: str = None,
    search: str = None,
    sort_by: str = "published_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 6
) -> dict:
    items = list(store[DOCUMENTS].values())
    
    # Filter active only
    items = [i for i in items if i.get("is_active", True)]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Search in title and description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("title", "")).lower() or 
                 search_lower in str(i.get("description", "") or "").lower()]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[DOCUMENTS].get(document_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENTS]:
        return False
    del store[DOCUMENTS][document_id]
    return True


def view_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store[DOCUMENTS].get(document_id)
    if not record:
        return None
    record["view_count"] = record.get("view_count", 0) + 1
    record["updated_at"] = datetime.utcnow()
    return {
        "view_url": record["file_url"],
        "file_type": record["file_type"]
    }


def download_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store[DOCUMENTS].get(document_id)
    if not record:
        return None
    record["download_count"] = record.get("download_count", 0) + 1
    record["updated_at"] = datetime.utcnow()
    
    # Generate filename from title
    title = record.get("title", "document")
    file_type = record.get("file_type", "pdf")
    filename = f"{title.replace(' ', '_').lower()}.{file_type}"
    
    return {
        "download_url": record["file_url"],
        "filename": filename,
        "file_type": file_type
    }


# FAQ functions
def create_faq(store: dict[str, Any], data: FAQCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate display_order if not provided or 0
    display_order = data.display_order
    if display_order is None or display_order == 0:
        category_faqs = [f for f in store[FAQS].values() if f.get("category") == data.category]
        if category_faqs:
            max_order = max(f.get("display_order", 0) for f in category_faqs)
            display_order = max_order + 1
        else:
            display_order = 1
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "display_order": display_order,
        "created_at": now,
        "updated_at": now,
    }
    store[FAQS][record_id] = record
    return record


def get_faq(store: dict[str, Any], faq_id: str) -> Optional[dict]:
    return store[FAQS].get(faq_id)


def get_faqs(
    store: dict[str, Any],
    category: str = None,
    search: str = None,
    sort_by: str = "display_order",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[FAQS].values())
    
    # Filter active only
    items = [i for i in items if i.get("is_active", True)]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Search in question and answer
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("question", "")).lower() or 
                 search_lower in str(i.get("answer", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "display_order":
                return 0
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def update_faq(store: dict[str, Any], faq_id: str, data: FAQUpdate) -> Optional[dict]:
    record = store[FAQS].get(faq_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_faq(store: dict[str, Any], faq_id: str) -> bool:
    if faq_id not in store[FAQS]:
        return False
    del store[FAQS][faq_id]
    return True


def get_faq_categories(store: dict[str, Any]) -> dict:
    categories = []
    for cat_key, cat_label in FAQ_CATEGORY_LABELS.items():
        count = sum(1 for f in store[FAQS].values() 
                   if f.get("category") == cat_key and f.get("is_active", True))
        categories.append({
            "category": cat_key,
            "label": cat_label,
            "faq_count": count
        })
    return {"categories": categories}


# Notification functions
def get_notifications(
    store: dict[str, Any],
    is_read: bool = None,
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = list(store[NOTIFICATIONS].values())
    
    # Filter by is_read
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store[NOTIFICATIONS].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for record in store[NOTIFICATIONS].values():
        if not record.get("is_read", False):
            record["is_read"] = True
            count += 1
    return {"updated_count": count}


def get_unread_notification_count(store: dict[str, Any]) -> dict:
    count = sum(1 for n in store[NOTIFICATIONS].values() if not n.get("is_read", False))
    return {"unread_count": count}


# Support Contact functions
def get_support_contacts(store: dict[str, Any]) -> Optional[dict]:
    for contact in store[SUPPORT_CONTACTS].values():
        if contact.get("is_active", True):
            return {
                "email": contact.get("email"),
                "message": contact.get("message"),
                "phone": contact.get("phone"),
                "hours": contact.get("hours")
            }
    return None


# Global Search function
def global_search(
    store: dict[str, Any],
    q: str,
    search_type: str = None,
    limit: int = 5
) -> dict:
    documents = []
    faqs = []
    q_lower = q.lower()
    
    # Search documents
    if search_type is None or search_type == "all" or search_type == "documents":
        for doc in store[DOCUMENTS].values():
            if not doc.get("is_active", True):
                continue
            if (q_lower in str(doc.get("title", "")).lower() or 
                q_lower in str(doc.get("description", "") or "").lower()):
                documents.append(doc)
                if len(documents) >= limit:
                    break
    
    # Search FAQs
    if search_type is None or search_type == "all" or search_type == "faqs":
        for faq in store[FAQS].values():
            if not faq.get("is_active", True):
                continue
            if (q_lower in str(faq.get("question", "")).lower() or 
                q_lower in str(faq.get("answer", "")).lower()):
                faqs.append(faq)
                if len(faqs) >= limit:
                    break
    
    return {
        "documents": documents[:limit],
        "faqs": faqs[:limit],
        "total_results": len(documents) + len(faqs)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed documents
    if not store[DOCUMENTS]:
        today = date.today()
        
        doc1 = DocumentCreate(
            title="Getting Started with the Platform",
            description="A comprehensive guide to help new users get started with all platform features and functionalities.",
            category="user_guide",
            file_url="https://docs.example.com/getting-started.pdf",
            file_type="pdf",
            file_size_bytes=2450000,
            published_date=today - timedelta(days=30),
            is_active=True
        )
        create_document(store, doc1)
        
        doc2 = DocumentCreate(
            title="Project Management Walkthrough",
            description="Step-by-step walkthrough of the project management module showing how to create, manage, and track projects.",
            category="product_walkthrough",
            file_url="https://docs.example.com/project-walkthrough.mp4",
            file_type="video",
            file_size_bytes=125000000,
            published_date=today - timedelta(days=15),
            is_active=True
        )
        create_document(store, doc2)
        
        doc3 = DocumentCreate(
            title="Advanced Agent Configuration Training",
            description="In-depth training material covering advanced agent configuration, customization, and best practices.",
            category="training",
            file_url="https://docs.example.com/agent-training.pptx",
            file_type="pptx",
            file_size_bytes=8500000,
            published_date=today - timedelta(days=7),
            is_active=True
        )
        create_document(store, doc3)
        
        doc4 = DocumentCreate(
            title="API Integration Guide",
            description="Technical documentation for integrating with the platform API including authentication, endpoints, and examples.",
            category="user_guide",
            file_url="https://docs.example.com/api-guide.pdf",
            file_type="pdf",
            file_size_bytes=1850000,
            published_date=today - timedelta(days=45),
            is_active=True
        )
        create_document(store, doc4)
        
        doc5 = DocumentCreate(
            title="Prompt Engineering Best Practices",
            description="Learn how to write effective prompts for optimal AI responses and workflow automation.",
            category="training",
            file_url="https://docs.example.com/prompt-engineering.html",
            file_type="html",
            file_size_bytes=None,
            published_date=today - timedelta(days=3),
            is_active=True
        )
        create_document(store, doc5)
    
    # Seed FAQs
    if not store[FAQS]:
        faq1 = FAQCreate(
            question="How do I reset my password if I forgot it?",
            answer="You can reset your password by clicking the 'Forgot Password' link on the login page. Enter your registered email address and you will receive a password reset link. The link is valid for 24 hours.",
            category="general",
            display_order=1,
            is_active=True
        )
        create_faq(store, faq1)
        
        faq2 = FAQCreate(
            question="What are the different project statuses and what do they mean?",
            answer="Projects can have the following statuses: Draft (initial creation), Active (work in progress), On Hold (temporarily paused), Completed (finished successfully), and Archived (stored for reference). You can change status from the project settings page.",
            category="projects",
            display_order=1,
            is_active=True
        )
        create_faq(store, faq2)
        
        faq3 = FAQCreate(
            question="How do I create and configure a new agent in the system?",
            answer="To create a new agent, navigate to the Agents section and click 'Create New Agent'. Fill in the required fields including name, description, and capabilities. Configure the agent's behavior settings and assign it to relevant projects. Save your changes to activate the agent.",
            category="agents",
            display_order=1,
            is_active=True
        )
        create_faq(store, faq3)
        
        faq4 = FAQCreate(
            question="What is Construct and how does it help with automation?",
            answer="Construct is our workflow automation builder that allows you to create complex automation sequences without coding. It uses a visual drag-and-drop interface where you can connect various actions, conditions, and triggers to automate repetitive tasks.",
            category="construct",
            display_order=1,
            is_active=True
        )
        create_faq(store, faq4)
        
        faq5 = FAQCreate(
            question="How do I write effective prompts for better AI responses?",
            answer="Effective prompts should be clear, specific, and provide context. Include relevant details about your expected output format, any constraints, and examples if helpful. Use step-by-step instructions for complex tasks and iterate on your prompts based on the results.",
            category="prompts",
            display_order=1,
            is_active=True
        )
        create_faq(store, faq5)
        
        faq6 = FAQCreate(
            question="How can I contact customer support for urgent issues?",
            answer="For urgent issues, you can contact our support team via email at support@example.com or use the in-app chat feature during business hours (9 AM - 6 PM EST). For critical system outages, call our emergency hotline at 1-800-SUPPORT.",
            category="general",
            display_order=2,
            is_active=True
        )
        create_faq(store, faq6)
    
    # Seed notifications
    if not store[NOTIFICATIONS]:
        now = datetime.utcnow()
        
        notif1_id = str(uuid.uuid4())
        store[NOTIFICATIONS][notif1_id] = {
            "id": notif1_id,
            "title": "New Documentation Available",
            "message": "The latest API Integration Guide has been published. Check it out to learn about new endpoints and features.",
            "type": "info",
            "is_read": False,
            "link_url": "/documents",
            "created_at": now - timedelta(hours=2)
        }
        
        notif2_id = str(uuid.uuid4())
        store[NOTIFICATIONS][notif2_id] = {
            "id": notif2_id,
            "title": "Training Session Reminder",
            "message": "Don't forget: Advanced Agent Configuration training session starts tomorrow at 2 PM EST.",
            "type": "warning",
            "is_read": False,
            "link_url": None,
            "created_at": now - timedelta(hours=12)
        }
        
        notif3_id = str(uuid.uuid4())
        store[NOTIFICATIONS][notif3_id] = {
            "id": notif3_id,
            "title": "System Maintenance Complete",
            "message": "Scheduled maintenance has been completed successfully. All systems are now operational.",
            "type": "success",
            "is_read": True,
            "link_url": None,
            "created_at": now - timedelta(days=1)
        }
        
        notif4_id = str(uuid.uuid4())
        store[NOTIFICATIONS][notif4_id] = {
            "id": notif4_id,
            "title": "FAQ Section Updated",
            "message": "New FAQs have been added to the Prompts and Agents categories. Review them for helpful tips.",
            "type": "info",
            "is_read": False,
            "link_url": "/faqs",
            "created_at": now - timedelta(days=2)
        }
    
    # Seed support contacts
    if not store[SUPPORT_CONTACTS]:
        contact_id = str(uuid.uuid4())
        now = datetime.utcnow()
        store[SUPPORT_CONTACTS][contact_id] = {
            "id": contact_id,
            "email": "support@helpplatform.com",
            "message": "Our support team is here to help! Reach out with any questions about using the platform, technical issues, or feature requests. We typically respond within 24 hours during business days.",
            "phone": "1-800-HELP-NOW",
            "hours": "Monday - Friday, 9:00 AM - 6:00 PM EST",
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }