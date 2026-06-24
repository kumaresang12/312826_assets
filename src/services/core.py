import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate,
    CohortCreate, CohortUpdate,
    FeeCreate, FeeUpdate,
    PaymentCreate
)
from src.database import get_store


# Helper functions
def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:04d}"


def _next_fee_number(store: dict[str, Any]) -> str:
    count = len(store["fees"])
    return f"FEE-{count + 1:04d}"


def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store["payments"])
    return f"PAY-{count + 1:04d}"


def _get_cohort_status(start_date: date, end_date: date) -> str:
    today = date.today()
    if today < start_date:
        return "UPCOMING"
    elif today > end_date:
        return "COMPLETED"
    return "ACTIVE"


def _calculate_fee_total(amount: float, tax_amount: float, waiver_percentage: Optional[float]) -> float:
    waiver = waiver_percentage or 0
    discount_amount = amount * waiver / 100
    return amount + tax_amount - discount_amount


def _calculate_fee_amount_paid(store: dict[str, Any], fee_id: str) -> float:
    total = 0.0
    for payment in store["payments"].values():
        if payment["fee_id"] == fee_id and payment["status"] == "COMPLETED":
            total += payment["amount"]
    return total


def _get_cohort_enrolled_count(store: dict[str, Any], cohort_id: str) -> int:
    count = 0
    for student in store["students"].values():
        if student.get("cohort_id") == cohort_id:
            count += 1
    return count


def _get_student_total_fees_due(store: dict[str, Any], student_id: str) -> float:
    total = 0.0
    for fee in store["fees"].values():
        if fee["student_id"] == student_id and fee["status"] not in ["PAID", "REFUNDED"]:
            amount_paid = _calculate_fee_amount_paid(store, fee["id"])
            total_amount = _calculate_fee_total(
                fee["amount"], fee["tax_amount"], fee.get("waiver_percentage")
            )
            total += max(0, total_amount - amount_paid)
    return total


def _get_student_total_paid(store: dict[str, Any], student_id: str) -> float:
    total = 0.0
    student_fee_ids = {f["id"] for f in store["fees"].values() if f["student_id"] == student_id}
    for payment in store["payments"].values():
        if payment["fee_id"] in student_fee_ids and payment["status"] == "COMPLETED":
            total += payment["amount"]
    return total


def _update_fee_status(store: dict[str, Any], fee_id: str) -> None:
    fee = store["fees"].get(fee_id)
    if not fee:
        return
    
    amount_paid = _calculate_fee_amount_paid(store, fee_id)
    total_amount = _calculate_fee_total(
        fee["amount"], fee["tax_amount"], fee.get("waiver_percentage")
    )
    balance_due = total_amount - amount_paid
    
    today = date.today()
    due_date = fee["due_date"]
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    
    if balance_due <= 0:
        fee["status"] = "PAID"
    elif amount_paid > 0:
        fee["status"] = "PARTIALLY_PAID"
    elif due_date < today:
        fee["status"] = "OVERDUE"
    elif fee["status"] not in ["REFUNDED"]:
        fee["status"] = "ACTIVE"
    
    fee["updated_at"] = datetime.utcnow()


# Student CRUD
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check email uniqueness
    for student in store["students"].values():
        if student["email"].lower() == data.email.lower():
            return {"error": "email_exists"}
    
    # Verify cohort exists if provided
    if data.cohort_id and data.cohort_id not in store["cohorts"]:
        return {"error": "cohort_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "full_name": data.full_name,
        "email": data.email,
        "phone": data.phone,
        "cohort_id": data.cohort_id,
        "status": data.status,
        "canvas_user_id": None,
        "orientation_completed": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store["students"][record_id] = record
    return _enrich_student(store, record)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    return _enrich_student(store, record)


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    enriched = dict(student)
    cohort_name = None
    if student.get("cohort_id"):
        cohort = store["cohorts"].get(student["cohort_id"])
        if cohort:
            cohort_name = cohort["name"]
    
    enriched["cohort_name"] = cohort_name
    enriched["total_fees_due"] = _get_student_total_fees_due(store, student["id"])
    enriched["total_paid"] = _get_student_total_paid(store, student["id"])
    return enriched


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    cohort_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["students"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("full_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by cohort
    if cohort_id:
        items = [i for i in items if i.get("cohort_id") == cohort_id]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_student(store, s) for s in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being changed
    if "email" in update_data and update_data["email"]:
        for student in store["students"].values():
            if student["id"] != student_id and student["email"].lower() == update_data["email"].lower():
                return {"error": "email_exists"}
    
    # Verify cohort exists if being changed
    if "cohort_id" in update_data and update_data["cohort_id"]:
        if update_data["cohort_id"] not in store["cohorts"]:
            return {"error": "cohort_not_found"}
    
    for field, value in update_data.items():
        if field not in ["id", "student_number"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_student(store, record)


def delete_student(store: dict[str, Any], student_id: str) -> Optional[bool]:
    if student_id not in store["students"]:
        return None
    
    # Check for fees
    for fee in store["fees"].values():
        if fee["student_id"] == student_id:
            return {"error": "has_fees"}
    
    del store["students"][student_id]
    return True


# Cohort CRUD
def create_cohort(store: dict[str, Any], data: CohortCreate) -> dict:
    if data.end_date <= data.start_date:
        return {"error": "end_date must be after start_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    status = _get_cohort_status(data.start_date, data.end_date)
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "capacity": data.capacity,
        "status": status,
        "canvas_course_id": data.canvas_course_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["cohorts"][record_id] = record
    return _enrich_cohort(store, record)


def get_cohort(store: dict[str, Any], cohort_id: str) -> Optional[dict]:
    record = store["cohorts"].get(cohort_id)
    if not record:
        return None
    return _enrich_cohort(store, record)


def _enrich_cohort(store: dict[str, Any], cohort: dict) -> dict:
    enriched = dict(cohort)
    enriched["enrolled_count"] = _get_cohort_enrolled_count(store, cohort["id"])
    return enriched


def get_cohorts(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["cohorts"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_cohort(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_cohort(store: dict[str, Any], cohort_id: str, data: CohortUpdate) -> Optional[dict]:
    record = store["cohorts"].get(cohort_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if being changed
    start_date = update_data.get("start_date", record["start_date"])
    end_date = update_data.get("end_date", record["end_date"])
    
    if isinstance(start_date, str):
        start_date = date.fromisoformat(start_date)
    if isinstance(end_date, str):
        end_date = date.fromisoformat(end_date)
    
    if end_date <= start_date:
        return {"error": "end_date must be after start_date"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_cohort(store, record)


def delete_cohort(store: dict[str, Any], cohort_id: str) -> Optional[bool]:
    if cohort_id not in store["cohorts"]:
        return None
    
    # Check for students
    for student in store["students"].values():
        if student.get("cohort_id") == cohort_id:
            return {"error": "has_students"}
    
    del store["cohorts"][cohort_id]
    return True


# Fee CRUD
def create_fee(store: dict[str, Any], data: FeeCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "student_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    today = date.today()
    status = "ACTIVE" if data.due_date >= today else "OVERDUE"
    
    total_amount = _calculate_fee_total(data.amount, data.tax_amount, data.waiver_percentage)
    
    record = {
        "id": record_id,
        "fee_number": _next_fee_number(store),
        "student_id": data.student_id,
        "fee_type": data.fee_type,
        "description": data.description,
        "amount": data.amount,
        "tax_amount": data.tax_amount,
        "due_date": data.due_date,
        "status": status,
        "discount_code": data.discount_code,
        "waiver_percentage": data.waiver_percentage,
        "created_at": now,
        "updated_at": now,
    }
    
    store["fees"][record_id] = record
    return _enrich_fee(store, record)


def get_fee(store: dict[str, Any], fee_id: str) -> Optional[dict]:
    record = store["fees"].get(fee_id)
    if not record:
        return None
    return _enrich_fee(store, record)


def _enrich_fee(store: dict[str, Any], fee: dict) -> dict:
    enriched = dict(fee)
    
    student = store["students"].get(fee["student_id"])
    enriched["student_name"] = student["full_name"] if student else None
    
    total_amount = _calculate_fee_total(
        fee["amount"], fee["tax_amount"], fee.get("waiver_percentage")
    )
    amount_paid = _calculate_fee_amount_paid(store, fee["id"])
    
    enriched["total_amount"] = total_amount
    enriched["amount_paid"] = amount_paid
    enriched["balance_due"] = max(0, total_amount - amount_paid)
    
    return enriched


def get_fees(
    store: dict[str, Any],
    student_id: str = None,
    status: str = None,
    fee_type: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["fees"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if fee_type:
        items = [i for i in items if i.get("fee_type") == fee_type]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_fee(store, f) for f in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_fee(store: dict[str, Any], fee_id: str, data: FeeUpdate) -> Optional[dict]:
    record = store["fees"].get(fee_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field not in ["student_id"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Auto-update status based on new values
    _update_fee_status(store, fee_id)
    
    return _enrich_fee(store, record)


def delete_fee(store: dict[str, Any], fee_id: str) -> Optional[bool]:
    if fee_id not in store["fees"]:
        return None
    
    # Check for payments
    for payment in store["payments"].values():
        if payment["fee_id"] == fee_id:
            return {"error": "has_payments"}
    
    del store["fees"][fee_id]
    return True


# Payment CRUD
def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    fee = store["fees"].get(data.fee_id)
    if not fee:
        return {"error": "fee_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        "fee_id": data.fee_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "status": "COMPLETED",
        "transaction_reference": data.transaction_reference,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    
    store["payments"][record_id] = record
    
    # Update fee status
    _update_fee_status(store, data.fee_id)
    
    return _enrich_payment(store, record)


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    record = store["payments"].get(payment_id)
    if not record:
        return None
    return _enrich_payment(store, record)


def _enrich_payment(store: dict[str, Any], payment: dict) -> dict:
    enriched = dict(payment)
    
    fee = store["fees"].get(payment["fee_id"])
    if fee:
        student = store["students"].get(fee["student_id"])
        enriched["student_id"] = fee["student_id"]
        enriched["student_name"] = student["full_name"] if student else None
    else:
        enriched["student_id"] = None
        enriched["student_name"] = None
    
    return enriched


def get_payments(
    store: dict[str, Any],
    fee_id: str = None,
    student_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["payments"].values())
    
    if fee_id:
        items = [i for i in items if i.get("fee_id") == fee_id]
    
    if student_id:
        student_fee_ids = {f["id"] for f in store["fees"].values() if f["student_id"] == student_id}
        items = [i for i in items if i.get("fee_id") in student_fee_ids]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_payment(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# Dashboard
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    cohorts = list(store["cohorts"].values())
    fees = list(store["fees"].values())
    payments = list(store["payments"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "ACTIVE")
    pending_students = sum(1 for s in students if s.get("status") == "PENDING")
    
    total_cohorts = len(cohorts)
    active_cohorts = sum(1 for c in cohorts if c.get("status") == "ACTIVE")
    
    # Calculate outstanding fees
    total_fees_outstanding = 0.0
    overdue_fees_count = 0
    for fee in fees:
        if fee.get("status") not in ["PAID", "REFUNDED"]:
            total_amount = _calculate_fee_total(
                fee["amount"], fee["tax_amount"], fee.get("waiver_percentage")
            )
            amount_paid = _calculate_fee_amount_paid(store, fee["id"])
            total_fees_outstanding += max(0, total_amount - amount_paid)
        
        if fee.get("status") == "OVERDUE":
            overdue_fees_count += 1
    
    # Total payments collected
    total_payments_collected = sum(
        p["amount"] for p in payments if p.get("status") == "COMPLETED"
    )
    
    # Orientation completion rate
    orientation_completion_rate = 0.0
    if active_students > 0:
        completed = sum(1 for s in students if s.get("status") == "ACTIVE" and s.get("orientation_completed"))
        orientation_completion_rate = (completed / active_students) * 100
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "pending_students": pending_students,
        "total_cohorts": total_cohorts,
        "active_cohorts": active_cohorts,
        "total_fees_outstanding": round(total_fees_outstanding, 2),
        "total_payments_collected": round(total_payments_collected, 2),
        "overdue_fees_count": overdue_fees_count,
        "orientation_completion_rate": round(orientation_completion_rate, 2),
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["students"]:
        return
    
    today = date.today()
    
    # Create cohorts
    cohort1_data = CohortCreate(
        name="Fall 2024 Software Engineering",
        description="Intensive 16-week software engineering bootcamp",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=90),
        capacity=30,
        canvas_course_id="CANVAS-SE-2024"
    )
    cohort1 = create_cohort(store, cohort1_data)
    
    cohort2_data = CohortCreate(
        name="Spring 2025 Data Science",
        description="Data science and machine learning program",
        start_date=today + timedelta(days=60),
        end_date=today + timedelta(days=180),
        capacity=25,
        canvas_course_id="CANVAS-DS-2025"
    )
    cohort2 = create_cohort(store, cohort2_data)
    
    cohort3_data = CohortCreate(
        name="Winter 2024 UX Design",
        description="User experience design fundamentals",
        start_date=today - timedelta(days=120),
        end_date=today - timedelta(days=30),
        capacity=20,
        canvas_course_id="CANVAS-UX-2024"
    )
    cohort3 = create_cohort(store, cohort3_data)
    
    # Create students
    student1_data = StudentCreate(
        full_name="Alice Johnson",
        email="alice.johnson@example.com",
        phone="+1-555-0101",
        cohort_id=cohort1["id"],
        status="ACTIVE"
    )
    student1 = create_student(store, student1_data)
    store["students"][student1["id"]]["orientation_completed"] = True
    store["students"][student1["id"]]["canvas_user_id"] = "CANVAS-U-001"
    
    student2_data = StudentCreate(
        full_name="Bob Smith",
        email="bob.smith@example.com",
        phone="+1-555-0102",
        cohort_id=cohort1["id"],
        status="ACTIVE"
    )
    student2 = create_student(store, student2_data)
    store["students"][student2["id"]]["orientation_completed"] = True
    store["students"][student2["id"]]["canvas_user_id"] = "CANVAS-U-002"
    
    student3_data = StudentCreate(
        full_name="Carol Davis",
        email="carol.davis@example.com",
        phone="+1-555-0103",
        cohort_id=cohort2["id"],
        status="PENDING"
    )
    student3 = create_student(store, student3_data)
    
    student4_data = StudentCreate(
        full_name="David Wilson",
        email="david.wilson@example.com",
        phone="+1-555-0104",
        cohort_id=cohort3["id"],
        status="GRADUATED"
    )
    student4 = create_student(store, student4_data)
    store["students"][student4["id"]]["orientation_completed"] = True
    
    student5_data = StudentCreate(
        full_name="Emma Brown",
        email="emma.brown@example.com",
        phone="+1-555-0105",
        status="PENDING"
    )
    student5 = create_student(store, student5_data)
    
    # Create fees
    fee1_data = FeeCreate(
        student_id=student1["id"],
        fee_type="COHORT_BASED",
        description="Software Engineering Bootcamp Tuition",
        amount=15000.00,
        tax_amount=0,
        due_date=today + timedelta(days=30)
    )
    fee1 = create_fee(store, fee1_data)
    
    fee2_data = FeeCreate(
        student_id=student2["id"],
        fee_type="COHORT_BASED",
        description="Software Engineering Bootcamp Tuition",
        amount=15000.00,
        tax_amount=0,
        due_date=today - timedelta(days=15),
        waiver_percentage=10.0
    )
    fee2 = create_fee(store, fee2_data)
    
    fee3_data = FeeCreate(
        student_id=student3["id"],
        fee_type="ONE_TIME",
        description="Application Fee",
        amount=100.00,
        tax_amount=8.00,
        due_date=today + timedelta(days=7)
    )
    fee3 = create_fee(store, fee3_data)
    
    fee4_data = FeeCreate(
        student_id=student1["id"],
        fee_type="COURSE_SPECIFIC",
        description="Lab Materials Fee",
        amount=500.00,
        tax_amount=40.00,
        due_date=today + timedelta(days=60)
    )
    fee4 = create_fee(store, fee4_data)
    
    # Create payments
    payment1_data = PaymentCreate(
        fee_id=fee1["id"],
        amount=5000.00,
        payment_method="CREDIT_CARD",
        transaction_reference="TXN-2024-001",
        notes="First installment"
    )
    create_payment(store, payment1_data)
    
    payment2_data = PaymentCreate(
        fee_id=fee2["id"],
        amount=13500.00,
        payment_method="BANK_TRANSFER",
        transaction_reference="TXN-2024-002",
        notes="Full payment with scholarship"
    )
    create_payment(store, payment2_data)
    
    payment3_data = PaymentCreate(
        fee_id=fee3["id"],
        amount=108.00,
        payment_method="DEBIT_CARD",
        transaction_reference="TXN-2024-003",
        notes="Application fee - paid in full"
    )
    create_payment(store, payment3_data)