import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException, UploadFile
from src.schemas import VendorCreateRequest, VendorUpdateRequest, DocumentUpdateRequest
from src.database import get_store

_VENDORS_COLLECTION = "vendors"
_DOCUMENTS_COLLECTION = "documents"

# Vendor functions
def _next_vendor_number(store: dict[str, Any]) -> str:
    count = len(store[_VENDORS_COLLECTION])
    return f"VEN-{count + 1:03d}"

def _calculate_compliance_score(store: dict[str, Any], vendor_id: str) -> int:
    """Calculate compliance score based on valid documents in required categories"""
    required_categories = ["tax", "insurance", "legal", "banking", "certification"]
    documents = [doc for doc in store[_DOCUMENTS_COLLECTION].values() 
                if doc["vendor_id"] == vendor_id and doc["status"] == "valid"]
    
    covered_categories = set(doc["category"] for doc in documents)
    return int((len(covered_categories) / len(required_categories)) * 100)

def _get_documents_count(store: dict[str, Any], vendor_id: str) -> int:
    """Count documents for a vendor"""
    return len([doc for doc in store[_DOCUMENTS_COLLECTION].values() 
               if doc["vendor_id"] == vendor_id])

def create_vendor(store: dict[str, Any], data: VendorCreateRequest) -> dict:
    # Check tax_id uniqueness
    existing = [v for v in store[_VENDORS_COLLECTION].values() if v["tax_id"] == data.tax_id]
    if existing:
        raise HTTPException(status_code=422, detail="Tax ID already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "vendor_number": _next_vendor_number(store),
        **data.model_dump(),
        "status": "pending",
        "compliance_score": 0,
        "documents_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_VENDORS_COLLECTION][record_id] = record
    return record

def get_vendors(store: dict[str, Any], search: str = None, status: str = None,
                business_type: str = None, category: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_VENDORS_COLLECTION].values())

    # Update computed fields
    for item in items:
        item["compliance_score"] = _calculate_compliance_score(store, item["id"])
        item["documents_count"] = _get_documents_count(store, item["id"])

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("company_name", "").lower() or
            search_lower in i.get("primary_contact_name", "").lower()
        )]

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if business_type:
        items = [i for i in items if i.get("business_type") == business_type]
    if category:
        items = [i for i in items if category.lower() in i.get("category", "").lower()]

    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "vendors": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    vendor = store[_VENDORS_COLLECTION].get(vendor_id)
    if vendor:
        vendor["compliance_score"] = _calculate_compliance_score(store, vendor_id)
        vendor["documents_count"] = _get_documents_count(store, vendor_id)
    return vendor

def update_vendor(store: dict[str, Any], vendor_id: str, data: VendorUpdateRequest) -> Optional[dict]:
    record = store[_VENDORS_COLLECTION].get(vendor_id)
    if not record:
        return None
    
    # Check tax_id uniqueness if being updated
    update_data = data.model_dump(exclude_unset=True)
    if "tax_id" in update_data:
        existing = [v for v in store[_VENDORS_COLLECTION].values() 
                   if v["tax_id"] == update_data["tax_id"] and v["id"] != vendor_id]
        if existing:
            raise HTTPException(status_code=422, detail="Tax ID already exists")
    
    for field, value in update_data.items():
        if field != "status":  # Status is immutable, use separate endpoint
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    record["compliance_score"] = _calculate_compliance_score(store, vendor_id)
    record["documents_count"] = _get_documents_count(store, vendor_id)
    return record

def delete_vendor(store: dict[str, Any], vendor_id: str) -> bool:
    if vendor_id not in store[_VENDORS_COLLECTION]:
        return False
    
    # Delete all associated documents
    doc_ids_to_delete = [doc_id for doc_id, doc in store[_DOCUMENTS_COLLECTION].items()
                        if doc["vendor_id"] == vendor_id]
    for doc_id in doc_ids_to_delete:
        del store[_DOCUMENTS_COLLECTION][doc_id]
    
    del store[_VENDORS_COLLECTION][vendor_id]
    return True

def update_vendor_status(store: dict[str, Any], vendor_id: str, status: str, notes: str = None) -> Optional[dict]:
    record = store[_VENDORS_COLLECTION].get(vendor_id)
    if not record:
        return None
    
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    return record

# Document functions
def _calculate_file_hash(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()

def _is_expired(expiration_date: Optional[date]) -> bool:
    if not expiration_date:
        return False
    return expiration_date < date.today()

def _days_until_expiry(expiration_date: Optional[date]) -> Optional[int]:
    if not expiration_date:
        return None
    delta = expiration_date - date.today()
    return delta.days

def _validate_file(file: UploadFile) -> None:
    # Check file size (10MB limit)
    MAX_FILE_SIZE = 10 * 1024 * 1024
    if file.size and file.size > MAX_FILE_SIZE:
        raise HTTPException(status_code=422, detail="File size exceeds 10MB limit")
    
    # Check MIME type
    allowed_types = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/jpeg",
        "image/png"
    ]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=422, detail="Unsupported file type")

def upload_document(store: dict[str, Any], vendor_id: str, category: str, 
                   document_type: str, file: UploadFile, expiration_date: str = None,
                   issuing_authority: str = None, reference_number: str = None,
                   notes: str = None) -> dict:
    # Validate vendor exists
    if vendor_id not in store[_VENDORS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Vendor not found")
    
    # Validate file
    _validate_file(file)
    
    # Read file content
    content = file.file.read()
    file_hash = _calculate_file_hash(content)
    
    # Check for duplicate hash for same vendor/category
    existing_docs = [doc for doc in store[_DOCUMENTS_COLLECTION].values()
                    if doc["vendor_id"] == vendor_id and doc["category"] == category 
                    and doc["file_hash"] == file_hash]
    if existing_docs:
        raise HTTPException(status_code=422, detail="Duplicate file already exists for this vendor and category")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Parse expiration date
    exp_date = None
    if expiration_date:
        try:
            exp_date = datetime.strptime(expiration_date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid expiration date format")
    
    record = {
        "id": record_id,
        "vendor_id": vendor_id,
        "category": category,
        "document_type": document_type,
        "filename": file.filename,
        "file_size": len(content),
        "mime_type": file.content_type,
        "file_hash": file_hash,
        "file_content": content,  # Store in memory
        "expiration_date": exp_date,
        "issuing_authority": issuing_authority,
        "reference_number": reference_number,
        "notes": notes,
        "status": "pending",
        "is_expired": _is_expired(exp_date),
        "days_until_expiry": _days_until_expiry(exp_date),
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_documents(store: dict[str, Any], vendor_id: str = None, category: str = None,
                 document_type: str = None, status: str = None, expiring_soon: bool = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())

    # Update computed fields
    for item in items:
        item["is_expired"] = _is_expired(item.get("expiration_date"))
        item["days_until_expiry"] = _days_until_expiry(item.get("expiration_date"))

    # Filters
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    if category:
        items = [i for i in items if i.get("category") == category]
    if document_type:
        items = [i for i in items if document_type.lower() in i.get("document_type", "").lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if expiring_soon is True:
        expiry_threshold = date.today() + timedelta(days=30)
        items = [i for i in items if i.get("expiration_date") and i["expiration_date"] <= expiry_threshold]

    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "expiration_date":
        items.sort(key=lambda i: i.get("expiration_date") or date.max, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)

    # Remove file content from response
    for item in items:
        item.pop("file_content", None)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "documents": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if document:
        doc_copy = document.copy()
        doc_copy["is_expired"] = _is_expired(document.get("expiration_date"))
        doc_copy["days_until_expiry"] = _days_until_expiry(document.get("expiration_date"))
        doc_copy.pop("file_content", None)  # Don't include content in metadata response
        return doc_copy
    return None

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdateRequest) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    record["is_expired"] = _is_expired(record.get("expiration_date"))
    record["days_until_expiry"] = _days_until_expiry(record.get("expiration_date"))
    
    result = record.copy()
    result.pop("file_content", None)
    return result

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

def download_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    return {
        "content": document["file_content"],
        "filename": document["filename"],
        "mime_type": document["mime_type"]
    }

def update_document_status(store: dict[str, Any], document_id: str, status: str, notes: str = None) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate vendor compliance score
    vendor_id = record["vendor_id"]
    vendor = store[_VENDORS_COLLECTION].get(vendor_id)
    if vendor:
        vendor["compliance_score"] = _calculate_compliance_score(store, vendor_id)
    
    result = record.copy()
    result.pop("file_content", None)
    return result

# Compliance status function
def get_compliance_status(store: dict[str, Any], vendor_id: str = None, category: str = None) -> dict:
    vendors = list(store[_VENDORS_COLLECTION].values())
    documents = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filter by vendor_id if provided
    if vendor_id:
        vendors = [v for v in vendors if v["id"] == vendor_id]
        documents = [d for d in documents if d["vendor_id"] == vendor_id]
    
    # Filter documents by category if provided
    if category:
        documents = [d for d in documents if d["category"] == category]
    
    # Count vendors by status
    vendor_status_counts = {}
    for status in ["pending", "in_progress", "approved", "rejected"]:
        vendor_status_counts[f"{status}_vendors"] = len([v for v in vendors if v["status"] == status])
    
    # Count documents by status
    doc_status_counts = {}
    for status in ["pending", "valid", "expired", "rejected"]:
        doc_status_counts[f"{status}_documents"] = len([d for d in documents if d["status"] == status])
    
    # Count expiring soon (within 30 days)
    expiry_threshold = date.today() + timedelta(days=30)
    expiring_soon = len([d for d in documents 
                        if d.get("expiration_date") and d["expiration_date"] <= expiry_threshold])
    
    # Category breakdown
    category_breakdown = {}
    for cat in ["tax", "insurance", "legal", "banking", "certification"]:
        category_breakdown[cat] = len([d for d in documents if d["category"] == cat])
    
    return {
        "total_vendors": len(vendors),
        **vendor_status_counts,
        "total_documents": len(documents),
        **doc_status_counts,
        "expiring_soon": expiring_soon,
        "category_breakdown": category_breakdown
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_VENDORS_COLLECTION]:
        return  # Already seeded
    
    # Create sample vendors
    vendor_data = [
        {
            "company_name": "TechCorp Solutions",
            "tax_id": "12-3456789",
            "business_type": "corporation",
            "primary_contact_name": "John Smith",
            "primary_contact_email": "john.smith@techcorp.com",
            "primary_contact_phone": "+1-555-0101",
            "address": "123 Tech Street, San Francisco, CA 94105",
            "category": "Technology Services",
            "payment_terms": "Net 30"
        },
        {
            "company_name": "Global Manufacturing LLC",
            "tax_id": "98-7654321",
            "business_type": "llc",
            "primary_contact_name": "Sarah Johnson",
            "primary_contact_email": "s.johnson@globalmfg.com",
            "address": "456 Industrial Blvd, Detroit, MI 48201",
            "category": "Manufacturing",
            "payment_terms": "Net 45"
        },
        {
            "company_name": "Creative Design Partners",
            "tax_id": "55-9876543",
            "business_type": "partnership",
            "primary_contact_name": "Mike Chen",
            "primary_contact_email": "mike@creativedesign.com",
            "address": "789 Art District, Austin, TX 73301",
            "category": "Design Services",
            "payment_terms": "Net 15"
        },
        {
            "company_name": "Consulting Experts Inc",
            "tax_id": "33-1122334",
            "business_type": "corporation",
            "primary_contact_name": "Lisa Martinez",
            "primary_contact_email": "lisa.martinez@consultingexperts.com",
            "address": "321 Business Center, New York, NY 10001",
            "category": "Professional Services",
            "payment_terms": "Net 30"
        }
    ]
    
    for data in vendor_data:
        create_vendor(store, VendorCreateRequest(**data))