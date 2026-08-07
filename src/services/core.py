import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate, DecisionCreate,
    DocumentCreate, DocumentUpdate,
    TaskCreate, TaskUpdate, TaskCompletion
)
from src.database import get_store

_APPLICATIONS = "applications"
_DOCUMENTS = "documents"
_TASKS = "tasks"


def _generate_application_number(store: dict[str, Any]) -> str:
    """Generate application number as MTG-YYYYMMDD-NNN."""
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    prefix = f"MTG-{date_str}-"
    
    existing_today = [
        app for app in store[_APPLICATIONS].values()
        if app.get("application_number", "").startswith(prefix)
    ]
    count = len(existing_today) + 1
    return f"{prefix}{count:03d}"


def _compute_dti_ratio(monthly_income: Optional[float], monthly_debt: Optional[float]) -> Optional[float]:
    """Compute DTI ratio as (monthly_debt / monthly_income) * 100."""
    if monthly_income and monthly_income > 0 and monthly_debt is not None:
        return round((monthly_debt / monthly_income) * 100, 2)
    return None


def _compute_ltv_ratio(loan_amount: float, property_value: float) -> Optional[float]:
    """Compute LTV ratio as (loan_amount / property_value) * 100."""
    if property_value > 0:
        return round((loan_amount / property_value) * 100, 2)
    return None


def _classify_decision_type(
    dti_ratio: Optional[float],
    credit_score: Optional[int],
    loan_amount: float
) -> Optional[str]:
    """Auto-classify decision type based on business rules."""
    if dti_ratio is None:
        return None
    
    # Committee required: DTI >45%, loan >$1M, or credit <620
    if dti_ratio > 45 or loan_amount > 1000000 or (credit_score and credit_score < 620):
        return "committee_required"
    
    # Manual underwriting: DTI 43-45%
    if dti_ratio > 43:
        return "manual_underwriting"
    
    # Conditional: DTI 40-43%
    if dti_ratio > 40:
        return "conditional"
    
    # Auto-approval: DTI ≤40%, credit_score ≥740, loan_amount ≤$750K
    if credit_score and credit_score >= 740 and loan_amount <= 750000:
        return "auto_approved"
    
    return "manual_underwriting"


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    data_dict = data.model_dump()
    dti_ratio = _compute_dti_ratio(data_dict.get("monthly_income"), data_dict.get("monthly_debt"))
    ltv_ratio = _compute_ltv_ratio(data_dict["loan_amount"], data_dict["property_value"])
    
    record = {
        "id": record_id,
        "application_number": _generate_application_number(store),
        **data_dict,
        "dti_ratio": dti_ratio,
        "ltv_ratio": ltv_ratio,
        "credit_score": None,
        "status": "draft",
        "decision_type": None,
        "assigned_to": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)


def get_applications(
    store: dict[str, Any],
    status: Optional[str] = None,
    applicant_name: Optional[str] = None,
    assigned_to: Optional[str] = None,
    min_loan_amount: Optional[float] = None,
    max_loan_amount: Optional[float] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by applicant name (search in first + last name)
    if applicant_name:
        name_lower = applicant_name.lower()
        items = [
            i for i in items
            if name_lower in f"{i.get('applicant_first_name', '')} {i.get('applicant_last_name', '')}".lower()
        ]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Filter by loan amount range
    if min_loan_amount is not None:
        items = [i for i in items if i.get("loan_amount", 0) >= min_loan_amount]
    if max_loan_amount is not None:
        items = [i for i in items if i.get("loan_amount", 0) <= max_loan_amount]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "applicant_name":
        items.sort(
            key=lambda i: f"{i.get('applicant_first_name', '')} {i.get('applicant_last_name', '')}".lower(),
            reverse=reverse
        )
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
        "page_size": page_size
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recompute ratios if relevant fields changed
    if "monthly_income" in update_data or "monthly_debt" in update_data:
        record["dti_ratio"] = _compute_dti_ratio(record.get("monthly_income"), record.get("monthly_debt"))
    
    if "loan_amount" in update_data or "property_value" in update_data:
        record["ltv_ratio"] = _compute_ltv_ratio(record["loan_amount"], record["property_value"])
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS]:
        return False
    
    # Cascade delete documents
    docs_to_delete = [
        doc_id for doc_id, doc in store[_DOCUMENTS].items()
        if doc.get("application_id") == application_id
    ]
    for doc_id in docs_to_delete:
        del store[_DOCUMENTS][doc_id]
    
    # Cascade delete tasks
    tasks_to_delete = [
        task_id for task_id, task in store[_TASKS].items()
        if task.get("application_id") == application_id
    ]
    for task_id in tasks_to_delete:
        del store[_TASKS][task_id]
    
    del store[_APPLICATIONS][application_id]
    return True


def submit_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Validate required fields
    if record.get("monthly_income") is None or record.get("monthly_debt") is None:
        return {"error": "Monthly income and monthly debt are required to submit"}
    
    # Check for at least one document
    has_documents = any(
        doc.get("application_id") == application_id
        for doc in store[_DOCUMENTS].values()
    )
    if not has_documents:
        return {"error": "At least one document is required to submit"}
    
    if record.get("status") != "draft":
        return {"error": "Only draft applications can be submitted"}
    
    record["status"] = "submitted"
    record["updated_at"] = datetime.utcnow()
    
    # Auto-create document_validation task for operations
    task_data = TaskCreate(
        application_id=application_id,
        task_type="document_validation",
        assigned_role="operations",
        title=f"Validate documents for {record['application_number']}",
        description="Review and validate all uploaded documents for completeness and accuracy.",
        priority="medium"
    )
    create_task(store, task_data)
    
    return record


def record_decision(store: dict[str, Any], application_id: str, data: DecisionCreate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") not in ["submitted", "under_review", "documents_pending", "committee_review"]:
        return {"error": "Application is not in a reviewable state"}
    
    decision = data.decision
    
    if decision == "approved":
        record["status"] = "approved"
        record["decision_type"] = _classify_decision_type(
            record.get("dti_ratio"),
            record.get("credit_score"),
            record["loan_amount"]
        )
    elif decision == "conditionally_approved":
        record["status"] = "conditionally_approved"
        record["decision_type"] = "conditional"
        # Create follow-up task
        task_data = TaskCreate(
            application_id=application_id,
            task_type="compliance_check",
            assigned_role="compliance",
            title=f"Verify conditions for {record['application_number']}",
            description=f"Conditions: {data.conditions or 'See notes'}",
            priority="high"
        )
        create_task(store, task_data)
    elif decision == "denied":
        record["status"] = "denied"
    elif decision == "escalate_to_committee":
        record["status"] = "committee_review"
        record["decision_type"] = "committee_required"
        # Create committee review task
        task_data = TaskCreate(
            application_id=application_id,
            task_type="committee_review",
            assigned_role="committee",
            title=f"Committee review for {record['application_number']}",
            description=f"Escalation reason: {data.reason}",
            priority="urgent"
        )
        create_task(store, task_data)
    
    # Add decision notes
    existing_notes = record.get("notes") or ""
    decision_note = f"[{datetime.utcnow().isoformat()}] Decision: {decision}. Reason: {data.reason}"
    if data.conditions:
        decision_note += f" Conditions: {data.conditions}"
    record["notes"] = f"{existing_notes}\n{decision_note}".strip()
    
    record["updated_at"] = datetime.utcnow()
    return record


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Validate application exists
    if data.application_id not in store[_APPLICATIONS]:
        return {"error": "Application not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "validation_status": "pending",
        "ocr_confidence_score": None,
        "extracted_data": None,
        "validation_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS].get(document_id)


def get_documents(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    document_type: Optional[str] = None,
    validation_status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DOCUMENTS].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if validation_status:
        items = [i for i in items if i.get("validation_status") == validation_status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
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


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True


def validate_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    # Simulate OCR validation - set status to processing
    record["validation_status"] = "processing"
    record["updated_at"] = datetime.utcnow()
    
    # In a real implementation, this would trigger an async OCR job
    # For demo purposes, we'll simulate completion with random confidence
    import random
    confidence = round(random.uniform(75, 99), 2)
    record["ocr_confidence_score"] = confidence
    record["validation_status"] = "validated" if confidence >= 80 else "requires_review"
    record["extracted_data"] = {
        "document_type": record["document_type"],
        "processed_at": datetime.utcnow().isoformat(),
        "confidence": confidence
    }
    
    return record


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    # Validate application exists
    if data.application_id not in store[_APPLICATIONS]:
        return {"error": "Application not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "outcome": None,
        "notes": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store[_TASKS].get(task_id)


def get_tasks(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    assigned_role: Optional[str] = None,
    assigned_to: Optional[str] = None,
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TASKS].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if assigned_role:
        items = [i for i in items if i.get("assigned_role") == assigned_role]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=not reverse)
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
        "page_size": page_size
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def complete_task(store: dict[str, Any], task_id: str, data: TaskCompletion) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    if record.get("status") == "completed":
        return {"error": "Task is already completed"}
    
    record["status"] = "completed"
    record["outcome"] = data.outcome
    if data.notes:
        existing_notes = record.get("notes") or ""
        record["notes"] = f"{existing_notes}\n{data.notes}".strip() if existing_notes else data.notes
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    documents = list(store[_DOCUMENTS].values())
    tasks = list(store[_TASKS].values())
    
    now = datetime.utcnow()
    current_month = now.month
    current_year = now.year
    
    total_applications = len(applications)
    
    # Pending review = submitted, under_review, documents_pending, committee_review
    pending_statuses = ["submitted", "under_review", "documents_pending", "committee_review"]
    pending_review = sum(1 for app in applications if app.get("status") in pending_statuses)
    
    # Approved/denied this month
    approved_this_month = sum(
        1 for app in applications
        if app.get("status") == "approved"
        and app.get("updated_at")
        and app["updated_at"].month == current_month
        and app["updated_at"].year == current_year
    )
    
    denied_this_month = sum(
        1 for app in applications
        if app.get("status") == "denied"
        and app.get("updated_at")
        and app["updated_at"].month == current_month
        and app["updated_at"].year == current_year
    )
    
    # Documents pending validation
    documents_pending_validation = sum(
        1 for doc in documents
        if doc.get("validation_status") in ["pending", "processing"]
    )
    
    # Overdue tasks
    today = now.date()
    tasks_overdue = sum(
        1 for task in tasks
        if task.get("status") not in ["completed"]
        and task.get("due_date")
        and (task["due_date"].date() if isinstance(task["due_date"], datetime) else task["due_date"]) < today
    )
    
    # Average DTI ratio
    dti_values = [app["dti_ratio"] for app in applications if app.get("dti_ratio") is not None]
    average_dti_ratio = round(sum(dti_values) / len(dti_values), 2) if dti_values else None
    
    # Total loan value pending
    total_loan_value_pending = sum(
        app.get("loan_amount", 0)
        for app in applications
        if app.get("status") in pending_statuses
    )
    
    return {
        "total_applications": total_applications,
        "pending_review": pending_review,
        "approved_this_month": approved_this_month,
        "denied_this_month": denied_this_month,
        "documents_pending_validation": documents_pending_validation,
        "tasks_overdue": tasks_overdue,
        "average_dti_ratio": average_dti_ratio,
        "total_loan_value_pending": total_loan_value_pending
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_APPLICATIONS]:
        return  # Already seeded
    
    from datetime import timedelta
    
    # Create sample applications
    app1_data = ApplicationCreate(
        applicant_first_name="John",
        applicant_last_name="Smith",
        applicant_email="john.smith@email.com",
        applicant_phone="555-123-4567",
        applicant_ssn_last_four="1234",
        loan_amount=450000,
        property_value=550000,
        property_address="123 Oak Street, Austin, TX 78701",
        loan_purpose="purchase",
        monthly_income=12500,
        monthly_debt=3500,
        employment_status="employed"
    )
    app1 = create_application(store, app1_data)
    app1["credit_score"] = 760
    app1["status"] = "submitted"
    app1["updated_at"] = datetime.utcnow()
    
    app2_data = ApplicationCreate(
        applicant_first_name="Sarah",
        applicant_last_name="Johnson",
        applicant_email="sarah.johnson@email.com",
        applicant_phone="555-234-5678",
        applicant_ssn_last_four="5678",
        loan_amount=320000,
        property_value=400000,
        property_address="456 Maple Avenue, Denver, CO 80202",
        loan_purpose="refinance",
        monthly_income=9500,
        monthly_debt=2800,
        employment_status="employed"
    )
    app2 = create_application(store, app2_data)
    app2["credit_score"] = 720
    app2["status"] = "under_review"
    app2["updated_at"] = datetime.utcnow()
    
    app3_data = ApplicationCreate(
        applicant_first_name="Michael",
        applicant_last_name="Williams",
        applicant_email="michael.williams@email.com",
        applicant_phone="555-345-6789",
        loan_amount=780000,
        property_value=900000,
        property_address="789 Pine Road, Seattle, WA 98101",
        loan_purpose="purchase",
        monthly_income=18000,
        monthly_debt=7200,
        employment_status="self_employed"
    )
    app3 = create_application(store, app3_data)
    app3["credit_score"] = 695
    app3["status"] = "documents_pending"
    app3["updated_at"] = datetime.utcnow()
    
    app4_data = ApplicationCreate(
        applicant_first_name="Emily",
        applicant_last_name="Brown",
        applicant_email="emily.brown@email.com",
        applicant_phone="555-456-7890",
        loan_amount=275000,
        property_value=350000,
        property_address="321 Elm Street, Portland, OR 97201",
        loan_purpose="cash_out_refinance",
        monthly_income=8000,
        monthly_debt=2000,
        employment_status="employed"
    )
    app4 = create_application(store, app4_data)
    app4["credit_score"] = 780
    app4["status"] = "approved"
    app4["decision_type"] = "auto_approved"
    app4["updated_at"] = datetime.utcnow()
    
    # Create sample documents
    doc1_data = DocumentCreate(
        application_id=app1["id"],
        document_type="pay_stub",
        file_name="john_smith_paystub_jan2024.pdf",
        file_url="https://storage.example.com/docs/paystub_001.pdf",
        file_size_bytes=245000,
        notes="Current pay stub"
    )
    doc1 = create_document(store, doc1_data)
    doc1["validation_status"] = "validated"
    doc1["ocr_confidence_score"] = 95.5
    
    doc2_data = DocumentCreate(
        application_id=app1["id"],
        document_type="bank_statement",
        file_name="john_smith_bank_dec2023.pdf",
        file_url="https://storage.example.com/docs/bank_001.pdf",
        file_size_bytes=380000
    )
    create_document(store, doc2_data)
    
    doc3_data = DocumentCreate(
        application_id=app2["id"],
        document_type="tax_return",
        file_name="sarah_johnson_tax_2023.pdf",
        file_url="https://storage.example.com/docs/tax_001.pdf",
        file_size_bytes=520000
    )
    doc3 = create_document(store, doc3_data)
    doc3["validation_status"] = "processing"
    
    doc4_data = DocumentCreate(
        application_id=app3["id"],
        document_type="id_document",
        file_name="michael_williams_drivers_license.pdf",
        file_url="https://storage.example.com/docs/id_001.pdf",
        file_size_bytes=180000
    )
    create_document(store, doc4_data)
    
    # Create sample tasks
    task1_data = TaskCreate(
        application_id=app1["id"],
        task_type="document_validation",
        assigned_role="operations",
        title="Validate documents for MTG application",
        description="Review and validate all uploaded documents for completeness.",
        priority="medium",
        due_date=datetime.utcnow() + timedelta(days=2)
    )
    create_task(store, task1_data)
    
    task2_data = TaskCreate(
        application_id=app2["id"],
        task_type="credit_review",
        assigned_role="underwriter",
        title="Credit review for Sarah Johnson",
        description="Perform detailed credit analysis and risk assessment.",
        priority="high",
        due_date=datetime.utcnow() + timedelta(days=1)
    )
    task2 = create_task(store, task2_data)
    task2["status"] = "in_progress"
    
    task3_data = TaskCreate(
        application_id=app3["id"],
        task_type="dti_calculation",
        assigned_role="underwriter",
        title="Calculate DTI for Michael Williams",
        description="Verify income and calculate debt-to-income ratio.",
        priority="medium",
        due_date=datetime.utcnow() - timedelta(days=1)  # Overdue
    )
    create_task(store, task3_data)
    
    task4_data = TaskCreate(
        application_id=app3["id"],
        task_type="compliance_check",
        assigned_role="compliance",
        title="Compliance review for high-value loan",
        description="Review application for regulatory compliance.",
        priority="high",
        due_date=datetime.utcnow() + timedelta(days=3)
    )
    create_task(store, task4_data)