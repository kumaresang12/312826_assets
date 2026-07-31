import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple, List
from src.schemas import (
    StopCreate, StopUpdate,
    RouteTemplateCreate, RouteTemplateUpdate,
    VehicleCreate, VehicleUpdate,
    DriverCreate, DriverUpdate,
    RouteInstanceCreate, RouteInstanceUpdate
)


# Stop functions
def create_stop(store: dict[str, Any], data: StopCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    store["stops"][record_id] = record
    return record


def get_stop(store: dict[str, Any], stop_id: str) -> Optional[dict]:
    return store["stops"].get(stop_id)


def list_stops(store: dict[str, Any], search: str = None, stop_type: str = None,
               is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["stops"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("address", "").lower()]
    
    if stop_type:
        items = [i for i in items if i.get("type") == stop_type]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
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


def update_stop(store: dict[str, Any], stop_id: str, data: StopUpdate) -> Optional[dict]:
    record = store["stops"].get(stop_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_stop(store: dict[str, Any], stop_id: str) -> Tuple[bool, Optional[str]]:
    if stop_id not in store["stops"]:
        return False, "not_found"
    
    # Check if stop is referenced by any route template
    for rts in store["route_template_stops"].values():
        if rts.get("stop_id") == stop_id:
            return False, "Stop is referenced by a route template"
    
    # Check if stop is referenced by any route instance
    for ris in store["route_instance_stops"].values():
        if ris.get("stop_id") == stop_id:
            return False, "Stop is referenced by a route instance"
    
    del store["stops"][stop_id]
    return True, None


# RouteTemplate functions
def _get_template_stops(store: dict[str, Any], template_id: str) -> List[dict]:
    stop_links = [rts for rts in store["route_template_stops"].values() if rts.get("template_id") == template_id]
    stop_links.sort(key=lambda x: x.get("sequence_order", 0))
    stops = []
    for link in stop_links:
        stop = store["stops"].get(link.get("stop_id"))
        if stop:
            stops.append(stop)
    return stops


def _enrich_template(store: dict[str, Any], template: dict) -> dict:
    stops = _get_template_stops(store, template["id"])
    return {
        **template,
        "stops": stops,
        "stop_count": len(stops)
    }


def create_route_template(store: dict[str, Any], data: RouteTemplateCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Validate stop_ids exist
    for stop_id in data.stop_ids:
        if stop_id not in store["stops"]:
            return None, f"Stop {stop_id} not found"
    
    # Validate operating_days
    if not data.operating_days:
        return None, "operating_days must have at least one day"
    
    # Check name uniqueness
    for t in store["route_templates"].values():
        if t.get("name") == data.name:
            return None, "Template name must be unique"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    template_data = data.model_dump(exclude={"stop_ids"})
    record = {
        "id": record_id,
        **template_data,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    store["route_templates"][record_id] = record
    
    # Create RouteTemplateStop records
    for seq, stop_id in enumerate(data.stop_ids, start=1):
        rts_id = str(uuid.uuid4())
        store["route_template_stops"][rts_id] = {
            "id": rts_id,
            "template_id": record_id,
            "stop_id": stop_id,
            "sequence_order": seq,
            "created_at": now
        }
    
    return _enrich_template(store, record), None


def get_route_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    template = store["route_templates"].get(template_id)
    if not template:
        return None
    return _enrich_template(store, template)


def list_route_templates(store: dict[str, Any], search: str = None, template_type: str = None,
                         operating_day: str = None, is_active: bool = None,
                         sort_by: str = "name", order: str = "asc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_template(store, t) for t in store["route_templates"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if template_type:
        items = [i for i in items if i.get("type") == template_type]
    
    if operating_day:
        items = [i for i in items if operating_day in i.get("operating_days", [])]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = (order == "desc")
    if sort_by == "estimated_duration":
        sort_by = "estimated_duration_minutes"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_route_template(store: dict[str, Any], template_id: str, data: RouteTemplateUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["route_templates"].get(template_id)
    if not record:
        return None, "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle stop_ids update
    if "stop_ids" in update_data:
        stop_ids = update_data.pop("stop_ids")
        
        # Validate stop_ids exist
        for stop_id in stop_ids:
            if stop_id not in store["stops"]:
                return None, f"Stop {stop_id} not found"
        
        # Remove existing RouteTemplateStop records
        to_delete = [k for k, v in store["route_template_stops"].items() if v.get("template_id") == template_id]
        for k in to_delete:
            del store["route_template_stops"][k]
        
        # Create new RouteTemplateStop records
        now = datetime.utcnow()
        for seq, stop_id in enumerate(stop_ids, start=1):
            rts_id = str(uuid.uuid4())
            store["route_template_stops"][rts_id] = {
                "id": rts_id,
                "template_id": template_id,
                "stop_id": stop_id,
                "sequence_order": seq,
                "created_at": now
            }
    
    # Check name uniqueness if changing
    if "name" in update_data:
        for t in store["route_templates"].values():
            if t.get("name") == update_data["name"] and t.get("id") != template_id:
                return None, "Template name must be unique"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_template(store, record), None


def delete_route_template(store: dict[str, Any], template_id: str) -> Tuple[bool, Optional[str]]:
    if template_id not in store["route_templates"]:
        return False, "not_found"
    
    # Check if any route instance references this template
    for ri in store["route_instances"].values():
        if ri.get("template_id") == template_id:
            return False, "Template is referenced by a route instance"
    
    # Delete RouteTemplateStop records
    to_delete = [k for k, v in store["route_template_stops"].items() if v.get("template_id") == template_id]
    for k in to_delete:
        del store["route_template_stops"][k]
    
    del store["route_templates"][template_id]
    return True, None


def clone_route_template(store: dict[str, Any], template_id: str, new_name: str) -> Tuple[Optional[dict], Optional[str]]:
    template = store["route_templates"].get(template_id)
    if not template:
        return None, "not_found"
    
    # Check name uniqueness
    for t in store["route_templates"].values():
        if t.get("name") == new_name:
            return None, "Template name must be unique"
    
    # Get existing stops
    stops = _get_template_stops(store, template_id)
    stop_ids = [s["id"] for s in stops]
    
    new_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    new_template = {
        "id": new_id,
        "name": new_name,
        "type": template["type"],
        "estimated_duration_minutes": template["estimated_duration_minutes"],
        "required_vehicle_type": template["required_vehicle_type"],
        "required_capacity_weight": template.get("required_capacity_weight"),
        "required_capacity_volume": template.get("required_capacity_volume"),
        "required_license_class": template["required_license_class"],
        "required_certifications": template.get("required_certifications", []),
        "operating_days": template.get("operating_days", []),
        "default_start_time": template.get("default_start_time"),
        "is_active": True,
        "notes": template.get("notes"),
        "created_at": now,
        "updated_at": now
    }
    store["route_templates"][new_id] = new_template
    
    # Create RouteTemplateStop records
    for seq, stop_id in enumerate(stop_ids, start=1):
        rts_id = str(uuid.uuid4())
        store["route_template_stops"][rts_id] = {
            "id": rts_id,
            "template_id": new_id,
            "stop_id": stop_id,
            "sequence_order": seq,
            "created_at": now
        }
    
    return _enrich_template(store, new_template), None


# Vehicle functions
def create_vehicle(store: dict[str, Any], data: VehicleCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Check registration_number uniqueness
    for v in store["vehicles"].values():
        if v.get("registration_number") == data.registration_number:
            return None, "Registration number must be unique"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "available",
        "created_at": now,
        "updated_at": now
    }
    store["vehicles"][record_id] = record
    return record, None


def get_vehicle(store: dict[str, Any], vehicle_id: str) -> Optional[dict]:
    return store["vehicles"].get(vehicle_id)


def list_vehicles(store: dict[str, Any], search: str = None, vehicle_type: str = None,
                  status: str = None, min_capacity_weight: float = None,
                  min_capacity_volume: float = None, available_date: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["vehicles"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("registration_number", "").lower()]
    
    if vehicle_type:
        items = [i for i in items if i.get("type") == vehicle_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if min_capacity_weight is not None:
        items = [i for i in items if i.get("capacity_weight_kg", 0) >= min_capacity_weight]
    
    if min_capacity_volume is not None:
        items = [i for i in items if i.get("capacity_volume_m3", 0) >= min_capacity_volume]
    
    if available_date:
        # Get vehicles not assigned to routes on that date
        assigned_vehicle_ids = set()
        for ri in store["route_instances"].values():
            if ri.get("execution_date") == available_date and ri.get("vehicle_id"):
                assigned_vehicle_ids.add(ri["vehicle_id"])
        items = [i for i in items if i["id"] not in assigned_vehicle_ids]
    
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


def update_vehicle(store: dict[str, Any], vehicle_id: str, data: VehicleUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["vehicles"].get(vehicle_id)
    if not record:
        return None, "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check registration_number uniqueness if changing
    if "registration_number" in update_data:
        for v in store["vehicles"].values():
            if v.get("registration_number") == update_data["registration_number"] and v.get("id") != vehicle_id:
                return None, "Registration number must be unique"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record, None


def delete_vehicle(store: dict[str, Any], vehicle_id: str) -> Tuple[bool, Optional[str]]:
    if vehicle_id not in store["vehicles"]:
        return False, "not_found"
    
    # Check if assigned to any non-completed route instance
    for ri in store["route_instances"].values():
        if ri.get("vehicle_id") == vehicle_id and ri.get("status") not in ["completed", "cancelled"]:
            return False, "Vehicle is assigned to an active route instance"
    
    del store["vehicles"][vehicle_id]
    return True, None


# Driver functions
def _enrich_driver(driver: dict) -> dict:
    return {
        **driver,
        "full_name": f"{driver.get('first_name', '')} {driver.get('last_name', '')}".strip(),
        "hours_remaining_today": driver.get("max_daily_hours", 10) - driver.get("hours_worked_today", 0),
        "hours_remaining_this_week": driver.get("max_weekly_hours", 56) - driver.get("hours_worked_this_week", 0)
    }


def create_driver(store: dict[str, Any], data: DriverCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Check license_number uniqueness
    for d in store["drivers"].values():
        if d.get("license_number") == data.license_number:
            return None, "License number must be unique"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "available",
        "hours_worked_today": 0.0,
        "hours_worked_this_week": 0.0,
        "created_at": now,
        "updated_at": now
    }
    store["drivers"][record_id] = record
    return _enrich_driver(record), None


def get_driver(store: dict[str, Any], driver_id: str) -> Optional[dict]:
    driver = store["drivers"].get(driver_id)
    if not driver:
        return None
    return _enrich_driver(driver)


def list_drivers(store: dict[str, Any], search: str = None, license_class: str = None,
                 status: str = None, certification: str = None, available_date: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_driver(d) for d in store["drivers"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("full_name", "").lower() or search_lower in i.get("license_number", "").lower()]
    
    if license_class:
        items = [i for i in items if i.get("license_class") == license_class]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if certification:
        items = [i for i in items if certification in i.get("certifications", [])]
    
    if available_date:
        assigned_driver_ids = set()
        for ri in store["route_instances"].values():
            if ri.get("execution_date") == available_date and ri.get("driver_id"):
                assigned_driver_ids.add(ri["driver_id"])
        items = [i for i in items if i["id"] not in assigned_driver_ids]
    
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


def update_driver(store: dict[str, Any], driver_id: str, data: DriverUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["drivers"].get(driver_id)
    if not record:
        return None, "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check license_number uniqueness if changing
    if "license_number" in update_data:
        for d in store["drivers"].values():
            if d.get("license_number") == update_data["license_number"] and d.get("id") != driver_id:
                return None, "License number must be unique"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_driver(record), None


def delete_driver(store: dict[str, Any], driver_id: str) -> Tuple[bool, Optional[str]]:
    if driver_id not in store["drivers"]:
        return False, "not_found"
    
    # Check if assigned to any non-completed route instance
    for ri in store["route_instances"].values():
        if ri.get("driver_id") == driver_id and ri.get("status") not in ["completed", "cancelled"]:
            return False, "Driver is assigned to an active route instance"
    
    del store["drivers"][driver_id]
    return True, None


# RouteInstance functions
def _generate_route_number(store: dict[str, Any], execution_date: str) -> str:
    date_str = execution_date.replace("-", "")
    existing = [ri for ri in store["route_instances"].values() if ri.get("execution_date") == execution_date]
    seq = len(existing) + 1
    return f"RT-{date_str}-{seq:03d}"


def _get_instance_stops(store: dict[str, Any], instance_id: str) -> List[dict]:
    stop_links = [ris for ris in store["route_instance_stops"].values() if ris.get("route_instance_id") == instance_id]
    stop_links.sort(key=lambda x: x.get("sequence_order", 0))
    stops = []
    for link in stop_links:
        stop = store["stops"].get(link.get("stop_id"))
        if stop:
            stops.append(stop)
    return stops


def _enrich_instance(store: dict[str, Any], instance: dict) -> dict:
    template = store["route_templates"].get(instance.get("template_id"))
    vehicle = store["vehicles"].get(instance.get("vehicle_id")) if instance.get("vehicle_id") else None
    driver_raw = store["drivers"].get(instance.get("driver_id")) if instance.get("driver_id") else None
    driver = _enrich_driver(driver_raw) if driver_raw else None
    stops = _get_instance_stops(store, instance["id"])
    
    return {
        **instance,
        "template_name": template.get("name") if template else "",
        "template_type": template.get("type") if template else "delivery",
        "vehicle": vehicle,
        "driver": driver,
        "stops": stops,
        "stop_count": len(stops)
    }


def create_route_instance(store: dict[str, Any], data: RouteInstanceCreate) -> Tuple[Optional[dict], Optional[str]]:
    template = store["route_templates"].get(data.template_id)
    if not template:
        return None, "template_not_found"
    
    if not template.get("is_active"):
        return None, "Template is not active"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    route_number = _generate_route_number(store, data.execution_date)
    
    duration = data.estimated_duration_minutes if data.estimated_duration_minutes else template.get("estimated_duration_minutes", 60)
    
    record = {
        "id": record_id,
        "route_number": route_number,
        "template_id": data.template_id,
        "execution_date": data.execution_date,
        "start_time": data.start_time,
        "estimated_duration_minutes": duration,
        "status": "draft",
        "vehicle_id": None,
        "driver_id": None,
        "dispatch_notes": None,
        "dispatched_at": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now
    }
    store["route_instances"][record_id] = record
    
    # Copy stops from template
    template_stops = _get_template_stops(store, data.template_id)
    for seq, stop in enumerate(template_stops, start=1):
        ris_id = str(uuid.uuid4())
        store["route_instance_stops"][ris_id] = {
            "id": ris_id,
            "route_instance_id": record_id,
            "stop_id": stop["id"],
            "sequence_order": seq,
            "created_at": now
        }
    
    return _enrich_instance(store, record), None


def get_route_instance(store: dict[str, Any], instance_id: str) -> Optional[dict]:
    instance = store["route_instances"].get(instance_id)
    if not instance:
        return None
    return _enrich_instance(store, instance)


def list_route_instances(store: dict[str, Any], search: str = None, status: str = None,
                         execution_date_from: str = None, execution_date_to: str = None,
                         template_id: str = None, vehicle_id: str = None, driver_id: str = None,
                         sort_by: str = "execution_date", order: str = "asc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_instance(store, ri) for ri in store["route_instances"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("route_number", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if execution_date_from:
        items = [i for i in items if i.get("execution_date", "") >= execution_date_from]
    
    if execution_date_to:
        items = [i for i in items if i.get("execution_date", "") <= execution_date_to]
    
    if template_id:
        items = [i for i in items if i.get("template_id") == template_id]
    
    if vehicle_id:
        items = [i for i in items if i.get("vehicle_id") == vehicle_id]
    
    if driver_id:
        items = [i for i in items if i.get("driver_id") == driver_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_route_instance(store: dict[str, Any], instance_id: str, data: RouteInstanceUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["route_instances"].get(instance_id)
    if not record:
        return None, "not_found"
    
    if record.get("status") not in ["draft", "assigned"]:
        return None, "Cannot update route instance with status: " + record.get("status", "")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_instance(store, record), None


def delete_route_instance(store: dict[str, Any], instance_id: str) -> Tuple[bool, Optional[str]]:
    record = store["route_instances"].get(instance_id)
    if not record:
        return False, "not_found"
    
    if record.get("status") != "draft":
        return False, "Can only delete route instances with draft status"
    
    # Delete RouteInstanceStop records
    to_delete = [k for k, v in store["route_instance_stops"].items() if v.get("route_instance_id") == instance_id]
    for k in to_delete:
        del store["route_instance_stops"][k]
    
    del store["route_instances"][instance_id]
    return True, None


LICENSE_HIERARCHY = {"B": 1, "C": 2, "CE": 3, "D": 4, "DE": 5}


def _check_license_sufficient(driver_class: str, required_class: str) -> bool:
    driver_level = LICENSE_HIERARCHY.get(driver_class, 0)
    required_level = LICENSE_HIERARCHY.get(required_class, 0)
    return driver_level >= required_level


def _check_time_conflict(store: dict[str, Any], resource_id: str, resource_type: str,
                         execution_date: str, start_time: str, duration_minutes: int,
                         exclude_instance_id: str = None) -> bool:
    """Check if resource has a conflicting assignment on the same date."""
    for ri in store["route_instances"].values():
        if ri["id"] == exclude_instance_id:
            continue
        if ri.get("execution_date") != execution_date:
            continue
        if resource_type == "vehicle" and ri.get("vehicle_id") != resource_id:
            continue
        if resource_type == "driver" and ri.get("driver_id") != resource_id:
            continue
        if ri.get("status") in ["completed", "cancelled"]:
            continue
        
        # Simple overlap check based on start times
        existing_start = ri.get("start_time", "00:00")
        existing_duration = ri.get("estimated_duration_minutes", 60)
        
        try:
            new_start_minutes = int(start_time.split(":")[0]) * 60 + int(start_time.split(":")[1])
            new_end_minutes = new_start_minutes + duration_minutes
            
            existing_start_minutes = int(existing_start.split(":")[0]) * 60 + int(existing_start.split(":")[1])
            existing_end_minutes = existing_start_minutes + existing_duration
            
            # Check overlap
            if new_start_minutes < existing_end_minutes and new_end_minutes > existing_start_minutes:
                return True
        except (ValueError, IndexError):
            continue
    
    return False


def assign_vehicle_to_route(store: dict[str, Any], instance_id: str, vehicle_id: str) -> Tuple[Optional[dict], Optional[str], int]:
    instance = store["route_instances"].get(instance_id)
    if not instance:
        return None, "Route instance not found", 404
    
    if instance.get("status") not in ["draft", "assigned"]:
        return None, "Cannot assign vehicle to route with status: " + instance.get("status", ""), 422
    
    vehicle = store["vehicles"].get(vehicle_id)
    if not vehicle:
        return None, "Vehicle not found", 404
    
    template = store["route_templates"].get(instance.get("template_id"))
    if template:
        # Check vehicle type
        if vehicle.get("type") != template.get("required_vehicle_type"):
            return None, f"Vehicle type {vehicle.get('type')} does not match required type {template.get('required_vehicle_type')}", 422
        
        # Check capacity
        req_weight = template.get("required_capacity_weight")
        if req_weight and vehicle.get("capacity_weight_kg", 0) < req_weight:
            return None, "Vehicle capacity weight insufficient", 422
        
        req_volume = template.get("required_capacity_volume")
        if req_volume and vehicle.get("capacity_volume_m3", 0) < req_volume:
            return None, "Vehicle capacity volume insufficient", 422
    
    # Check for conflicts
    if _check_time_conflict(store, vehicle_id, "vehicle", instance.get("execution_date"),
                            instance.get("start_time"), instance.get("estimated_duration_minutes", 60), instance_id):
        return None, "Vehicle has a conflicting assignment", 409
    
    instance["vehicle_id"] = vehicle_id
    instance["updated_at"] = datetime.utcnow()
    
    # Update status if both vehicle and driver are assigned
    if instance.get("driver_id"):
        instance["status"] = "assigned"
    
    # Update vehicle status
    vehicle["status"] = "assigned"
    vehicle["updated_at"] = datetime.utcnow()
    
    return _enrich_instance(store, instance), None, 200


def assign_driver_to_route(store: dict[str, Any], instance_id: str, driver_id: str) -> Tuple[Optional[dict], Optional[str], int]:
    instance = store["route_instances"].get(instance_id)
    if not instance:
        return None, "Route instance not found", 404
    
    if instance.get("status") not in ["draft", "assigned"]:
        return None, "Cannot assign driver to route with status: " + instance.get("status", ""), 422
    
    driver = store["drivers"].get(driver_id)
    if not driver:
        return None, "Driver not found", 404
    
    template = store["route_templates"].get(instance.get("template_id"))
    if template:
        # Check license class
        if not _check_license_sufficient(driver.get("license_class", "B"), template.get("required_license_class", "B")):
            return None, f"Driver license class {driver.get('license_class')} does not meet required {template.get('required_license_class')}", 422
        
        # Check certifications
        required_certs = template.get("required_certifications", [])
        driver_certs = driver.get("certifications", [])
        missing_certs = [c for c in required_certs if c not in driver_certs]
        if missing_certs:
            return None, f"Driver missing required certifications: {', '.join(missing_certs)}", 422
    
    # Check hours
    duration_hours = instance.get("estimated_duration_minutes", 60) / 60
    hours_remaining = driver.get("max_daily_hours", 10) - driver.get("hours_worked_today", 0)
    if hours_remaining < duration_hours:
        return None, f"Driver has insufficient hours remaining today ({hours_remaining:.1f}h available, {duration_hours:.1f}h required)", 422
    
    # Check for conflicts
    if _check_time_conflict(store, driver_id, "driver", instance.get("execution_date"),
                            instance.get("start_time"), instance.get("estimated_duration_minutes", 60), instance_id):
        return None, "Driver has a conflicting assignment", 409
    
    instance["driver_id"] = driver_id
    instance["updated_at"] = datetime.utcnow()
    
    # Update status if both vehicle and driver are assigned
    if instance.get("vehicle_id"):
        instance["status"] = "assigned"
    
    # Update driver status
    driver["status"] = "assigned"
    driver["updated_at"] = datetime.utcnow()
    
    return _enrich_instance(store, instance), None, 200


def dispatch_route_instance(store: dict[str, Any], instance_id: str, dispatch_notes: str = None) -> Tuple[Optional[dict], Optional[str]]:
    instance = store["route_instances"].get(instance_id)
    if not instance:
        return None, "not_found"
    
    if instance.get("status") != "assigned":
        return None, "Can only dispatch routes with assigned status"
    
    if not instance.get("vehicle_id"):
        return None, "Vehicle must be assigned before dispatching"
    
    if not instance.get("driver_id"):
        return None, "Driver must be assigned before dispatching"
    
    now = datetime.utcnow()
    instance["status"] = "dispatched"
    instance["dispatched_at"] = now
    instance["dispatch_notes"] = dispatch_notes
    instance["updated_at"] = now
    
    return _enrich_instance(store, instance), None


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], date_from: str = None, date_to: str = None) -> dict:
    today = date.today()
    today_str = today.isoformat()
    
    if not date_from:
        date_from = today_str
    if not date_to:
        date_to = (today + timedelta(days=7)).isoformat()
    
    instances = list(store["route_instances"].values())
    
    # Filter by date range
    filtered_instances = [i for i in instances if date_from <= i.get("execution_date", "") <= date_to]
    
    # Routes by status
    status_counts = {
        "draft": 0,
        "assigned": 0,
        "dispatched": 0,
        "in_progress": 0,
        "completed": 0,
        "cancelled": 0
    }
    for inst in filtered_instances:
        status = inst.get("status", "draft")
        if status in status_counts:
            status_counts[status] += 1
    
    # Today's routes
    todays_routes = sum(1 for i in instances if i.get("execution_date") == today_str)
    
    # Vehicle stats
    vehicles = list(store["vehicles"].values())
    vehicles_available = sum(1 for v in vehicles if v.get("status") == "available")
    vehicles_assigned = sum(1 for v in vehicles if v.get("status") == "assigned")
    vehicles_in_maintenance = sum(1 for v in vehicles if v.get("status") == "maintenance")
    
    # Driver stats
    drivers = list(store["drivers"].values())
    drivers_available = sum(1 for d in drivers if d.get("status") == "available")
    drivers_assigned = sum(1 for d in drivers if d.get("status") == "assigned")
    drivers_on_leave = sum(1 for d in drivers if d.get("status") == "on_leave")
    
    # Upcoming routes (next 7 days, not completed/cancelled, limit 10)
    upcoming_end = (today + timedelta(days=7)).isoformat()
    upcoming = [i for i in instances 
                if today_str <= i.get("execution_date", "") <= upcoming_end 
                and i.get("status") in ["draft", "assigned", "dispatched"]]
    upcoming.sort(key=lambda x: (x.get("execution_date", ""), x.get("start_time", "")))
    upcoming_enriched = [_enrich_instance(store, i) for i in upcoming[:10]]
    
    return {
        "routes_by_status": status_counts,
        "total_routes": len(filtered_instances),
        "todays_routes": todays_routes,
        "vehicles_available": vehicles_available,
        "vehicles_assigned": vehicles_assigned,
        "vehicles_in_maintenance": vehicles_in_maintenance,
        "drivers_available": drivers_available,
        "drivers_assigned": drivers_assigned,
        "drivers_on_leave": drivers_on_leave,
        "upcoming_routes": upcoming_enriched
    }


# Seed data function
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["stops"]:
        return
    
    today = date.today()
    
    # Create stops
    stops_data = [
        StopCreate(name="Central Warehouse", address="123 Industrial Blvd, Chicago, IL 60601", type="warehouse", contact_name="John Smith", contact_phone="+1-555-0101"),
        StopCreate(name="Metro Distribution Hub", address="456 Commerce St, Chicago, IL 60602", type="hub", contact_name="Sarah Johnson", contact_phone="+1-555-0102"),
        StopCreate(name="Acme Corporation", address="789 Business Ave, Chicago, IL 60603", type="customer", contact_name="Mike Wilson", contact_phone="+1-555-0103"),
        StopCreate(name="Global Tech Inc", address="321 Tech Park Dr, Chicago, IL 60604", type="customer", contact_name="Emily Davis", contact_phone="+1-555-0104"),
        StopCreate(name="North Side Depot", address="555 North Clark St, Chicago, IL 60605", type="depot", contact_name="Robert Brown", contact_phone="+1-555-0105"),
    ]
    
    created_stops = []
    for stop_data in stops_data:
        stop = create_stop(store, stop_data)
        created_stops.append(stop)
    
    # Create vehicles
    vehicles_data = [
        VehicleCreate(registration_number="TRK-001", type="truck", capacity_weight_kg=5000.0, capacity_volume_m3=30.0, make="Volvo", model="FH16", year=2022),
        VehicleCreate(registration_number="VAN-001", type="van", capacity_weight_kg=1500.0, capacity_volume_m3=12.0, make="Mercedes", model="Sprinter", year=2023),
        VehicleCreate(registration_number="REF-001", type="refrigerated", capacity_weight_kg=3000.0, capacity_volume_m3=20.0, make="Scania", model="R450", year=2021),
        VehicleCreate(registration_number="SEM-001", type="semi_trailer", capacity_weight_kg=20000.0, capacity_volume_m3=80.0, make="MAN", model="TGX", year=2020),
    ]
    
    for vehicle_data in vehicles_data:
        create_vehicle(store, vehicle_data)
    
    # Create drivers
    drivers_data = [
        DriverCreate(first_name="James", last_name="Anderson", license_number="DL-123456", license_class="CE", license_expiry_date=(today + timedelta(days=365)).isoformat(), certifications=["hazmat", "refrigerated"], phone="+1-555-1001", email="james.anderson@transport.com"),
        DriverCreate(first_name="Maria", last_name="Garcia", license_number="DL-234567", license_class="C", license_expiry_date=(today + timedelta(days=730)).isoformat(), certifications=["refrigerated"], phone="+1-555-1002", email="maria.garcia@transport.com"),
        DriverCreate(first_name="David", last_name="Lee", license_number="DL-345678", license_class="B", license_expiry_date=(today + timedelta(days=500)).isoformat(), certifications=[], phone="+1-555-1003", email="david.lee@transport.com"),
        DriverCreate(first_name="Jennifer", last_name="Martinez", license_number="DL-456789", license_class="CE", license_expiry_date=(today + timedelta(days=600)).isoformat(), certifications=["hazmat", "oversized"], phone="+1-555-1004", email="jennifer.martinez@transport.com"),
    ]
    
    for driver_data in drivers_data:
        create_driver(store, driver_data)
    
    # Create route templates
    template1_data = RouteTemplateCreate(
        name="Downtown Delivery Route A",
        type="delivery",
        estimated_duration_minutes=180,
        required_vehicle_type="truck",
        required_capacity_weight=3000.0,
        required_license_class="C",
        required_certifications=[],
        operating_days=["monday", "tuesday", "wednesday", "thursday", "friday"],
        default_start_time="08:00",
        stop_ids=[created_stops[0]["id"], created_stops[2]["id"], created_stops[3]["id"]],
        notes="Regular downtown delivery route"
    )
    
    template2_data = RouteTemplateCreate(
        name="Hub-to-Hub Express",
        type="shuttle",
        estimated_duration_minutes=120,
        required_vehicle_type="van",
        required_capacity_weight=1000.0,
        required_license_class="B",
        required_certifications=[],
        operating_days=["monday", "wednesday", "friday"],
        default_start_time="06:00",
        stop_ids=[created_stops[0]["id"], created_stops[1]["id"]],
        notes="Fast shuttle between main hubs"
    )
    
    template3_data = RouteTemplateCreate(
        name="North Side Collection",
        type="pickup",
        estimated_duration_minutes=240,
        required_vehicle_type="truck",
        required_capacity_weight=4000.0,
        required_license_class="C",
        required_certifications=[],
        operating_days=["tuesday", "thursday"],
        default_start_time="07:00",
        stop_ids=[created_stops[4]["id"], created_stops[2]["id"], created_stops[3]["id"], created_stops[1]["id"]],
        notes="Collection route for north side customers"
    )
    
    templates = []
    for template_data in [template1_data, template2_data, template3_data]:
        result, _ = create_route_template(store, template_data)
        if result:
            templates.append(result)
    
    # Create route instances
    if templates:
        instance1_data = RouteInstanceCreate(
            template_id=templates[0]["id"],
            execution_date=today.isoformat(),
            start_time="08:00",
            notes="Regular delivery run"
        )
        
        instance2_data = RouteInstanceCreate(
            template_id=templates[1]["id"],
            execution_date=(today + timedelta(days=1)).isoformat(),
            start_time="06:00",
            notes="Morning shuttle"
        )
        
        instance3_data = RouteInstanceCreate(
            template_id=templates[2]["id"],
            execution_date=(today + timedelta(days=2)).isoformat(),
            start_time="07:00",
            notes="Scheduled collection"
        )
        
        for instance_data in [instance1_data, instance2_data, instance3_data]:
            create_route_instance(store, instance_data)