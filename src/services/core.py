import uuid
import random
import hashlib
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import CustomerCreateRequest, CustomerUpdateRequest, DocumentUpdateRequest
from src.database import get_store

_CUSTOMERS_COLLECTION = "customers"
_DOCUMENTS_COLLECTION = "documents"
_VERIFICATION_LOGS_COLLECTION = "verification_logs"

# Customer functions
def _generate_customer_id(store: dict[str, Any]) -> str:
    count = len(store[_CUSTOMERS_COLLECTION])
    return f"RAJ-{count + 1:010d}"

def _generate_otp() -> str:
    return f"{random.randint(100000, 999999)}"

def _hash_otp(otp: str) -> str:
    return hashlib.sha256(otp.encode()).hexdigest()

def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    # Check for duplicate email or mobile
    for customer in store[_CUSTOMERS_COLLECTION].values():
        if customer["email"] == data.email:
            raise ValueError("Email already exists")
        if customer["mobile_number"] == data.mobile_number:
            raise ValueError("Mobile number already exists")
    
    record_id = str(uuid.uuid4())
    customer_id = _generate_customer_id(store)
    otp = _generate_otp()
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_id": customer_id,
        **data.model_dump(),
        "date_of_birth": data.date_of_birth.isoformat(),
        "status": "pending",
        "mobile_verified": False,
        "email_verified": False,
        "otp_secret": _hash_otp(otp),
        "otp_expires_at": now + timedelta(minutes=10),
        "otp_attempts": 0,
        "created_at": now,
        "updated_at": now
    }
    store[_CUSTOMERS_COLLECTION][record_id] = record
    
    # Log OTP sent event
    _create_verification_log(store, record_id, "otp_sent", {
        "channel": "sms",
        "mobile_number": data.mobile_number,
        "otp_expires_at": record["otp_expires_at"].isoformat()
    }, "system", "")
    
    return record

def get_customers(store: dict[str, Any], status: str = None, search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search in name, email, mobile_number
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("mobile_number", "")).lower()
        )]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMERS_COLLECTION].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    record = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def verify_customer_otp(store: dict[str, Any], customer_id: str, otp: str, channel: str, ip_address: str, user_agent: str) -> Optional[dict]:
    record = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None
    
    # Check if OTP is expired
    if not record.get("otp_expires_at") or record["otp_expires_at"] < datetime.utcnow():
        raise ValueError("OTP has expired")
    
    # Check attempts
    if record.get("otp_attempts", 0) >= 3:
        raise ValueError("Maximum OTP attempts exceeded")
    
    # Verify OTP
    if record.get("otp_secret") != _hash_otp(otp):
        record["otp_attempts"] = record.get("otp_attempts", 0) + 1
        raise ValueError("Invalid OTP")
    
    # Mark as verified
    if channel == "sms":
        record["mobile_verified"] = True
    elif channel == "email":
        record["email_verified"] = True
    
    # If both mobile and email are verified, mark customer as verified
    if record["mobile_verified"] and record["email_verified"]:
        record["status"] = "verified"
        _create_verification_log(store, customer_id, "profile_completed", {
            "verification_method": "otp",
            "channels": ["sms", "email"]
        }, ip_address, user_agent)
    
    # Clear OTP data
    record["otp_secret"] = None
    record["otp_expires_at"] = None
    record["otp_attempts"] = 0
    record["updated_at"] = datetime.utcnow()
    
    # Log verification event
    _create_verification_log(store, customer_id, "otp_verified", {
        "channel": channel,
        "verified_field": "mobile_number" if channel == "sms" else "email"
    }, ip_address, user_agent)
    
    return record

def resend_customer_otp(store: dict[str, Any], customer_id: str, channel: str, ip_address: str, user_agent: str) -> Optional[dict]:
    record = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None
    
    # Generate new OTP
    otp = _generate_otp()
    now = datetime.utcnow()
    next_retry = now + timedelta(hours=1)
    
    record["otp_secret"] = _hash_otp(otp)
    record["otp_expires_at"] = now + timedelta(minutes=10)
    record["otp_attempts"] = 0
    record["updated_at"] = now
    
    # Log OTP sent event
    _create_verification_log(store, customer_id, "otp_sent", {
        "channel": channel,
        "resend": True,
        "otp_expires_at": record["otp_expires_at"].isoformat()
    }, ip_address, user_agent)
    
    return {
        "message": f"OTP sent via {channel}",
        "next_retry_at": next_retry.isoformat() + "Z"
    }

# Document functions
def create_document(store: dict[str, Any], customer_id: str, document_type: str, file_content: bytes, file_name: str, ip_address: str, user_agent: str) -> Optional[dict]:
    # Verify customer exists
    if customer_id not in store[_CUSTOMERS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate file storage (in real app, would upload to cloud storage)
    file_url = f"/api/v1/documents/{record_id}/download"
    
    # Simulate OCR extraction
    extracted_data = None
    if document_type == "national_id":
        extracted_data = {
            "id_number": f"ID{random.randint(100000, 999999)}",
            "full_name": "John Doe",
            "date_of_birth": "1990-01-01"
        }
    elif document_type == "passport":
        extracted_data = {
            "passport_number": f"P{random.randint(1000000, 9999999)}",
            "full_name": "John Doe",
            "nationality": "Country",
            "expiry_date": "2030-12-31"
        }
    elif document_type == "driving_license":
        extracted_data = {
            "license_number": f"DL{random.randint(100000, 999999)}",
            "full_name": "John Doe",
            "vehicle_class": "B",
            "expiry_date": "2028-12-31"
        }
    
    record = {
        "id": record_id,
        "customer_id": customer_id,
        "document_type": document_type,
        "file_url": file_url,
        "file_name": file_name or f"document_{record_id}",
        "file_size": len(file_content),
        "status": "processing",
        "extracted_data": extracted_data,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    
    # Log document upload event
    _create_verification_log(store, customer_id, "document_uploaded", {
        "document_id": record_id,
        "document_type": document_type,
        "file_name": file_name,
        "file_size": len(file_content)
    }, ip_address, user_agent)
    
    # Auto-verify document (simulate successful OCR)
    record["status"] = "verified"
    _create_verification_log(store, customer_id, "document_verified", {
        "document_id": record_id,
        "document_type": document_type,
        "verification_method": "ocr",
        "extracted_data": extracted_data
    }, "system", "")
    
    return record

def get_documents(store: dict[str, Any], customer_id: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filter by customer_id
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "documents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdateRequest) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Log document verification if status changed to verified
    if data.status == "verified":
        _create_verification_log(store, record["customer_id"], "document_verified", {
            "document_id": document_id,
            "document_type": record["document_type"],
            "verification_method": "manual",
            "reviewer_action": "approved"
        }, "system", "")
    
    return record

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

# Verification log functions
def _create_verification_log(store: dict[str, Any], customer_id: str, event_type: str, event_data: dict, ip_address: str, user_agent: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_id": customer_id,
        "event_type": event_type,
        "event_data": event_data,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "created_at": now
    }
    store[_VERIFICATION_LOGS_COLLECTION][record_id] = record
    return record

def get_verification_logs(store: dict[str, Any], customer_id: str = None, event_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_VERIFICATION_LOGS_COLLECTION].values())
    
    # Filter by customer_id
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Filter by event_type
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "logs": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_CUSTOMERS_COLLECTION]:
        return  # Already seeded
    
    from datetime import date
    
    # Create sample customers
    customers_data = [
        {
            "name": "Alice Johnson",
            "mobile_number": "+1234567890",
            "email": "alice.johnson@example.com",
            "address": "123 Main Street, New York, NY 10001",
            "date_of_birth": date(1990, 5, 15)
        },
        {
            "name": "Bob Smith",
            "mobile_number": "+1234567891", 
            "email": "bob.smith@example.com",
            "address": "456 Oak Avenue, Los Angeles, CA 90210",
            "date_of_birth": date(1985, 8, 22)
        },
        {
            "name": "Carol Brown",
            "mobile_number": "+1234567892",
            "email": "carol.brown@example.com", 
            "address": "789 Pine Road, Chicago, IL 60601",
            "date_of_birth": date(1992, 12, 10)
        },
        {
            "name": "David Wilson",
            "mobile_number": "+1234567893",
            "email": "david.wilson@example.com",
            "address": "321 Elm Street, Houston, TX 77001", 
            "date_of_birth": date(1988, 3, 7)
        }
    ]
    
    created_customers = []
    for customer_data in customers_data:
        try:
            customer = create_customer(store, CustomerCreateRequest(**customer_data))
            created_customers.append(customer)
        except ValueError:
            # Skip duplicates during seeding
            pass
    
    # Create sample documents for some customers
    if created_customers:
        sample_file_content = b"sample document content"
        
        # Create documents for first two customers
        for i, customer in enumerate(created_customers[:2]):
            doc_types = ["national_id", "passport", "driving_license"]
            doc_type = doc_types[i % len(doc_types)]
            
            create_document(
                store, 
                customer["id"], 
                doc_type, 
                sample_file_content,
                f"sample_{doc_type}_{i+1}.pdf",
                "127.0.0.1",
                "SeedDataAgent/1.0"
            )