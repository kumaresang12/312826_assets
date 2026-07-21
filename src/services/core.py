import uuid
import hashlib
import secrets
import bcrypt
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import CustomerCreateRequest, CustomerUpdateRequest
from src.database import get_store

_CUSTOMERS_COLLECTION = "customers"
_VERIFICATION_TOKENS_COLLECTION = "email_verification_tokens"
_NOTIFICATIONS_COLLECTION = "notifications"
_AUDIT_LOGS_COLLECTION = "audit_logs"

def _hash_password(password: str) -> str:
    """Hash password using bcrypt with 12 rounds."""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(rounds=12)).decode('utf-8')

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against bcrypt hash."""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def _generate_verification_token() -> tuple[str, str]:
    """Generate verification token and its hash."""
    raw_token = secrets.token_hex(32)  # 64 character hex string
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
    return raw_token, token_hash

def _calculate_risk_score(email: str, registration_ip: Optional[str] = None) -> tuple[int, dict]:
    """Calculate risk score based on email and IP."""
    score = 0
    flags = {}
    
    # Email domain reputation (0-30 points)
    domain = email.split('@')[1].lower() if '@' in email else ''
    if domain in ['tempmail.com', '10minutemail.com', 'guerrillamail.com']:
        score += 30
        flags['suspicious_domain'] = True
    elif domain in ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com']:
        score += 5  # Common domains have slight risk
    
    # Simple heuristics for demonstration
    if len(email.split('@')[0]) < 3:  # Very short local part
        score += 10
        flags['short_username'] = True
    
    # IP reputation check (0-40 points) - simplified
    if registration_ip:
        # In real implementation, check against threat intelligence feeds
        if registration_ip.startswith('192.168.') or registration_ip.startswith('10.'):
            score += 5  # Private IP ranges
        else:
            score += 0  # Assume public IPs are normal for demo
    
    return min(score, 100), flags

def _create_audit_log(store: dict[str, Any], customer_id: Optional[str], action_type: str, 
                     description: str, ip_address: Optional[str] = None, 
                     user_agent: Optional[str] = None, metadata: Optional[dict] = None) -> dict:
    """Create an audit log entry."""
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get customer email if customer_id provided
    customer_email = None
    if customer_id and customer_id in store[_CUSTOMERS_COLLECTION]:
        customer_email = store[_CUSTOMERS_COLLECTION][customer_id].get("email")
    
    log = {
        "id": log_id,
        "customer_id": customer_id,
        "customer_email": customer_email,
        "action_type": action_type,
        "description": description,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "metadata": metadata,
        "created_at": now,
    }
    
    store[_AUDIT_LOGS_COLLECTION][log_id] = log
    return log

def _send_verification_email(store: dict[str, Any], customer_id: str, email: str, token: str) -> dict:
    """Create a verification email notification."""
    notification_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    notification = {
        "id": notification_id,
        "customer_id": customer_id,
        "customer_email": email,
        "notification_type": "verification_email",
        "channel": "smtp",
        "status": "sent",  # Simulate immediate sending for demo
        "subject": "Verify your email address",
        "template_id": "verification_template_v1",
        "error_message": None,
        "retry_count": 0,
        "sent_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_NOTIFICATIONS_COLLECTION][notification_id] = notification
    return notification

def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    """Create a new customer with verification token and audit log."""
    # Check if email already exists
    for customer in store[_CUSTOMERS_COLLECTION].values():
        if customer["email"].lower() == data.email.lower():
            raise ValueError("Email already registered")
    
    customer_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = _hash_password(data.password)
    
    # Calculate risk score
    risk_score, risk_flags = _calculate_risk_score(data.email)
    
    # Create customer record
    customer_data = data.model_dump()
    del customer_data["password"]  # Remove plain password
    
    customer = {
        "id": customer_id,
        **customer_data,
        "password_hash": password_hash,
        "email_verified": False,
        "email_verified_at": None,
        "account_status": "pending",
        "is_active": False,  # computed: account_status == 'active' AND email_verified
        "risk_score": risk_score,
        "risk_flags": risk_flags if risk_flags else None,
        "gdpr_consent_timestamp": now if data.gdpr_consent else None,
        "registration_ip_address": "203.0.113.1",  # Demo IP
        "user_agent": "Mozilla/5.0 (demo user agent)",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CUSTOMERS_COLLECTION][customer_id] = customer
    
    # Generate verification token
    raw_token, token_hash = _generate_verification_token()
    expires_at = now + timedelta(hours=24)
    
    token_record = {
        "id": str(uuid.uuid4()),
        "customer_id": customer_id,
        "token_hash": token_hash,
        "expires_at": expires_at,
        "used_at": None,
        "created_at": now,
    }
    
    store[_VERIFICATION_TOKENS_COLLECTION][token_record["id"]] = token_record
    
    # Send verification email
    _send_verification_email(store, customer_id, data.email, raw_token)
    
    # Create audit log
    _create_audit_log(
        store, customer_id, "registration",
        f"Customer registered with email {data.email}",
        ip_address="203.0.113.1",
        user_agent="Mozilla/5.0 (demo user agent)",
        metadata={"registration_source": data.registration_source}
    )
    
    return customer

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    """Get a customer by ID."""
    customer = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if customer:
        # Compute is_active
        customer = customer.copy()
        customer["is_active"] = (
            customer["account_status"] == "active" and 
            customer["email_verified"] == True
        )
    return customer

def get_customers(store: dict[str, Any], search: Optional[str] = None,
                 account_status: Optional[str] = None,
                 email_verified: Optional[bool] = None,
                 registration_source: Optional[str] = None,
                 risk_score_min: Optional[int] = None,
                 risk_score_max: Optional[int] = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 25) -> dict:
    """Get customers with filtering, sorting, and pagination."""
    items = list(store[_CUSTOMERS_COLLECTION].values())
    
    # Search on email, first_name, last_name
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in i.get("email", "").lower() or
                search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower())
        ]
    
    # Filter by account_status
    if account_status:
        items = [i for i in items if i.get("account_status") == account_status]
    
    # Filter by email_verified
    if email_verified is not None:
        items = [i for i in items if i.get("email_verified") == email_verified]
    
    # Filter by registration_source
    if registration_source:
        items = [i for i in items if i.get("registration_source") == registration_source]
    
    # Filter by risk_score range
    if risk_score_min is not None:
        items = [i for i in items if i.get("risk_score", 0) >= risk_score_min]
    if risk_score_max is not None:
        items = [i for i in items if i.get("risk_score", 0) <= risk_score_max]
    
    # Compute is_active for all items
    for item in items:
        item["is_active"] = (
            item["account_status"] == "active" and 
            item["email_verified"] == True
        )
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "email":
        items.sort(key=lambda i: i.get("email") or "", reverse=reverse)
    elif sort_by == "risk_score":
        items.sort(key=lambda i: i.get("risk_score") or 0, reverse=reverse)
    elif sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "customers": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    """Update a customer's mutable fields."""
    customer = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return None
    
    # Track changes for audit log
    changes = {}
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if customer.get(field) != value:
            changes[field] = {"from": customer.get(field), "to": value}
            customer[field] = value
    
    if changes:
        customer["updated_at"] = datetime.utcnow()
        
        # Recompute is_active if account_status changed
        customer["is_active"] = (
            customer["account_status"] == "active" and 
            customer["email_verified"] == True
        )
        
        # Create audit log
        _create_audit_log(
            store, customer_id, "profile_update",
            f"Customer profile updated: {', '.join(changes.keys())}",
            metadata={"changes": changes}
        )
    
    return customer

def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    """Soft delete a customer by setting status to deleted."""
    customer = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return False
    
    customer["account_status"] = "deleted"
    customer["updated_at"] = datetime.utcnow()
    customer["is_active"] = False
    
    # Invalidate verification tokens
    for token in store[_VERIFICATION_TOKENS_COLLECTION].values():
        if token["customer_id"] == customer_id and not token["used_at"]:
            token["used_at"] = datetime.utcnow()
    
    # Create audit log
    _create_audit_log(
        store, customer_id, "profile_update",
        "Customer account deleted"
    )
    
    return True

def verify_email(store: dict[str, Any], token: str, email: str) -> Optional[dict]:
    """Verify email address using token."""
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    now = datetime.utcnow()
    
    # Find matching token
    matching_token = None
    for token_record in store[_VERIFICATION_TOKENS_COLLECTION].values():
        if (token_record["token_hash"] == token_hash and 
            not token_record["used_at"] and 
            token_record["expires_at"] > now):
            matching_token = token_record
            break
    
    if not matching_token:
        return None
    
    # Get customer
    customer = store[_CUSTOMERS_COLLECTION].get(matching_token["customer_id"])
    if not customer or customer["email"].lower() != email.lower():
        return None
    
    # Mark token as used
    matching_token["used_at"] = now
    
    # Update customer
    customer["email_verified"] = True
    customer["email_verified_at"] = now
    customer["account_status"] = "active"
    customer["is_active"] = True
    customer["updated_at"] = now
    
    # Create audit log
    _create_audit_log(
        store, customer["id"], "verification",
        "Email address verified successfully"
    )
    
    # Send welcome email if marketing consent
    if customer.get("marketing_consent"):
        welcome_notification = {
            "id": str(uuid.uuid4()),
            "customer_id": customer["id"],
            "customer_email": customer["email"],
            "notification_type": "welcome_email",
            "channel": "sendgrid",
            "status": "sent",
            "subject": "Welcome to our platform!",
            "template_id": "welcome_template_v1",
            "error_message": None,
            "retry_count": 0,
            "sent_at": now,
            "created_at": now,
            "updated_at": now,
        }
        store[_NOTIFICATIONS_COLLECTION][welcome_notification["id"]] = welcome_notification
    
    return {"customer_id": customer["id"]}

def resend_verification(store: dict[str, Any], email: str) -> bool:
    """Resend verification email."""
    # Find customer by email
    customer = None
    for c in store[_CUSTOMERS_COLLECTION].values():
        if c["email"].lower() == email.lower():
            customer = c
            break
    
    if not customer:
        return False
    
    if customer["email_verified"]:
        return False  # Already verified
    
    # Invalidate existing tokens
    for token in store[_VERIFICATION_TOKENS_COLLECTION].values():
        if token["customer_id"] == customer["id"] and not token["used_at"]:
            token["used_at"] = datetime.utcnow()
    
    # Generate new token
    raw_token, token_hash = _generate_verification_token()
    now = datetime.utcnow()
    expires_at = now + timedelta(hours=24)
    
    token_record = {
        "id": str(uuid.uuid4()),
        "customer_id": customer["id"],
        "token_hash": token_hash,
        "expires_at": expires_at,
        "used_at": None,
        "created_at": now,
    }
    
    store[_VERIFICATION_TOKENS_COLLECTION][token_record["id"]] = token_record
    
    # Send new verification email
    _send_verification_email(store, customer["id"], email, raw_token)
    
    # Create audit log
    _create_audit_log(
        store, customer["id"], "verification",
        "Verification email resent"
    )
    
    return True

def get_notifications(store: dict[str, Any], customer_id: Optional[str] = None,
                     notification_type: Optional[str] = None,
                     status: Optional[str] = None,
                     channel: Optional[str] = None,
                     sort_by: str = "created_at", order: str = "desc",
                     page: int = 1, page_size: int = 25) -> dict:
    """Get notifications with filtering, sorting, and pagination."""
    items = list(store[_NOTIFICATIONS_COLLECTION].values())
    
    # Filter by customer_id
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Filter by notification_type
    if notification_type:
        items = [i for i in items if i.get("notification_type") == notification_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by channel
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
    # Add customer_email to each notification
    for item in items:
        customer = store[_CUSTOMERS_COLLECTION].get(item["customer_id"])
        item["customer_email"] = customer["email"] if customer else "unknown"
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "sent_at":
        items.sort(key=lambda i: i.get("sent_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "notifications": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def retry_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Retry a failed notification."""
    notification = store[_NOTIFICATIONS_COLLECTION].get(notification_id)
    if not notification:
        return None
    
    if notification["status"] != "failed" or notification["retry_count"] >= 5:
        return None  # Can only retry failed notifications with < 5 attempts
    
    # Reset for retry
    notification["status"] = "pending"
    notification["retry_count"] += 1
    notification["error_message"] = None
    notification["updated_at"] = datetime.utcnow()
    
    # Simulate retry processing - set to sent for demo
    notification["status"] = "sent"
    notification["sent_at"] = datetime.utcnow()
    
    return notification

def get_audit_logs(store: dict[str, Any], customer_id: Optional[str] = None,
                  action_type: Optional[str] = None,
                  from_date: Optional[date] = None,
                  to_date: Optional[date] = None,
                  page: int = 1, page_size: int = 25) -> dict:
    """Get audit logs with filtering and pagination."""
    items = list(store[_AUDIT_LOGS_COLLECTION].values())
    
    # Filter by customer_id
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Filter by action_type
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    
    # Filter by date range
    if from_date:
        from_datetime = datetime.combine(from_date, datetime.min.time())
        items = [i for i in items if i.get("created_at", datetime.min) >= from_datetime]
    
    if to_date:
        to_datetime = datetime.combine(to_date, datetime.max.time())
        items = [i for i in items if i.get("created_at", datetime.max) <= to_datetime]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "audit_logs": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_CUSTOMERS_COLLECTION]:
        return  # Already seeded
    
    # Create sample customers
    from src.schemas import CustomerCreateRequest
    
    sample_customers = [
        CustomerCreateRequest(
            email="alice.johnson@example.com",
            password="SecurePass123!",
            first_name="Alice",
            last_name="Johnson",
            phone="+1-555-0101",
            gdpr_consent=True,
            marketing_consent=True,
            registration_source="web"
        ),
        CustomerCreateRequest(
            email="bob.smith@techcorp.com",
            password="MyPassword456#",
            first_name="Bob",
            last_name="Smith",
            phone="+1-555-0102",
            gdpr_consent=True,
            marketing_consent=False,
            registration_source="mobile"
        ),
        CustomerCreateRequest(
            email="carol.williams@startup.io",
            password="StrongAuth789$",
            first_name="Carol",
            last_name="Williams",
            gdpr_consent=True,
            marketing_consent=True,
            ccpa_opt_out=True,
            registration_source="referral"
        ),
        CustomerCreateRequest(
            email="david.brown@freelance.net",
            password="ComplexKey012%",
            first_name="David",
            last_name="Brown",
            phone="+1-555-0104",
            gdpr_consent=True,
            marketing_consent=False,
            registration_source="api"
        ),
    ]
    
    for customer_data in sample_customers:
        try:
            customer = create_customer(store, customer_data)
            
            # Verify first two customers to show different states
            if customer["email"] in ["alice.johnson@example.com", "bob.smith@techcorp.com"]:
                # Find their verification token
                for token_record in store[_VERIFICATION_TOKENS_COLLECTION].values():
                    if token_record["customer_id"] == customer["id"] and not token_record["used_at"]:
                        # Simulate verification
                        token_record["used_at"] = datetime.utcnow()
                        customer["email_verified"] = True
                        customer["email_verified_at"] = datetime.utcnow()
                        customer["account_status"] = "active"
                        customer["is_active"] = True
                        break
        except ValueError:
            # Skip if email already exists
            continue
    
    # Create some additional audit logs
    customers = list(store[_CUSTOMERS_COLLECTION].values())
    if customers:
        _create_audit_log(
            store, customers[0]["id"], "login",
            "Customer logged in successfully",
            ip_address="203.0.113.1",
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        )
        
        if len(customers) > 1:
            _create_audit_log(
                store, customers[1]["id"], "consent_change",
                "Marketing consent updated to false",
                metadata={"previous_consent": True, "new_consent": False}
            )