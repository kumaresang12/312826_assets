import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    WorkerCreate, WorkerUpdate,
    DocumentCreate, DocumentUpdate,
    EquipmentRequestCreate, EquipmentRequestUpdate,
    OrientationTaskCreate, OrientationTaskUpdate,
)
from src.database import get_store


# Worker functions
def create_worker(store: dict[str, Any], data: WorkerCreate) -> Optional[dict]:
    # Check email uniqueness
    for worker in store["workers"].values():
        if worker["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "Not Started",
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["workers"][record_id] = record
    return record


def get_worker(store: dict[str, Any], worker_id: str) -> Optional[dict]:
    worker = store["workers"].get(worker_id)
    if worker:
        worker = _compute_worker_progress(store, worker)
    return worker


def get_workers(
    store: dict[str, Any],
    search: str = None,
    worker_type: str = None,
    status: str = None,
    manager_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["workers"].values())
    
    # Compute progress for each worker
    items = [_compute_worker_progress(store, w) for w in items]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    
    # Worker type filter
    if worker_type:
        items = [i for i in items if i.get("worker_type") == worker_type]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Manager ID filter (not applicable since we don't have manager_id field, but included for completeness)
    if manager_id:
        items = [i for i in items if i.get("manager_id") == manager_id]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "start_date":
        items.sort(key=lambda i: i.get("start_date") or date.min, reverse=reverse)
    elif sort_by == "status":
        status_order = {"Not Started": 0, "In Progress": 1, "At Risk": 2, "Blocked": 3, "Complete": 4}
        items.sort(key=lambda i: status_order.get(i.get("status", "Not Started"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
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


def update_worker(store: dict[str, Any], worker_id: str, data: WorkerUpdate) -> Optional[dict]:
    record = store["workers"].get(worker_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for worker in store["workers"].values():
            if worker["id"] != worker_id and worker["email"].lower() == update_data["email"].lower():
                return None
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record = _compute_worker_progress(store, record)
    return record


def delete_worker(store: dict[str, Any], worker_id: str) -> bool:
    if worker_id not in store["workers"]:
        return False
    
    # Cascade delete related items
    docs_to_delete = [doc_id for doc_id, doc in store["documents"].items() if doc.get("worker_id") == worker_id]
    for doc_id in docs_to_delete:
        del store["documents"][doc_id]
    
    equip_to_delete = [req_id for req_id, req in store["equipment_requests"].items() if req.get("worker_id") == worker_id]
    for req_id in equip_to_delete:
        del store["equipment_requests"][req_id]
    
    tasks_to_delete = [task_id for task_id, task in store["orientation_tasks"].items() if task.get("worker_id") == worker_id]
    for task_id in tasks_to_delete:
        del store["orientation_tasks"][task_id]
    
    del store["workers"][worker_id]
    return True


def _compute_worker_progress(store: dict[str, Any], worker: dict) -> dict:
    worker_id = worker["id"]
    
    # Get related items
    docs = [d for d in store["documents"].values() if d.get("worker_id") == worker_id]
    equip = [e for e in store["equipment_requests"].values() if e.get("worker_id") == worker_id]
    tasks = [t for t in store["orientation_tasks"].values() if t.get("worker_id") == worker_id]
    
    docs_completed = sum(1 for d in docs if d.get("status") == "Verified")
    equip_delivered = sum(1 for e in equip if e.get("status") == "Delivered")
    tasks_completed = sum(1 for t in tasks if t.get("status") == "Completed")
    
    total_items = len(docs) + len(equip) + len(tasks)
    completed_items = docs_completed + equip_delivered + tasks_completed
    
    if total_items > 0:
        progress = int((completed_items / total_items) * 100)
    else:
        progress = 0
    
    worker["progress_percent"] = progress
    
    # Auto-update status based on progress if not manually set to Blocked
    today = date.today()
    has_overdue = any(
        d.get("due_date") and d["due_date"] < today and d.get("status") not in ("Verified", "Rejected", "Expired")
        for d in docs
    )
    
    if worker.get("status") != "Blocked":
        if progress == 100:
            worker["status"] = "Complete"
        elif has_overdue:
            worker["status"] = "At Risk"
        elif progress > 0:
            worker["status"] = "In Progress"
        else:
            worker["status"] = "Not Started"
    
    return worker


def get_worker_progress(store: dict[str, Any], worker_id: str) -> Optional[dict]:
    worker = store["workers"].get(worker_id)
    if not worker:
        return None
    
    worker = _compute_worker_progress(store, worker)
    
    docs = [d for d in store["documents"].values() if d.get("worker_id") == worker_id]
    equip = [e for e in store["equipment_requests"].values() if e.get("worker_id") == worker_id]
    tasks = [t for t in store["orientation_tasks"].values() if t.get("worker_id") == worker_id]
    
    docs_completed = sum(1 for d in docs if d.get("status") == "Verified")
    equip_delivered = sum(1 for e in equip if e.get("status") == "Delivered")
    tasks_completed = sum(1 for t in tasks if t.get("status") == "Completed")
    
    return {
        "worker_id": worker_id,
        "worker_name": worker.get("name", ""),
        "overall_progress_percent": worker.get("progress_percent", 0),
        "documents_total": len(docs),
        "documents_completed": docs_completed,
        "equipment_total": len(equip),
        "equipment_delivered": equip_delivered,
        "orientation_total": len(tasks),
        "orientation_completed": tasks_completed,
        "status": worker.get("status", "Not Started"),
    }


# Document functions
def _get_worker_name(store: dict[str, Any], worker_id: str) -> str:
    worker = store["workers"].get(worker_id)
    return worker.get("name", "") if worker else ""


def _compute_document_fields(store: dict[str, Any], doc: dict) -> dict:
    today = date.today()
    due_date = doc.get("due_date")
    expiry_date = doc.get("expiry_date")
    status = doc.get("status", "Pending")
    
    # is_overdue: due_date < today AND status NOT IN (Verified, Rejected, Expired)
    is_overdue = False
    if due_date and status not in ("Verified", "Rejected", "Expired"):
        is_overdue = due_date < today
    
    # is_expiring_soon: expiry_date <= today + 30 days AND status = Verified
    is_expiring_soon = False
    if expiry_date and status == "Verified":
        is_expiring_soon = expiry_date <= today + timedelta(days=30)
    
    doc["is_overdue"] = is_overdue
    doc["is_expiring_soon"] = is_expiring_soon
    doc["worker_name"] = _get_worker_name(store, doc.get("worker_id", ""))
    
    return doc


def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    # Verify worker exists
    if data.worker_id not in store["workers"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "Pending",
        "file_url": None,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    return _compute_document_fields(store, record)


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    doc = store["documents"].get(document_id)
    if doc:
        doc = _compute_document_fields(store, doc)
    return doc


def get_documents(
    store: dict[str, Any],
    worker_id: str = None,
    status: str = None,
    expiring_within_days: int = None,
    overdue: bool = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["documents"].values())
    items = [_compute_document_fields(store, d) for d in items]
    
    # Filters
    if worker_id:
        items = [i for i in items if i.get("worker_id") == worker_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if expiring_within_days is not None:
        today = date.today()
        cutoff = today + timedelta(days=expiring_within_days)
        items = [i for i in items if i.get("expiry_date") and i["expiry_date"] <= cutoff and i["expiry_date"] >= today]
    
    if overdue is True:
        items = [i for i in items if i.get("is_overdue")]
    elif overdue is False:
        items = [i for i in items if not i.get("is_overdue")]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "document_name":
        items.sort(key=lambda i: i.get("document_name", "").lower(), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    elif sort_by == "expiry_date":
        items.sort(key=lambda i: i.get("expiry_date") or date.max, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    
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


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _compute_document_fields(store, record)


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


# Equipment Request functions
def _compute_equipment_fields(store: dict[str, Any], equip: dict) -> dict:
    equip["worker_name"] = _get_worker_name(store, equip.get("worker_id", ""))
    return equip


def create_equipment_request(store: dict[str, Any], data: EquipmentRequestCreate) -> Optional[dict]:
    # Verify worker exists
    if data.worker_id not in store["workers"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "Pending",
        "ordered_date": None,
        "shipped_date": None,
        "delivered_date": None,
        "tracking_number": None,
        "created_at": now,
        "updated_at": now,
    }
    store["equipment_requests"][record_id] = record
    return _compute_equipment_fields(store, record)


def get_equipment_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    equip = store["equipment_requests"].get(request_id)
    if equip:
        equip = _compute_equipment_fields(store, equip)
    return equip


def get_equipment_requests(
    store: dict[str, Any],
    worker_id: str = None,
    status: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["equipment_requests"].values())
    items = [_compute_equipment_fields(store, e) for e in items]
    
    # Filters
    if worker_id:
        items = [i for i in items if i.get("worker_id") == worker_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("item_name", "").lower()]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "item_name":
        items.sort(key=lambda i: i.get("item_name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "requested_date":
        items.sort(key=lambda i: i.get("requested_date") or date.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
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


def update_equipment_request(store: dict[str, Any], request_id: str, data: EquipmentRequestUpdate) -> Optional[dict]:
    record = store["equipment_requests"].get(request_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get("status")
    new_status = update_data.get("status", old_status)
    
    # Auto-set date fields when status changes
    today = date.today()
    if new_status != old_status:
        if new_status == "Ordered" and not record.get("ordered_date"):
            record["ordered_date"] = today
        elif new_status == "Shipped" and not record.get("shipped_date"):
            record["shipped_date"] = today
        elif new_status == "Delivered" and not record.get("delivered_date"):
            record["delivered_date"] = today
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _compute_equipment_fields(store, record)


def delete_equipment_request(store: dict[str, Any], request_id: str) -> bool:
    if request_id not in store["equipment_requests"]:
        return False
    del store["equipment_requests"][request_id]
    return True


# Orientation Task functions
def _compute_task_fields(store: dict[str, Any], task: dict) -> dict:
    task["worker_name"] = _get_worker_name(store, task.get("worker_id", ""))
    return task


def create_orientation_task(store: dict[str, Any], data: OrientationTaskCreate) -> Optional[dict]:
    # Verify worker exists
    if data.worker_id not in store["workers"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "Scheduled",
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["orientation_tasks"][record_id] = record
    return _compute_task_fields(store, record)


def get_orientation_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["orientation_tasks"].get(task_id)
    if task:
        task = _compute_task_fields(store, task)
    return task


def get_orientation_tasks(
    store: dict[str, Any],
    worker_id: str = None,
    status: str = None,
    scheduled_from: str = None,
    scheduled_to: str = None,
    sort_by: str = "scheduled_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["orientation_tasks"].values())
    items = [_compute_task_fields(store, t) for t in items]
    
    # Filters
    if worker_id:
        items = [i for i in items if i.get("worker_id") == worker_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if scheduled_from:
        try:
            from_date = date.fromisoformat(scheduled_from)
            items = [i for i in items if i.get("scheduled_date") and i["scheduled_date"] >= from_date]
        except ValueError:
            pass
    
    if scheduled_to:
        try:
            to_date = date.fromisoformat(scheduled_to)
            items = [i for i in items if i.get("scheduled_date") and i["scheduled_date"] <= to_date]
        except ValueError:
            pass
    
    # Sort
    reverse = order == "desc"
    if sort_by == "task_name":
        items.sort(key=lambda i: i.get("task_name", "").lower(), reverse=reverse)
    elif sort_by == "scheduled_date":
        items.sort(key=lambda i: i.get("scheduled_date") or date.max, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("scheduled_date") or date.max, reverse=reverse)
    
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


def update_orientation_task(store: dict[str, Any], task_id: str, data: OrientationTaskUpdate) -> Optional[dict]:
    record = store["orientation_tasks"].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get("status")
    new_status = update_data.get("status", old_status)
    
    # Auto-set completed_at when status changes to Completed
    if new_status == "Completed" and old_status != "Completed":
        record["completed_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _compute_task_fields(store, record)


def delete_orientation_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["orientation_tasks"]:
        return False
    del store["orientation_tasks"][task_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    workers = list(store["workers"].values())
    documents = list(store["documents"].values())
    equipment = list(store["equipment_requests"].values())
    tasks = list(store["orientation_tasks"].values())
    
    # Compute progress for workers to get accurate status
    workers = [_compute_worker_progress(store, w) for w in workers]
    
    today = date.today()
    
    # Worker stats by status
    workers_not_started = sum(1 for w in workers if w.get("status") == "Not Started")
    workers_in_progress = sum(1 for w in workers if w.get("status") == "In Progress")
    workers_at_risk = sum(1 for w in workers if w.get("status") == "At Risk")
    workers_blocked = sum(1 for w in workers if w.get("status") == "Blocked")
    workers_complete = sum(1 for w in workers if w.get("status") == "Complete")
    
    # Document stats
    documents_pending = sum(1 for d in documents if d.get("status") == "Pending")
    documents_overdue = sum(
        1 for d in documents
        if d.get("due_date") and d["due_date"] < today and d.get("status") not in ("Verified", "Rejected", "Expired")
    )
    documents_expiring_soon = sum(
        1 for d in documents
        if d.get("expiry_date") and d.get("status") == "Verified" and d["expiry_date"] <= today + timedelta(days=30)
    )
    
    # Equipment stats
    equipment_pending = sum(1 for e in equipment if e.get("status") == "Pending")
    
    # Orientation stats
    orientation_scheduled = sum(1 for t in tasks if t.get("status") == "Scheduled")
    
    return {
        "total_workers": len(workers),
        "workers_not_started": workers_not_started,
        "workers_in_progress": workers_in_progress,
        "workers_at_risk": workers_at_risk,
        "workers_blocked": workers_blocked,
        "workers_complete": workers_complete,
        "documents_pending": documents_pending,
        "documents_overdue": documents_overdue,
        "documents_expiring_soon": documents_expiring_soon,
        "equipment_pending": equipment_pending,
        "orientation_scheduled": orientation_scheduled,
    }


def get_dashboard_alerts(store: dict[str, Any], page: int = 1, page_size: int = 10) -> dict:
    alerts = []
    today = date.today()
    now = datetime.utcnow()
    
    documents = list(store["documents"].values())
    equipment = list(store["equipment_requests"].values())
    tasks = list(store["orientation_tasks"].values())
    
    # Document overdue alerts
    for doc in documents:
        due_date = doc.get("due_date")
        status = doc.get("status", "Pending")
        if due_date and due_date < today and status not in ("Verified", "Rejected", "Expired"):
            worker_name = _get_worker_name(store, doc.get("worker_id", ""))
            days_overdue = (today - due_date).days
            severity = "high" if days_overdue > 7 else "medium" if days_overdue > 3 else "low"
            alerts.append({
                "id": str(uuid.uuid4()),
                "alert_type": "document_overdue",
                "severity": severity,
                "worker_id": doc.get("worker_id", ""),
                "worker_name": worker_name,
                "message": f"Document '{doc.get('document_name')}' is {days_overdue} days overdue",
                "related_item_id": doc.get("id", ""),
                "related_item_name": doc.get("document_name", ""),
                "created_at": now,
            })
    
    # Document expiring alerts
    for doc in documents:
        expiry_date = doc.get("expiry_date")
        status = doc.get("status", "Pending")
        if expiry_date and status == "Verified" and expiry_date <= today + timedelta(days=30):
            worker_name = _get_worker_name(store, doc.get("worker_id", ""))
            days_until_expiry = (expiry_date - today).days
            if days_until_expiry < 0:
                severity = "high"
                message = f"Document '{doc.get('document_name')}' has expired"
            elif days_until_expiry <= 7:
                severity = "high"
                message = f"Document '{doc.get('document_name')}' expires in {days_until_expiry} days"
            else:
                severity = "medium"
                message = f"Document '{doc.get('document_name')}' expires in {days_until_expiry} days"
            alerts.append({
                "id": str(uuid.uuid4()),
                "alert_type": "document_expiring",
                "severity": severity,
                "worker_id": doc.get("worker_id", ""),
                "worker_name": worker_name,
                "message": message,
                "related_item_id": doc.get("id", ""),
                "related_item_name": doc.get("document_name", ""),
                "created_at": now,
            })
    
    # Equipment delayed alerts (pending for more than 7 days)
    for equip in equipment:
        requested_date = equip.get("requested_date")
        status = equip.get("status", "Pending")
        if requested_date and status == "Pending" and requested_date < today - timedelta(days=7):
            worker_name = _get_worker_name(store, equip.get("worker_id", ""))
            days_pending = (today - requested_date).days
            severity = "high" if days_pending > 14 else "medium"
            alerts.append({
                "id": str(uuid.uuid4()),
                "alert_type": "equipment_delayed",
                "severity": severity,
                "worker_id": equip.get("worker_id", ""),
                "worker_name": worker_name,
                "message": f"Equipment '{equip.get('item_name')}' has been pending for {days_pending} days",
                "related_item_id": equip.get("id", ""),
                "related_item_name": equip.get("item_name", ""),
                "created_at": now,
            })
    
    # Orientation missed alerts
    for task in tasks:
        scheduled_date = task.get("scheduled_date")
        status = task.get("status", "Scheduled")
        if scheduled_date and status == "Missed":
            worker_name = _get_worker_name(store, task.get("worker_id", ""))
            alerts.append({
                "id": str(uuid.uuid4()),
                "alert_type": "orientation_missed",
                "severity": "high",
                "worker_id": task.get("worker_id", ""),
                "worker_name": worker_name,
                "message": f"Orientation task '{task.get('task_name')}' was missed",
                "related_item_id": task.get("id", ""),
                "related_item_name": task.get("task_name", ""),
                "created_at": now,
            })
    
    # Sort by severity (high first)
    severity_order = {"high": 0, "medium": 1, "low": 2}
    alerts.sort(key=lambda a: severity_order.get(a.get("severity", "low"), 2))
    
    # Paginate
    total = len(alerts)
    start = (page - 1) * page_size
    paginated = alerts[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["workers"]:
        return  # Already seeded
    
    from src.schemas import WorkerCreate, DocumentCreate, EquipmentRequestCreate, OrientationTaskCreate
    
    today = date.today()
    
    # Create workers
    worker1_data = WorkerCreate(
        name="Sarah Johnson",
        email="sarah.johnson@company.com",
        worker_type="FTE",
        start_date=today + timedelta(days=7),
        manager_name="Michael Chen",
        manager_email="michael.chen@company.com",
        department="Engineering",
    )
    worker1 = create_worker(store, worker1_data)
    
    worker2_data = WorkerCreate(
        name="James Wilson",
        email="james.wilson@company.com",
        worker_type="Contractor",
        start_date=today + timedelta(days=14),
        manager_name="Lisa Park",
        manager_email="lisa.park@company.com",
        department="Marketing",
    )
    worker2 = create_worker(store, worker2_data)
    
    worker3_data = WorkerCreate(
        name="Emily Davis",
        email="emily.davis@company.com",
        worker_type="Intern",
        start_date=today - timedelta(days=3),
        manager_name="Robert Taylor",
        manager_email="robert.taylor@company.com",
        department="Human Resources",
    )
    worker3 = create_worker(store, worker3_data)
    
    worker4_data = WorkerCreate(
        name="Alex Martinez",
        email="alex.martinez@company.com",
        worker_type="Temporary",
        start_date=today + timedelta(days=21),
        manager_name="Jennifer Brown",
        manager_email="jennifer.brown@company.com",
        department="Finance",
    )
    worker4 = create_worker(store, worker4_data)
    
    # Create documents for workers
    doc1_data = DocumentCreate(
        worker_id=worker1["id"],
        document_name="Employment Agreement",
        description="Standard employment contract",
        due_date=today + timedelta(days=5),
        notes="Needs to be signed before start date",
    )
    create_document(store, doc1_data)
    
    doc2_data = DocumentCreate(
        worker_id=worker1["id"],
        document_name="Background Check Authorization",
        description="Authorization form for background verification",
        due_date=today - timedelta(days=2),  # Overdue
        notes="Urgent - required for onboarding",
    )
    doc2 = create_document(store, doc2_data)
    
    doc3_data = DocumentCreate(
        worker_id=worker2["id"],
        document_name="Contractor Agreement",
        description="Independent contractor services agreement",
        due_date=today + timedelta(days=10),
        expiry_date=today + timedelta(days=365),
    )
    doc3 = create_document(store, doc3_data)
    # Mark as verified
    update_document(store, doc3["id"], DocumentUpdate(status="Verified"))
    
    doc4_data = DocumentCreate(
        worker_id=worker3["id"],
        document_name="I-9 Form",
        description="Employment eligibility verification",
        due_date=today - timedelta(days=1),  # Overdue
    )
    create_document(store, doc4_data)
    
    doc5_data = DocumentCreate(
        worker_id=worker3["id"],
        document_name="W-4 Form",
        description="Employee withholding certificate",
        due_date=today + timedelta(days=3),
    )
    doc5 = create_document(store, doc5_data)
    update_document(store, doc5["id"], DocumentUpdate(status="Uploaded"))
    
    # Create equipment requests
    equip1_data = EquipmentRequestCreate(
        worker_id=worker1["id"],
        item_name="MacBook Pro 14-inch",
        item_description="Development laptop with 32GB RAM",
        requested_date=today - timedelta(days=5),
        notes="Engineering standard equipment",
    )
    equip1 = create_equipment_request(store, equip1_data)
    update_equipment_request(store, equip1["id"], EquipmentRequestUpdate(status="Ordered"))
    
    equip2_data = EquipmentRequestCreate(
        worker_id=worker1["id"],
        item_name="27-inch Monitor",
        item_description="External display for workstation",
        requested_date=today - timedelta(days=5),
    )
    create_equipment_request(store, equip2_data)
    
    equip3_data = EquipmentRequestCreate(
        worker_id=worker2["id"],
        item_name="Windows Laptop",
        item_description="Standard business laptop",
        requested_date=today - timedelta(days=3),
    )
    equip3 = create_equipment_request(store, equip3_data)
    update_equipment_request(store, equip3["id"], EquipmentRequestUpdate(
        status="Shipped",
        tracking_number="1Z999AA10123456784"
    ))
    
    equip4_data = EquipmentRequestCreate(
        worker_id=worker3["id"],
        item_name="Office Supplies Kit",
        item_description="Basic office supplies package",
        requested_date=today - timedelta(days=10),
    )
    equip4 = create_equipment_request(store, equip4_data)
    update_equipment_request(store, equip4["id"], EquipmentRequestUpdate(status="Delivered"))
    
    # Create orientation tasks
    task1_data = OrientationTaskCreate(
        worker_id=worker1["id"],
        task_name="IT Systems Setup",
        description="Account creation and system access configuration",
        scheduled_date=today + timedelta(days=7),
        scheduled_time="09:00",
        location="IT Department - Room 101",
    )
    create_orientation_task(store, task1_data)
    
    task2_data = OrientationTaskCreate(
        worker_id=worker1["id"],
        task_name="Company Culture Training",
        description="Introduction to company values and culture",
        scheduled_date=today + timedelta(days=7),
        scheduled_time="14:00",
        location="Training Room A",
    )
    create_orientation_task(store, task2_data)
    
    task3_data = OrientationTaskCreate(
        worker_id=worker2["id"],
        task_name="Security Briefing",
        description="Overview of security policies and procedures",
        scheduled_date=today + timedelta(days=14),
        scheduled_time="10:00",
        location="Conference Room B",
    )
    create_orientation_task(store, task3_data)
    
    task4_data = OrientationTaskCreate(
        worker_id=worker3["id"],
        task_name="HR Orientation",
        description="Benefits enrollment and policy review",
        scheduled_date=today - timedelta(days=3),
        scheduled_time="11:00",
        location="HR Office",
    )
    task4 = create_orientation_task(store, task4_data)
    update_orientation_task(store, task4["id"], OrientationTaskUpdate(status="Completed"))
    
    task5_data = OrientationTaskCreate(
        worker_id=worker3["id"],
        task_name="Department Introduction",
        description="Meet the HR team",
        scheduled_date=today - timedelta(days=2),
        scheduled_time="15:00",
        location="HR Department",
    )
    task5 = create_orientation_task(store, task5_data)
    update_orientation_task(store, task5["id"], OrientationTaskUpdate(status="Missed"))