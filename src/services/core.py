import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
import re
import random

from src.schemas import (
    PartnerCreate, PartnerUpdate,
    CustomerOnboardRequest, CustomerUpdate,
    WebhookCreate, WebhookUpdate,
)
from src.database import get_store

_PARTNERS = "partners"
_CUSTOMERS = "customers"
_WEBHOOKS = "webhooks"
_WEBHOOK_LOGS = "webhook_logs"

# Counter for master_customer_id
_master_id_counter = {"value": 0}


def _generate_master_customer_id(store: dict[str, Any]) -> str:
    """Generate sequential master customer ID in format ENT-XXXXXXXX"""
    existing_count = len(store[_CUSTOMERS])
    _master_id_counter["value"] = max(_master_id_counter["value"], existing_count)
    _master_id_counter["value"] += 1
    return f"ENT-{_master_id_counter['value']:08d}"


def _calculate_verification_status(email_verified: bool, phone_verified: bool) -> str:
    """Calculate verification status based on email and phone verification"""
    if email_verified and phone_verified:
        return "fully_verified"
    elif email_verified:
        return "email_only"
    elif phone_verified:
        return "phone_only"
    return "unverified"


def _get_customer_count(store: dict[str, Any], partner_id: str) -> int:
    """Get count of customers for a partner"""
    return sum(1 for c in store[_CUSTOMERS].values() if c.get("partner_id") == partner_id)


def _get_partner_name(store: dict[str, Any], partner_id: str) -> str:
    """Get partner name by ID"""
    partner = store[_PARTNERS].get(partner_id)
    return partner["name"] if partner else "Unknown"


# Partner Functions
def create_partner(store: dict[str, Any], data: PartnerCreate) -> dict:
    """Create a new partner"""
    # Check for duplicate partner_code
    for partner in store[_PARTNERS].values():
        if partner["partner_code"] == data.partner_code:
            return {"error": "Partner code already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PARTNERS][record_id] = record
    
    # Add customer_count for response
    result = {**record, "customer_count": 0}
    return result


def get_partners(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List partners with filtering, sorting, and pagination"""
    items = list(store[_PARTNERS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("partner_code", "")).lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add customer_count to each item
    for item in items:
        item["customer_count"] = _get_customer_count(store, item["id"])
    
    # Sort
    reverse = order == "desc"
    if sort_by == "customer_count":
        items.sort(key=lambda i: i.get("customer_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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


def get_partner(store: dict[str, Any], partner_id: str) -> Optional[dict]:
    """Get partner by ID"""
    partner = store[_PARTNERS].get(partner_id)
    if partner:
        return {**partner, "customer_count": _get_customer_count(store, partner_id)}
    return None


def update_partner(store: dict[str, Any], partner_id: str, data: PartnerUpdate) -> Optional[dict]:
    """Update partner"""
    record = store[_PARTNERS].get(partner_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {**record, "customer_count": _get_customer_count(store, partner_id)}


def delete_partner(store: dict[str, Any], partner_id: str) -> Optional[dict]:
    """Delete partner - check for existing customers first"""
    if partner_id not in store[_PARTNERS]:
        return None
    
    # Check for existing customers
    customer_count = _get_customer_count(store, partner_id)
    if customer_count > 0:
        return {"error": f"Cannot delete partner with {customer_count} existing customers", "status_code": 409}
    
    del store[_PARTNERS][partner_id]
    return {"success": True}


# Customer Functions
def onboard_customer(store: dict[str, Any], data: CustomerOnboardRequest) -> dict:
    """Onboard a new customer"""
    # Validate partner exists and is active
    partner = store[_PARTNERS].get(data.partner_id)
    if not partner:
        return {"error": "Partner not found", "status_code": 404}
    if partner.get("status") != "active":
        return {"error": "Partner is not active", "status_code": 422}
    
    # Validate at least one of email/phone is provided
    if not data.email and not data.phone:
        return {"error": "At least one of email or phone is required", "status_code": 422}
    
    # Validate age 18+
    today = date.today()
    age = today.year - data.date_of_birth.year
    if today.month < data.date_of_birth.month or (today.month == data.date_of_birth.month and today.day < data.date_of_birth.day):
        age -= 1
    if age < 18:
        return {"error": "Customer must be at least 18 years old", "status_code": 422}
    
    # Validate verification_date if provided
    if data.verification_date:
        days_diff = (datetime.utcnow() - data.verification_date).days
        if days_diff > 90:
            return {"error": "Verification date must be within 90 days", "status_code": 422}
    
    # Check for duplicate (email, phone, date_of_birth)
    for customer in store[_CUSTOMERS].values():
        if customer.get("date_of_birth") == data.date_of_birth:
            if data.email and customer.get("email") == data.email:
                return {"error": "Duplicate customer found with same email and date of birth", "status_code": 409}
            if data.phone and customer.get("phone") == data.phone:
                return {"error": "Duplicate customer found with same phone and date of birth", "status_code": 409}
    
    # Generate master_customer_id
    master_customer_id = _generate_master_customer_id(store)
    
    # Calculate verification_status
    verification_status = _calculate_verification_status(data.email_verified, data.phone_verified)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Flatten address into record
    address_data = data.address.model_dump()
    
    record = {
        "id": record_id,
        "master_customer_id": master_customer_id,
        "partner_id": data.partner_id,
        "partner_customer_id": data.partner_customer_id,
        "first_name": data.first_name,
        "middle_name": data.middle_name,
        "last_name": data.last_name,
        "suffix": data.suffix,
        "date_of_birth": data.date_of_birth,
        "email": data.email,
        "phone": data.phone,
        "email_verified": data.email_verified,
        "phone_verified": data.phone_verified,
        "verification_date": data.verification_date,
        "verification_status": verification_status,
        "address": address_data,
        "preferred_language": data.preferred_language,
        "marketing_opt_in": data.marketing_opt_in,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CUSTOMERS][record_id] = record
    
    # Determine welcome message sending
    welcome_message_sent = False
    welcome_message_channel = None
    
    partner_channel = partner.get("welcome_message_channel", "none")
    if partner_channel != "none":
        if partner_channel == "email" and data.email and data.email_verified:
            welcome_message_sent = True
            welcome_message_channel = "email"
        elif partner_channel == "sms" and data.phone and data.phone_verified:
            welcome_message_sent = True
            welcome_message_channel = "sms"
    
    # Trigger webhooks for customer.created event
    _trigger_webhooks(store, data.partner_id, "customer.created", record)
    
    return {
        "id": record_id,
        "master_customer_id": master_customer_id,
        "verification_status": verification_status,
        "welcome_message_sent": welcome_message_sent,
        "welcome_message_channel": welcome_message_channel,
        "created_at": now,
    }


def get_customers(
    store: dict[str, Any],
    search: Optional[str] = None,
    partner_id: Optional[str] = None,
    verification_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List customers with filtering, sorting, and pagination"""
    items = list(store[_CUSTOMERS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
            or search_lower in str(i.get("phone", "")).lower()
            or search_lower in str(i.get("master_customer_id", "")).lower()
        ]
    
    # Partner filter
    if partner_id:
        items = [i for i in items if i.get("partner_id") == partner_id]
    
    # Verification status filter
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
    # Add partner_name to each item
    for item in items:
        item["partner_name"] = _get_partner_name(store, item["partner_id"])
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    """Get customer by ID"""
    customer = store[_CUSTOMERS].get(customer_id)
    if customer:
        return {**customer, "partner_name": _get_partner_name(store, customer["partner_id"])}
    return None


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    """Update customer"""
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    old_verification_status = record.get("verification_status")
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle address update
    if "address" in update_data and update_data["address"]:
        record["address"] = update_data["address"]
        del update_data["address"]
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate verification_status if email_verified or phone_verified changed
    new_verification_status = _calculate_verification_status(
        record.get("email_verified", False),
        record.get("phone_verified", False)
    )
    record["verification_status"] = new_verification_status
    record["updated_at"] = datetime.utcnow()
    
    # Trigger webhooks
    _trigger_webhooks(store, record["partner_id"], "customer.updated", record)
    
    if old_verification_status != new_verification_status:
        _trigger_webhooks(store, record["partner_id"], "customer.verification_status_changed", record)
    
    return {**record, "partner_name": _get_partner_name(store, record["partner_id"])}


def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    """Delete customer (GDPR erasure)"""
    if customer_id not in store[_CUSTOMERS]:
        return False
    del store[_CUSTOMERS][customer_id]
    return True


# Webhook Functions
def create_webhook(store: dict[str, Any], data: WebhookCreate) -> dict:
    """Create webhook configuration"""
    # Validate partner exists
    partner = store[_PARTNERS].get(data.partner_id)
    if not partner:
        return {"error": "Partner not found", "status_code": 404}
    
    # Validate URL format
    url_pattern = r"^https?://.+"
    if not re.match(url_pattern, data.url):
        return {"error": "Invalid URL format", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_triggered_at": None,
        "success_count": 0,
        "failure_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_WEBHOOKS][record_id] = record
    
    return {**record, "partner_name": partner["name"]}


def get_webhooks(
    store: dict[str, Any],
    partner_id: Optional[str] = None,
    event_type: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List webhooks with filtering and pagination"""
    items = list(store[_WEBHOOKS].values())
    
    # Partner filter
    if partner_id:
        items = [i for i in items if i.get("partner_id") == partner_id]
    
    # Event type filter
    if event_type:
        items = [i for i in items if event_type in i.get("event_types", [])]
    
    # Active filter
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Add partner_name to each item
    for item in items:
        item["partner_name"] = _get_partner_name(store, item["partner_id"])
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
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


def get_webhook(store: dict[str, Any], webhook_id: str) -> Optional[dict]:
    """Get webhook by ID"""
    webhook = store[_WEBHOOKS].get(webhook_id)
    if webhook:
        return {**webhook, "partner_name": _get_partner_name(store, webhook["partner_id"])}
    return None


def update_webhook(store: dict[str, Any], webhook_id: str, data: WebhookUpdate) -> Optional[dict]:
    """Update webhook configuration"""
    record = store[_WEBHOOKS].get(webhook_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate URL format if provided
    if "url" in update_data:
        url_pattern = r"^https?://.+"
        if not re.match(url_pattern, update_data["url"]):
            return {"error": "Invalid URL format", "status_code": 422}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {**record, "partner_name": _get_partner_name(store, record["partner_id"])}


def delete_webhook(store: dict[str, Any], webhook_id: str) -> bool:
    """Delete webhook configuration"""
    if webhook_id not in store[_WEBHOOKS]:
        return False
    del store[_WEBHOOKS][webhook_id]
    return True


def test_webhook(store: dict[str, Any], webhook_id: str) -> Optional[dict]:
    """Send test webhook payload"""
    webhook = store[_WEBHOOKS].get(webhook_id)
    if not webhook:
        return None
    
    # Simulate webhook test
    response_time = random.randint(50, 500)
    success = random.random() > 0.1  # 90% success rate for test
    
    return {
        "success": success,
        "response_code": 200 if success else 500,
        "response_time_ms": response_time,
        "message": "Test webhook sent successfully" if success else "Test webhook failed",
    }


def _trigger_webhooks(store: dict[str, Any], partner_id: str, event_type: str, payload: dict) -> None:
    """Trigger webhooks for a given event type"""
    for webhook in store[_WEBHOOKS].values():
        if webhook["partner_id"] == partner_id and webhook["is_active"] and event_type in webhook["event_types"]:
            # Simulate webhook delivery
            webhook["last_triggered_at"] = datetime.utcnow()
            success = random.random() > 0.05  # 95% success rate
            if success:
                webhook["success_count"] += 1
            else:
                webhook["failure_count"] += 1
            
            # Log webhook delivery
            log_id = str(uuid.uuid4())
            store[_WEBHOOK_LOGS][log_id] = {
                "id": log_id,
                "webhook_id": webhook["id"],
                "event_type": event_type,
                "success": success,
                "triggered_at": datetime.utcnow(),
            }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics"""
    customers = list(store[_CUSTOMERS].values())
    partners = list(store[_PARTNERS].values())
    webhook_logs = list(store[_WEBHOOK_LOGS].values())
    
    today = date.today()
    today_start = datetime(today.year, today.month, today.day)
    
    # Customer stats
    total_customers = len(customers)
    customers_today = sum(
        1 for c in customers
        if c.get("created_at") and c["created_at"] >= today_start
    )
    
    fully_verified = sum(
        1 for c in customers
        if c.get("verification_status") == "fully_verified"
    )
    pending_verification = sum(
        1 for c in customers
        if c.get("verification_status") in ["email_only", "phone_only", "unverified"]
    )
    
    # Partner stats
    total_partners = len(partners)
    active_partners = sum(1 for p in partners if p.get("status") == "active")
    
    # Webhook stats
    webhooks_today = [
        log for log in webhook_logs
        if log.get("triggered_at") and log["triggered_at"] >= today_start
    ]
    webhooks_delivered_today = len(webhooks_today)
    
    total_webhook_attempts = sum(
        w.get("success_count", 0) + w.get("failure_count", 0)
        for w in store[_WEBHOOKS].values()
    )
    total_failures = sum(
        w.get("failure_count", 0)
        for w in store[_WEBHOOKS].values()
    )
    webhook_failure_rate = (total_failures / total_webhook_attempts * 100) if total_webhook_attempts > 0 else 0.0
    
    return {
        "total_customers": total_customers,
        "customers_today": customers_today,
        "total_partners": total_partners,
        "active_partners": active_partners,
        "fully_verified_customers": fully_verified,
        "pending_verification_customers": pending_verification,
        "webhooks_delivered_today": webhooks_delivered_today,
        "webhook_failure_rate": round(webhook_failure_rate, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_PARTNERS]:
        return  # Already seeded
    
    # Create sample partners
    partners_data = [
        PartnerCreate(
            name="Acme Financial Services",
            partner_code="ACME_FIN",
            contact_email="contact@acmefinancial.com",
            contact_phone="+14155551234",
            welcome_message_channel="email",
            status="active",
            rate_limit_per_minute=200,
        ),
        PartnerCreate(
            name="Global Insurance Corp",
            partner_code="GLOBAL_INS",
            contact_email="partners@globalinsurance.com",
            contact_phone="+14155555678",
            welcome_message_channel="sms",
            status="active",
            rate_limit_per_minute=150,
        ),
        PartnerCreate(
            name="TechStart Ventures",
            partner_code="TECHSTART",
            contact_email="onboarding@techstart.io",
            welcome_message_channel="email",
            status="active",
            rate_limit_per_minute=100,
        ),
        PartnerCreate(
            name="Legacy Banking Ltd",
            partner_code="LEGACY_BANK",
            contact_email="support@legacybanking.com",
            welcome_message_channel="none",
            status="inactive",
            rate_limit_per_minute=50,
        ),
    ]
    
    partner_ids = []
    for partner_data in partners_data:
        result = create_partner(store, partner_data)
        if "id" in result:
            partner_ids.append(result["id"])
    
    # Create sample customers
    if len(partner_ids) >= 2:
        from src.schemas import Address
        
        customers_data = [
            CustomerOnboardRequest(
                partner_id=partner_ids[0],
                partner_customer_id="ACME-001",
                first_name="John",
                middle_name="Michael",
                last_name="Smith",
                date_of_birth=date(1985, 3, 15),
                email="john.smith@email.com",
                phone="+14155559001",
                email_verified=True,
                phone_verified=True,
                address=Address(
                    street="123 Main Street",
                    city="San Francisco",
                    state="CA",
                    postal_code="94105",
                    country="US",
                ),
                preferred_language="en",
                marketing_opt_in=True,
            ),
            CustomerOnboardRequest(
                partner_id=partner_ids[0],
                partner_customer_id="ACME-002",
                first_name="Sarah",
                last_name="Johnson",
                date_of_birth=date(1990, 7, 22),
                email="sarah.johnson@gmail.com",
                email_verified=True,
                phone_verified=False,
                address=Address(
                    street="456 Oak Avenue",
                    city="Los Angeles",
                    state="CA",
                    postal_code="90001",
                    country="US",
                ),
                preferred_language="en",
                marketing_opt_in=False,
            ),
            CustomerOnboardRequest(
                partner_id=partner_ids[1],
                first_name="Robert",
                middle_name="James",
                last_name="Williams",
                suffix="Jr",
                date_of_birth=date(1978, 11, 8),
                phone="+14155559003",
                email_verified=False,
                phone_verified=True,
                address=Address(
                    street="789 Pine Road",
                    city="Seattle",
                    state="WA",
                    postal_code="98101",
                    country="US",
                ),
                preferred_language="en",
                marketing_opt_in=True,
            ),
            CustomerOnboardRequest(
                partner_id=partner_ids[1],
                partner_customer_id="GIC-100",
                first_name="Emily",
                last_name="Davis",
                date_of_birth=date(1995, 2, 28),
                email="emily.davis@outlook.com",
                phone="+14155559004",
                email_verified=False,
                phone_verified=False,
                address=Address(
                    street="321 Elm Street",
                    city="Portland",
                    state="OR",
                    postal_code="97201",
                    country="US",
                ),
                preferred_language="es",
                marketing_opt_in=False,
            ),
        ]
        
        for customer_data in customers_data:
            onboard_customer(store, customer_data)
    
    # Create sample webhooks
    if len(partner_ids) >= 2:
        webhooks_data = [
            WebhookCreate(
                partner_id=partner_ids[0],
                url="https://api.acmefinancial.com/webhooks/customer",
                event_types=["customer.created", "customer.updated"],
                secret_key="acme_webhook_secret_123",
                is_active=True,
            ),
            WebhookCreate(
                partner_id=partner_ids[0],
                url="https://api.acmefinancial.com/webhooks/verification",
                event_types=["customer.verification_status_changed"],
                secret_key="acme_verification_secret_456",
                is_active=True,
            ),
            WebhookCreate(
                partner_id=partner_ids[1],
                url="https://hooks.globalinsurance.com/onboarding",
                event_types=["customer.created", "customer.updated", "customer.verification_status_changed"],
                is_active=True,
            ),
        ]
        
        for webhook_data in webhooks_data:
            create_webhook(store, webhook_data)