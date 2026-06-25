import uuid
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProfileCreateRequest, ProfileUpdateRequest,
    BeneficiaryCreateRequest, BeneficiaryUpdateRequest,
    WorkflowSubmissionCreateRequest, WorkflowSubmissionStatusUpdate,
    ValidationResponse
)

PROFILES_COLLECTION = "profiles"
BENEFICIARIES_COLLECTION = "beneficiaries"
WORKFLOW_SUBMISSIONS_COLLECTION = "workflow_submissions"


def _get_beneficiary_count(store: dict[str, Any], profile_id: str) -> int:
    """Count beneficiaries for a given profile."""
    count = 0
    for ben in store[BENEFICIARIES_COLLECTION].values():
        if ben.get("profile_id") == profile_id:
            count += 1
    return count


def _get_total_percentage(store: dict[str, Any], profile_id: str, exclude_beneficiary_id: Optional[str] = None) -> float:
    """Calculate total percentage allocated to beneficiaries for a profile."""
    total = 0.0
    for ben_id, ben in store[BENEFICIARIES_COLLECTION].items():
        if ben.get("profile_id") == profile_id:
            if exclude_beneficiary_id and ben_id == exclude_beneficiary_id:
                continue
            total += ben.get("percentage", 0)
    return total


def _is_email_unique(store: dict[str, Any], email: str, exclude_profile_id: Optional[str] = None) -> bool:
    """Check if email is unique among profiles."""
    for profile_id, profile in store[PROFILES_COLLECTION].items():
        if profile.get("email", "").lower() == email.lower():
            if exclude_profile_id and profile_id == exclude_profile_id:
                continue
            return False
    return True


def _generate_submission_number(store: dict[str, Any]) -> str:
    """Generate submission number in format WF-YYYYMMDD-NNN."""
    today = datetime.utcnow().strftime("%Y%m%d")
    prefix = f"WF-{today}-"
    
    count = 0
    for sub in store[WORKFLOW_SUBMISSIONS_COLLECTION].values():
        sub_num = sub.get("submission_number", "")
        if sub_num.startswith(prefix):
            count += 1
    
    return f"{prefix}{count + 1:03d}"


# Profile Functions
def create_profile(store: dict[str, Any], data: ProfileCreateRequest) -> dict:
    """Creates a new profile with status='pending'."""
    if not _is_email_unique(store, data.email):
        return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "address_line1": data.address_line1,
        "address_line2": data.address_line2,
        "city": data.city,
        "state": data.state,
        "postal_code": data.postal_code,
        "country": data.country,
        "status": "pending",
        "beneficiary_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PROFILES_COLLECTION][record_id] = record
    return record


def get_profiles(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of profiles with filtering and sorting."""
    items = list(store[PROFILES_COLLECTION].values())
    
    # Add beneficiary count to each profile
    for item in items:
        item["beneficiary_count"] = _get_beneficiary_count(store, item["id"])
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        if isinstance(val, date):
            return val
        return str(val).lower()
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_profile(store: dict[str, Any], profile_id: str) -> Optional[dict]:
    """Get a single profile by ID."""
    profile = store[PROFILES_COLLECTION].get(profile_id)
    if profile:
        profile["beneficiary_count"] = _get_beneficiary_count(store, profile_id)
    return profile


def update_profile(store: dict[str, Any], profile_id: str, data: ProfileUpdateRequest) -> Optional[dict]:
    """Update an existing profile."""
    record = store[PROFILES_COLLECTION].get(profile_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _is_email_unique(store, update_data["email"], profile_id):
            return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    # Validate status transitions
    if "status" in update_data:
        current_status = record.get("status")
        new_status = update_data["status"]
        valid_transitions = {
            "pending": ["active"],
            "active": ["inactive"],
            "inactive": ["active"]
        }
        if new_status not in valid_transitions.get(current_status, []) and new_status != current_status:
            return {"error": True, "status_code": 422, "message": f"Invalid status transition from {current_status} to {new_status}"}
    
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["beneficiary_count"] = _get_beneficiary_count(store, profile_id)
    return record


def delete_profile(store: dict[str, Any], profile_id: str) -> bool:
    """Delete a profile and cascade delete beneficiaries."""
    if profile_id not in store[PROFILES_COLLECTION]:
        return False
    
    # Cascade delete beneficiaries
    beneficiaries_to_delete = [
        ben_id for ben_id, ben in store[BENEFICIARIES_COLLECTION].items()
        if ben.get("profile_id") == profile_id
    ]
    for ben_id in beneficiaries_to_delete:
        del store[BENEFICIARIES_COLLECTION][ben_id]
    
    del store[PROFILES_COLLECTION][profile_id]
    return True


def validate_profile_email(store: dict[str, Any], profile_id: str, email: str) -> dict:
    """Validate email uniqueness."""
    null_uuid = "00000000-0000-0000-0000-000000000000"
    exclude_id = None if profile_id == null_uuid else profile_id
    
    is_unique = _is_email_unique(store, email, exclude_id)
    
    return {
        "is_valid": is_unique,
        "message": None if is_unique else "Email already exists",
        "field": "email"
    }


def validate_profile_phone(store: dict[str, Any], profile_id: str, phone: str) -> dict:
    """Validate phone number format."""
    phone_pattern = r'^\+?[1-9]\d{1,14}$'
    is_valid = bool(re.match(phone_pattern, phone))
    
    return {
        "is_valid": is_valid,
        "message": None if is_valid else "Phone must be in E.164 format",
        "field": "phone"
    }


# Beneficiary Functions
def create_beneficiary(store: dict[str, Any], data: BeneficiaryCreateRequest) -> dict:
    """Create a new beneficiary."""
    # Check profile exists
    if data.profile_id not in store[PROFILES_COLLECTION]:
        return {"error": True, "status_code": 404, "message": "Profile not found"}
    
    # Check percentage constraint
    current_total = _get_total_percentage(store, data.profile_id)
    if current_total + data.percentage > 100:
        return {
            "error": True,
            "status_code": 422,
            "message": f"Total percentage would exceed 100% (current: {current_total}%, adding: {data.percentage}%)"
        }
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "profile_id": data.profile_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "relationship": data.relationship,
        "percentage": data.percentage,
        "date_of_birth": data.date_of_birth,
        "email": data.email,
        "phone": data.phone,
        "created_at": now,
        "updated_at": now,
    }
    store[BENEFICIARIES_COLLECTION][record_id] = record
    return record


def get_beneficiaries(
    store: dict[str, Any],
    profile_id: Optional[str] = None,
    relationship: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of beneficiaries with filtering."""
    items = list(store[BENEFICIARIES_COLLECTION].values())
    
    # Filter by profile_id
    if profile_id:
        items = [i for i in items if i.get("profile_id") == profile_id]
    
    # Filter by relationship
    if relationship:
        items = [i for i in items if i.get("relationship") == relationship]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
        ]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val
        if isinstance(val, (int, float)):
            return val
        return str(val).lower()
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_beneficiary(store: dict[str, Any], beneficiary_id: str) -> Optional[dict]:
    """Get a single beneficiary by ID."""
    return store[BENEFICIARIES_COLLECTION].get(beneficiary_id)


def update_beneficiary(store: dict[str, Any], beneficiary_id: str, data: BeneficiaryUpdateRequest) -> Optional[dict]:
    """Update an existing beneficiary."""
    record = store[BENEFICIARIES_COLLECTION].get(beneficiary_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check percentage constraint if updating percentage
    if "percentage" in update_data:
        profile_id = record.get("profile_id")
        current_total = _get_total_percentage(store, profile_id, beneficiary_id)
        if current_total + update_data["percentage"] > 100:
            return {
                "error": True,
                "status_code": 422,
                "message": f"Total percentage would exceed 100% (current others: {current_total}%, setting: {update_data['percentage']}%)"
            }
    
    for field, value in update_data.items():
        if field not in ["id", "profile_id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_beneficiary(store: dict[str, Any], beneficiary_id: str) -> bool:
    """Delete a beneficiary."""
    if beneficiary_id not in store[BENEFICIARIES_COLLECTION]:
        return False
    del store[BENEFICIARIES_COLLECTION][beneficiary_id]
    return True


# Workflow Submission Functions
def create_workflow_submission(store: dict[str, Any], data: WorkflowSubmissionCreateRequest) -> dict:
    """Create a new workflow submission."""
    # Check profile exists
    if data.profile_id not in store[PROFILES_COLLECTION]:
        return {"error": True, "status_code": 404, "message": "Profile not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    submission_number = _generate_submission_number(store)
    
    record = {
        "id": record_id,
        "submission_number": submission_number,
        "profile_id": data.profile_id,
        "workflow_type": data.workflow_type,
        "status": "pending",
        "form_data": data.form_data,
        "error_message": None,
        "submitted_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[WORKFLOW_SUBMISSIONS_COLLECTION][record_id] = record
    return record


def get_workflow_submissions(
    store: dict[str, Any],
    profile_id: Optional[str] = None,
    workflow_type: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "submitted_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of workflow submissions with filtering."""
    items = list(store[WORKFLOW_SUBMISSIONS_COLLECTION].values())
    
    # Filter by profile_id
    if profile_id:
        items = [i for i in items if i.get("profile_id") == profile_id]
    
    # Filter by workflow_type
    if workflow_type:
        items = [i for i in items if i.get("workflow_type") == workflow_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        items = [
            i for i in items
            if i.get("submitted_at") and i.get("submitted_at").date() >= date_from
        ]
    if date_to:
        items = [
            i for i in items
            if i.get("submitted_at") and i.get("submitted_at").date() <= date_to
        ]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val).lower()
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_workflow_submission(store: dict[str, Any], submission_id: str) -> Optional[dict]:
    """Get a single workflow submission by ID."""
    return store[WORKFLOW_SUBMISSIONS_COLLECTION].get(submission_id)


def update_workflow_submission_status(
    store: dict[str, Any],
    submission_id: str,
    data: WorkflowSubmissionStatusUpdate
) -> Optional[dict]:
    """Update the status of a workflow submission."""
    record = store[WORKFLOW_SUBMISSIONS_COLLECTION].get(submission_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["status"] = data.status
    record["updated_at"] = now
    
    if data.error_message is not None:
        record["error_message"] = data.error_message
    
    # Set completed_at when status changes to completed or failed
    if data.status in ["completed", "failed"]:
        record["completed_at"] = now
    
    return record


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[PROFILES_COLLECTION]:
        return  # Already seeded
    
    # Create sample profiles
    profile1_id = str(uuid.uuid4())
    profile2_id = str(uuid.uuid4())
    profile3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[PROFILES_COLLECTION][profile1_id] = {
        "id": profile1_id,
        "first_name": "John",
        "last_name": "Smith",
        "email": "john.smith@example.com",
        "phone": "+12025551234",
        "date_of_birth": date(1985, 6, 15),
        "address_line1": "123 Main Street",
        "address_line2": "Apt 4B",
        "city": "New York",
        "state": "NY",
        "postal_code": "10001",
        "country": "US",
        "status": "active",
        "beneficiary_count": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    store[PROFILES_COLLECTION][profile2_id] = {
        "id": profile2_id,
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.johnson@example.com",
        "phone": "+14155559876",
        "date_of_birth": date(1990, 3, 22),
        "address_line1": "456 Oak Avenue",
        "address_line2": None,
        "city": "San Francisco",
        "state": "CA",
        "postal_code": "94102",
        "country": "US",
        "status": "active",
        "beneficiary_count": 0,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }
    
    store[PROFILES_COLLECTION][profile3_id] = {
        "id": profile3_id,
        "first_name": "Michael",
        "last_name": "Williams",
        "email": "michael.williams@example.com",
        "phone": "+13125557890",
        "date_of_birth": date(1978, 11, 8),
        "address_line1": "789 Pine Road",
        "address_line2": "Suite 200",
        "city": "Chicago",
        "state": "IL",
        "postal_code": "60601",
        "country": "US",
        "status": "pending",
        "beneficiary_count": 0,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create sample beneficiaries
    ben1_id = str(uuid.uuid4())
    ben2_id = str(uuid.uuid4())
    ben3_id = str(uuid.uuid4())
    ben4_id = str(uuid.uuid4())
    
    store[BENEFICIARIES_COLLECTION][ben1_id] = {
        "id": ben1_id,
        "profile_id": profile1_id,
        "first_name": "Mary",
        "last_name": "Smith",
        "relationship": "spouse",
        "percentage": 50.0,
        "date_of_birth": date(1987, 9, 10),
        "email": "mary.smith@example.com",
        "phone": "+12025551235",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=10),
    }
    
    store[BENEFICIARIES_COLLECTION][ben2_id] = {
        "id": ben2_id,
        "profile_id": profile1_id,
        "first_name": "James",
        "last_name": "Smith",
        "relationship": "child",
        "percentage": 25.0,
        "date_of_birth": date(2010, 4, 5),
        "email": None,
        "phone": None,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=10),
    }
    
    store[BENEFICIARIES_COLLECTION][ben3_id] = {
        "id": ben3_id,
        "profile_id": profile1_id,
        "first_name": "Emily",
        "last_name": "Smith",
        "relationship": "child",
        "percentage": 25.0,
        "date_of_birth": date(2012, 8, 20),
        "email": None,
        "phone": None,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=10),
    }
    
    store[BENEFICIARIES_COLLECTION][ben4_id] = {
        "id": ben4_id,
        "profile_id": profile2_id,
        "first_name": "Robert",
        "last_name": "Johnson",
        "relationship": "parent",
        "percentage": 100.0,
        "date_of_birth": date(1965, 1, 15),
        "email": "robert.johnson@example.com",
        "phone": "+14155559877",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create sample workflow submissions
    sub1_id = str(uuid.uuid4())
    sub2_id = str(uuid.uuid4())
    sub3_id = str(uuid.uuid4())
    
    store[WORKFLOW_SUBMISSIONS_COLLECTION][sub1_id] = {
        "id": sub1_id,
        "submission_number": f"WF-{(now - timedelta(days=15)).strftime('%Y%m%d')}-001",
        "profile_id": profile1_id,
        "workflow_type": "profile_update",
        "status": "completed",
        "form_data": {"updated_fields": ["address_line1", "city"]},
        "error_message": None,
        "submitted_at": now - timedelta(days=15),
        "completed_at": now - timedelta(days=15, hours=1),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15, hours=1),
    }
    
    store[WORKFLOW_SUBMISSIONS_COLLECTION][sub2_id] = {
        "id": sub2_id,
        "submission_number": f"WF-{(now - timedelta(days=10)).strftime('%Y%m%d')}-001",
        "profile_id": profile1_id,
        "workflow_type": "beneficiary_management",
        "status": "completed",
        "form_data": {"action": "add_beneficiary", "beneficiary_name": "Emily Smith"},
        "error_message": None,
        "submitted_at": now - timedelta(days=10),
        "completed_at": now - timedelta(days=10, minutes=30),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10, minutes=30),
    }
    
    store[WORKFLOW_SUBMISSIONS_COLLECTION][sub3_id] = {
        "id": sub3_id,
        "submission_number": f"WF-{(now - timedelta(days=5)).strftime('%Y%m%d')}-001",
        "profile_id": profile3_id,
        "workflow_type": "user_registration",
        "status": "pending",
        "form_data": {"registration_type": "new_user"},
        "error_message": None,
        "submitted_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }