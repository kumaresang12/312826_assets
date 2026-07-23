import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from src.schemas import (
    CreateMemberRequest, UpdateMemberRequest,
    CreateDependentRequest, UpdateDependentRequest,
    CreatePlanRequest, UpdatePlanRequest,
    AuthResponse, UserInfo
)
from src.database import get_store

# Collection names
USERS_COLLECTION = "users"
MEMBERS_COLLECTION = "members"
DEPENDENTS_COLLECTION = "dependents"
PLANS_COLLECTION = "plans"
COVERAGE_COLLECTION = "coverage"
CLAIMS_COLLECTION = "claims"

# Auth functions
def login(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    """Authenticate user and return JWT-like response"""
    users = store[USERS_COLLECTION]
    for user in users.values():
        if user.get("email") == email and user.get("password") == password:
            return {
                "access_token": f"token_{user['id']}",
                "token_type": "Bearer",
                "expires_in": 3600,
                "user": {
                    "id": user["id"],
                    "email": user["email"],
                    "role": user["role"]
                }
            }
    return None

# Helper functions
def _next_member_number(store: dict[str, Any]) -> str:
    count = len(store[MEMBERS_COLLECTION])
    return f"MBR-{count + 1:06d}"

def _next_policy_number(store: dict[str, Any]) -> str:
    count = len(store[COVERAGE_COLLECTION])
    return f"POL-{count + 1:06d}"

def _next_claim_number(store: dict[str, Any]) -> str:
    count = len(store[CLAIMS_COLLECTION])
    return f"CLM-{count + 1:06d}"

# Member functions
def create_member(store: dict[str, Any], data: CreateMemberRequest) -> dict:
    # Verify plan exists
    if data.plan_id not in store[PLANS_COLLECTION]:
        raise ValueError("Plan not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "member_number": _next_member_number(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[MEMBERS_COLLECTION][record_id] = record
    
    # Create coverage record
    plan = store[PLANS_COLLECTION][data.plan_id]
    coverage_id = str(uuid.uuid4())
    coverage_record = {
        "id": coverage_id,
        "member_id": record_id,
        "plan_id": data.plan_id,
        "policy_number": _next_policy_number(store),
        "effective_date": data.enrollment_date or date.today(),
        "termination_date": None,
        "deductible_individual": plan["deductible_individual"],
        "deductible_family": plan["deductible_family"],
        "out_of_pocket_max_individual": plan["out_of_pocket_max_individual"],
        "out_of_pocket_max_family": plan["out_of_pocket_max_family"],
        "copay_primary_care": plan["copay_primary_care"],
        "copay_specialist": plan["copay_specialist"],
        "deductible_met_individual": Decimal("0.00"),
        "deductible_met_family": Decimal("0.00"),
        "created_at": now,
        "updated_at": now,
    }
    store[COVERAGE_COLLECTION][coverage_id] = coverage_record
    
    return record

def get_members(store: dict[str, Any], search: str = None, status: str = None, plan_id: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MEMBERS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower() or
                search_lower in i.get("email", "").lower() or
                search_lower in i.get("member_number", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Plan filter
    if plan_id:
        items = [i for i in items if i.get("plan_id") == plan_id]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    return store[MEMBERS_COLLECTION].get(member_id)

def update_member(store: dict[str, Any], member_id: str, data: UpdateMemberRequest) -> Optional[dict]:
    record = store[MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def get_member_dependents(store: dict[str, Any], member_id: str) -> List[dict]:
    return [d for d in store[DEPENDENTS_COLLECTION].values() if d.get("member_id") == member_id]

def get_member_coverage(store: dict[str, Any], member_id: str) -> Optional[dict]:
    for coverage in store[COVERAGE_COLLECTION].values():
        if coverage.get("member_id") == member_id:
            # Calculate deductible met values from current year claims
            current_year = date.today().year
            member_claims = [c for c in store[CLAIMS_COLLECTION].values() 
                           if c.get("member_id") == member_id and 
                           c.get("status") == "approved" and
                           c.get("service_date", date.min).year == current_year]
            
            deductible_met = sum(Decimal(str(c.get("covered_amount", 0))) for c in member_claims)
            coverage["deductible_met_individual"] = deductible_met
            coverage["deductible_met_family"] = deductible_met  # Simplified
            
            return coverage
    return None

def get_member_claims(store: dict[str, Any], member_id: str, status: str = None, 
                     date_from: str = None, date_to: str = None, 
                     page: int = 1, page_size: int = 10) -> dict:
    items = [c for c in store[CLAIMS_COLLECTION].values() if c.get("member_id") == member_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Date filters
    if date_from:
        from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
        items = [i for i in items if i.get("service_date", date.min) >= from_date]
    
    if date_to:
        to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
        items = [i for i in items if i.get("service_date", date.max) <= to_date]
    
    # Sort by service_date descending
    items.sort(key=lambda i: i.get("service_date", date.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

# Dependent functions
def create_dependent(store: dict[str, Any], data: CreateDependentRequest) -> dict:
    # Verify member exists
    if data.member_id not in store[MEMBERS_COLLECTION]:
        raise ValueError("Member not found")
    
    # Validate relationship constraints
    member_dependents = get_member_dependents(store, data.member_id)
    if data.relationship in ["spouse", "domestic_partner"]:
        existing_spouse = [d for d in member_dependents if d.get("relationship") in ["spouse", "domestic_partner"]]
        if existing_spouse:
            raise ValueError("Member already has a spouse/domestic partner")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Auto-set coverage start date if covered
    if data.is_covered and not data.coverage_start_date:
        record["coverage_start_date"] = date.today()
    
    store[DEPENDENTS_COLLECTION][record_id] = record
    return record

def get_dependents(store: dict[str, Any], member_id: str = None, relationship: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DEPENDENTS_COLLECTION].values())
    
    # Member filter
    if member_id:
        items = [i for i in items if i.get("member_id") == member_id]
    
    # Relationship filter
    if relationship:
        items = [i for i in items if i.get("relationship") == relationship]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_dependent(store: dict[str, Any], dependent_id: str) -> Optional[dict]:
    return store[DEPENDENTS_COLLECTION].get(dependent_id)

def update_dependent(store: dict[str, Any], dependent_id: str, data: UpdateDependentRequest) -> Optional[dict]:
    record = store[DEPENDENTS_COLLECTION].get(dependent_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_dependent(store: dict[str, Any], dependent_id: str) -> bool:
    if dependent_id not in store[DEPENDENTS_COLLECTION]:
        return False
    del store[DEPENDENTS_COLLECTION][dependent_id]
    return True

# Plan functions
def create_plan(store: dict[str, Any], data: CreatePlanRequest) -> dict:
    # Validate unique plan_code
    existing_codes = [p.get("plan_code") for p in store[PLANS_COLLECTION].values()]
    if data.plan_code in existing_codes:
        raise ValueError("Plan code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[PLANS_COLLECTION][record_id] = record
    return record

def get_plans(store: dict[str, Any], status: str = None, plan_type: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PLANS_COLLECTION].values())
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Plan type filter
    if plan_type:
        items = [i for i in items if i.get("plan_type") == plan_type]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_plan(store: dict[str, Any], plan_id: str) -> Optional[dict]:
    return store[PLANS_COLLECTION].get(plan_id)

def update_plan(store: dict[str, Any], plan_id: str, data: UpdatePlanRequest) -> Optional[dict]:
    record = store[PLANS_COLLECTION].get(plan_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return  # Already seeded
    
    # Create admin user
    admin_id = str(uuid.uuid4())
    store[USERS_COLLECTION][admin_id] = {
        "id": admin_id,
        "email": "admin@healthdash.com",
        "password": "admin123",
        "role": "admin",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    # Create member user
    member_user_id = str(uuid.uuid4())
    store[USERS_COLLECTION][member_user_id] = {
        "id": member_user_id,
        "email": "john.doe@email.com",
        "password": "member123",
        "role": "member",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    # Create sample plans
    today = date.today()
    
    plan1_id = str(uuid.uuid4())
    plan1 = {
        "id": plan1_id,
        "plan_name": "HealthPlus Basic",
        "plan_code": "HP-BASIC-001",
        "plan_type": "individual",
        "description": "Basic coverage for individual members",
        "monthly_premium": Decimal("299.99"),
        "deductible_individual": Decimal("1500.00"),
        "deductible_family": Decimal("3000.00"),
        "out_of_pocket_max_individual": Decimal("6000.00"),
        "out_of_pocket_max_family": Decimal("12000.00"),
        "copay_primary_care": Decimal("25.00"),
        "copay_specialist": Decimal("50.00"),
        "status": "active",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[PLANS_COLLECTION][plan1_id] = plan1
    
    plan2_id = str(uuid.uuid4())
    plan2 = {
        "id": plan2_id,
        "plan_name": "HealthPlus Family",
        "plan_code": "HP-FAMILY-001",
        "plan_type": "family",
        "description": "Comprehensive coverage for families",
        "monthly_premium": Decimal("699.99"),
        "deductible_individual": Decimal("1000.00"),
        "deductible_family": Decimal("2000.00"),
        "out_of_pocket_max_individual": Decimal("5000.00"),
        "out_of_pocket_max_family": Decimal("10000.00"),
        "copay_primary_care": Decimal("20.00"),
        "copay_specialist": Decimal("40.00"),
        "status": "active",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[PLANS_COLLECTION][plan2_id] = plan2
    
    # Create sample members
    member1_id = str(uuid.uuid4())
    member1 = {
        "id": member1_id,
        "member_number": "MBR-000001",
        "first_name": "John",
        "last_name": "Doe",
        "email": "john.doe@email.com",
        "phone": "(555) 123-4567",
        "date_of_birth": date(1985, 3, 15),
        "address": "123 Main St, Anytown, ST 12345",
        "status": "active",
        "plan_id": plan1_id,
        "enrollment_date": today - timedelta(days=90),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[MEMBERS_COLLECTION][member1_id] = member1
    
    member2_id = str(uuid.uuid4())
    member2 = {
        "id": member2_id,
        "member_number": "MBR-000002",
        "first_name": "Jane",
        "last_name": "Smith",
        "email": "jane.smith@email.com",
        "phone": "(555) 987-6543",
        "date_of_birth": date(1990, 7, 22),
        "address": "456 Oak Ave, Somewhere, ST 67890",
        "status": "active",
        "plan_id": plan2_id,
        "enrollment_date": today - timedelta(days=60),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[MEMBERS_COLLECTION][member2_id] = member2
    
    # Create coverage records
    coverage1_id = str(uuid.uuid4())
    coverage1 = {
        "id": coverage1_id,
        "member_id": member1_id,
        "plan_id": plan1_id,
        "policy_number": "POL-000001",
        "effective_date": today - timedelta(days=90),
        "termination_date": None,
        "deductible_individual": plan1["deductible_individual"],
        "deductible_family": plan1["deductible_family"],
        "out_of_pocket_max_individual": plan1["out_of_pocket_max_individual"],
        "out_of_pocket_max_family": plan1["out_of_pocket_max_family"],
        "copay_primary_care": plan1["copay_primary_care"],
        "copay_specialist": plan1["copay_specialist"],
        "deductible_met_individual": Decimal("250.00"),
        "deductible_met_family": Decimal("250.00"),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[COVERAGE_COLLECTION][coverage1_id] = coverage1
    
    coverage2_id = str(uuid.uuid4())
    coverage2 = {
        "id": coverage2_id,
        "member_id": member2_id,
        "plan_id": plan2_id,
        "policy_number": "POL-000002",
        "effective_date": today - timedelta(days=60),
        "termination_date": None,
        "deductible_individual": plan2["deductible_individual"],
        "deductible_family": plan2["deductible_family"],
        "out_of_pocket_max_individual": plan2["out_of_pocket_max_individual"],
        "out_of_pocket_max_family": plan2["out_of_pocket_max_family"],
        "copay_primary_care": plan2["copay_primary_care"],
        "copay_specialist": plan2["copay_specialist"],
        "deductible_met_individual": Decimal("150.00"),
        "deductible_met_family": Decimal("300.00"),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[COVERAGE_COLLECTION][coverage2_id] = coverage2
    
    # Create sample dependents
    dependent1_id = str(uuid.uuid4())
    dependent1 = {
        "id": dependent1_id,
        "member_id": member2_id,
        "first_name": "Emma",
        "last_name": "Smith",
        "date_of_birth": date(2015, 4, 10),
        "relationship": "child",
        "is_covered": True,
        "coverage_start_date": today - timedelta(days=60),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[DEPENDENTS_COLLECTION][dependent1_id] = dependent1
    
    # Create sample claims
    claim1_id = str(uuid.uuid4())
    claim1 = {
        "id": claim1_id,
        "member_id": member1_id,
        "claim_number": "CLM-000001",
        "service_date": today - timedelta(days=30),
        "provider_name": "City Medical Center",
        "provider_npi": "1234567890",
        "diagnosis": "Annual physical examination",
        "procedure_code": "99213",
        "total_amount": Decimal("350.00"),
        "covered_amount": Decimal("280.00"),
        "member_responsibility": Decimal("70.00"),
        "status": "approved",
        "processed_date": datetime.utcnow() - timedelta(days=25),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[CLAIMS_COLLECTION][claim1_id] = claim1
    
    claim2_id = str(uuid.uuid4())
    claim2 = {
        "id": claim2_id,
        "member_id": member2_id,
        "claim_number": "CLM-000002",
        "service_date": today - timedelta(days=15),
        "provider_name": "Downtown Urgent Care",
        "provider_npi": "9876543210",
        "diagnosis": "Upper respiratory infection",
        "procedure_code": "99214",
        "total_amount": Decimal("185.00"),
        "covered_amount": Decimal("150.00"),
        "member_responsibility": Decimal("35.00"),
        "status": "processing",
        "processed_date": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    store[CLAIMS_COLLECTION][claim2_id] = claim2