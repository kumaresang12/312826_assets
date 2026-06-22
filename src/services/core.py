import uuid
import math
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple

from src.schemas import (
    RouteCreate, RouteUpdate,
    StoreCreate, StoreUpdate,
    VisitCreate, VisitUpdate, CheckInRequest, CheckOutRequest,
    ActivityCreate, ActivityUpdate,
)


# Route functions
def create_route(store: dict[str, Any], data: RouteCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["routes"][record_id] = record
    return _enrich_route(store, record)


def get_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    record = store["routes"].get(route_id)
    if not record:
        return None
    return _enrich_route(store, record)


def list_routes(
    store: dict[str, Any],
    status: Optional[str] = None,
    scheduled_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["routes"].values())
    
    if status:
        items = [r for r in items if r.get("status") == status]
    
    if scheduled_date:
        items = [r for r in items if r.get("scheduled_date") == scheduled_date]
    
    items.sort(key=lambda r: r.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_route(store, r) for r in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_route(store: dict[str, Any], route_id: str, data: RouteUpdate) -> Optional[dict]:
    record = store["routes"].get(route_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_route(store, record)


def delete_route(store: dict[str, Any], route_id: str) -> bool:
    if route_id not in store["routes"]:
        return False
    
    # Cascade delete visits and their activities
    visit_ids = [v["id"] for v in store["visits"].values() if v.get("route_id") == route_id]
    for visit_id in visit_ids:
        # Delete activities for this visit
        activity_ids = [a["id"] for a in store["activities"].values() if a.get("visit_id") == visit_id]
        for activity_id in activity_ids:
            del store["activities"][activity_id]
        del store["visits"][visit_id]
    
    del store["routes"][route_id]
    return True


def optimize_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    record = store["routes"].get(route_id)
    if not record:
        return None
    
    visits = [v for v in store["visits"].values() if v.get("route_id") == route_id]
    if len(visits) <= 1:
        return _enrich_route(store, record)
    
    # Get store coordinates for each visit
    visit_coords = []
    for v in visits:
        s = store["stores"].get(v.get("store_id"))
        if s:
            visit_coords.append({
                "visit": v,
                "lat": s.get("latitude", 0),
                "lng": s.get("longitude", 0),
            })
    
    if not visit_coords:
        return _enrich_route(store, record)
    
    # Nearest neighbor algorithm
    optimized = []
    remaining = visit_coords.copy()
    current = remaining.pop(0)
    optimized.append(current)
    
    while remaining:
        nearest = min(remaining, key=lambda x: _haversine_distance(
            current["lat"], current["lng"], x["lat"], x["lng"]
        ))
        remaining.remove(nearest)
        optimized.append(nearest)
        current = nearest
    
    # Update sequence numbers and calculate total distance
    total_distance = 0.0
    for i, opt in enumerate(optimized):
        opt["visit"]["sequence_number"] = i + 1
        opt["visit"]["updated_at"] = datetime.utcnow()
        if i > 0:
            prev = optimized[i - 1]
            total_distance += _haversine_distance(
                prev["lat"], prev["lng"], opt["lat"], opt["lng"]
            )
    
    record["total_distance_km"] = round(total_distance, 2)
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_route(store, record)


def _enrich_route(store: dict[str, Any], route: dict) -> dict:
    visits = [v for v in store["visits"].values() if v.get("route_id") == route["id"]]
    stores_count = len(visits)
    completed_visits = sum(1 for v in visits if v.get("status") == "completed")
    
    return {
        **route,
        "stores_count": stores_count,
        "completed_visits": completed_visits,
    }


def _haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0  # Earth radius in km
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    
    return R * c


# Store functions
def create_store(store: dict[str, Any], data: StoreCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["stores"][record_id] = record
    return record


def get_store(store: dict[str, Any], store_id: str) -> Optional[dict]:
    return store["stores"].get(store_id)


def list_stores(
    store: dict[str, Any],
    search: Optional[str] = None,
    priority: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["stores"].values())
    
    if search:
        search_lower = search.lower()
        items = [s for s in items if search_lower in str(s.get("name", "")).lower()]
    
    if priority:
        items = [s for s in items if s.get("priority") == priority]
    
    items.sort(key=lambda s: s.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_store(store: dict[str, Any], store_id: str, data: StoreUpdate) -> Optional[dict]:
    record = store["stores"].get(store_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_store(store: dict[str, Any], store_id: str) -> Tuple[bool, Optional[str]]:
    if store_id not in store["stores"]:
        return False, "not_found"
    
    # Check for existing visits
    has_visits = any(v.get("store_id") == store_id for v in store["visits"].values())
    if has_visits:
        return False, "has_visits"
    
    del store["stores"][store_id]
    return True, None


# Visit functions
def create_visit(store: dict[str, Any], data: VisitCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Validate route exists
    if data.route_id not in store["routes"]:
        return None, "route_not_found"
    
    # Validate store exists
    if data.store_id not in store["stores"]:
        return None, "store_not_found"
    
    # Check sequence uniqueness
    existing_visits = [v for v in store["visits"].values() if v.get("route_id") == data.route_id]
    if any(v.get("sequence_number") == data.sequence_number for v in existing_visits):
        return None, "sequence_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "check_in_time": None,
        "check_out_time": None,
        "check_in_latitude": None,
        "check_in_longitude": None,
        "created_at": now,
        "updated_at": now,
    }
    store["visits"][record_id] = record
    return _enrich_visit(store, record), None


def get_visit(store: dict[str, Any], visit_id: str) -> Optional[dict]:
    record = store["visits"].get(visit_id)
    if not record:
        return None
    return _enrich_visit(store, record)


def list_visits(
    store: dict[str, Any],
    route_id: Optional[str] = None,
    store_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["visits"].values())
    
    if route_id:
        items = [v for v in items if v.get("route_id") == route_id]
    
    if store_id:
        items = [v for v in items if v.get("store_id") == store_id]
    
    if status:
        items = [v for v in items if v.get("status") == status]
    
    if date_from:
        items = [v for v in items if v.get("scheduled_time") and v["scheduled_time"].date() >= date_from]
    
    if date_to:
        items = [v for v in items if v.get("scheduled_time") and v["scheduled_time"].date() <= date_to]
    
    items.sort(key=lambda v: v.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_visit(store, v) for v in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_visit(store: dict[str, Any], visit_id: str, data: VisitUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["visits"].get(visit_id)
    if not record:
        return None, "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check sequence uniqueness if updating sequence_number
    if "sequence_number" in update_data:
        route_id = record.get("route_id")
        existing = [v for v in store["visits"].values() 
                   if v.get("route_id") == route_id and v["id"] != visit_id]
        if any(v.get("sequence_number") == update_data["sequence_number"] for v in existing):
            return None, "sequence_exists"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_visit(store, record), None


def delete_visit(store: dict[str, Any], visit_id: str) -> bool:
    if visit_id not in store["visits"]:
        return False
    
    # Cascade delete activities
    activity_ids = [a["id"] for a in store["activities"].values() if a.get("visit_id") == visit_id]
    for activity_id in activity_ids:
        del store["activities"][activity_id]
    
    del store["visits"][visit_id]
    return True


def checkin_visit(store: dict[str, Any], visit_id: str, data: CheckInRequest) -> Tuple[Optional[dict], Optional[str]]:
    record = store["visits"].get(visit_id)
    if not record:
        return None, "not_found"
    
    if record.get("status") != "planned":
        return None, "invalid_status"
    
    now = datetime.utcnow()
    record["check_in_time"] = now
    record["check_in_latitude"] = data.latitude
    record["check_in_longitude"] = data.longitude
    record["status"] = "in_progress"
    record["updated_at"] = now
    
    return _enrich_visit(store, record), None


def checkout_visit(store: dict[str, Any], visit_id: str, data: CheckOutRequest) -> Tuple[Optional[dict], Optional[str]]:
    record = store["visits"].get(visit_id)
    if not record:
        return None, "not_found"
    
    if record.get("status") != "in_progress":
        return None, "invalid_status"
    
    now = datetime.utcnow()
    record["check_out_time"] = now
    record["status"] = "completed"
    record["updated_at"] = now
    
    if data.notes:
        record["notes"] = data.notes
    
    return _enrich_visit(store, record), None


def _enrich_visit(store: dict[str, Any], visit: dict) -> dict:
    store_record = store["stores"].get(visit.get("store_id"))
    store_name = store_record.get("name") if store_record else None
    store_address = store_record.get("address") if store_record else None
    
    # Calculate time on site
    time_on_site_minutes = None
    check_in = visit.get("check_in_time")
    check_out = visit.get("check_out_time")
    if check_in and check_out:
        delta = check_out - check_in
        time_on_site_minutes = int(delta.total_seconds() / 60)
    
    return {
        **visit,
        "store_name": store_name,
        "store_address": store_address,
        "time_on_site_minutes": time_on_site_minutes,
    }


# Activity functions
def create_activity(store: dict[str, Any], data: ActivityCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Validate visit exists
    if data.visit_id not in store["visits"]:
        return None, "visit_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["activities"][record_id] = record
    return record, None


def get_activity(store: dict[str, Any], activity_id: str) -> Optional[dict]:
    return store["activities"].get(activity_id)


def list_activities(
    store: dict[str, Any],
    visit_id: Optional[str] = None,
    activity_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["activities"].values())
    
    if visit_id:
        items = [a for a in items if a.get("visit_id") == visit_id]
    
    if activity_type:
        items = [a for a in items if a.get("activity_type") == activity_type]
    
    items.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_activity(store: dict[str, Any], activity_id: str, data: ActivityUpdate) -> Optional[dict]:
    record = store["activities"].get(activity_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_activity(store: dict[str, Any], activity_id: str) -> bool:
    if activity_id not in store["activities"]:
        return False
    del store["activities"][activity_id]
    return True


# Dashboard functions
def get_dashboard_stats(
    store: dict[str, Any],
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
) -> dict:
    routes = list(store["routes"].values())
    visits = list(store["visits"].values())
    stores_list = list(store["stores"].values())
    activities = list(store["activities"].values())
    
    # Filter by date if specified
    if date_from:
        routes = [r for r in routes if r.get("scheduled_date") and r["scheduled_date"] >= date_from]
        visits = [v for v in visits if v.get("scheduled_time") and v["scheduled_time"].date() >= date_from]
    
    if date_to:
        routes = [r for r in routes if r.get("scheduled_date") and r["scheduled_date"] <= date_to]
        visits = [v for v in visits if v.get("scheduled_time") and v["scheduled_time"].date() <= date_to]
    
    total_routes = len(routes)
    total_visits = len(visits)
    completed_visits = sum(1 for v in visits if v.get("status") == "completed")
    total_stores = len(stores_list)
    total_activities = len(activities)
    
    # Calculate completion rate
    visit_completion_rate = 0.0
    if total_visits > 0:
        visit_completion_rate = round((completed_visits / total_visits) * 100, 2)
    
    # Calculate average time on site
    time_on_site_values = []
    for v in visits:
        check_in = v.get("check_in_time")
        check_out = v.get("check_out_time")
        if check_in and check_out:
            delta = check_out - check_in
            time_on_site_values.append(delta.total_seconds() / 60)
    
    average_time_on_site_minutes = None
    if time_on_site_values:
        average_time_on_site_minutes = round(sum(time_on_site_values) / len(time_on_site_values), 2)
    
    return {
        "total_routes": total_routes,
        "total_visits": total_visits,
        "completed_visits": completed_visits,
        "visit_completion_rate": visit_completion_rate,
        "total_stores": total_stores,
        "average_time_on_site_minutes": average_time_on_site_minutes,
        "total_activities": total_activities,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store["routes"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample stores
    store1_data = StoreCreate(
        name="Metro Supermarket Downtown",
        address="123 Main Street, Downtown District",
        latitude=40.7128,
        longitude=-74.0060,
        phone="+1-555-0101",
        priority="high",
        contact_name="John Martinez"
    )
    store1 = create_store(store, store1_data)
    
    store2_data = StoreCreate(
        name="Fresh Foods Market",
        address="456 Oak Avenue, Westside",
        latitude=40.7200,
        longitude=-74.0100,
        phone="+1-555-0102",
        priority="medium",
        contact_name="Sarah Wilson"
    )
    store2 = create_store(store, store2_data)
    
    store3_data = StoreCreate(
        name="Quick Stop Convenience",
        address="789 Pine Road, Eastside",
        latitude=40.7050,
        longitude=-73.9950,
        phone="+1-555-0103",
        priority="low",
        contact_name="Mike Chen"
    )
    store3 = create_store(store, store3_data)
    
    store4_data = StoreCreate(
        name="Gourmet Grocers",
        address="321 Elm Street, Northside",
        latitude=40.7300,
        longitude=-74.0050,
        phone="+1-555-0104",
        priority="high",
        contact_name="Emily Brown"
    )
    store4 = create_store(store, store4_data)
    
    # Create sample routes
    route1_data = RouteCreate(
        name="Downtown Morning Route",
        scheduled_date=today,
        total_distance_km=15.5,
        estimated_duration_minutes=180,
        status="in_progress"
    )
    route1 = create_route(store, route1_data)
    
    route2_data = RouteCreate(
        name="Westside Afternoon Route",
        scheduled_date=today + timedelta(days=1),
        total_distance_km=22.3,
        estimated_duration_minutes=240,
        status="planned"
    )
    route2 = create_route(store, route2_data)
    
    route3_data = RouteCreate(
        name="Weekly Premium Stores",
        scheduled_date=today + timedelta(days=2),
        total_distance_km=18.7,
        estimated_duration_minutes=200,
        status="planned"
    )
    route3 = create_route(store, route3_data)
    
    # Create sample visits
    visit1_data = VisitCreate(
        route_id=route1["id"],
        store_id=store1["id"],
        sequence_number=1,
        scheduled_time=datetime.combine(today, datetime.min.time().replace(hour=9)),
        estimated_duration_minutes=45,
        notes="Check new product display"
    )
    visit1, _ = create_visit(store, visit1_data)
    
    # Check in visit1
    checkin_visit(store, visit1["id"], CheckInRequest(latitude=40.7128, longitude=-74.0060))
    
    visit2_data = VisitCreate(
        route_id=route1["id"],
        store_id=store2["id"],
        sequence_number=2,
        scheduled_time=datetime.combine(today, datetime.min.time().replace(hour=10, minute=30)),
        estimated_duration_minutes=30,
        notes="Routine stock check"
    )
    create_visit(store, visit2_data)
    
    visit3_data = VisitCreate(
        route_id=route2["id"],
        store_id=store3["id"],
        sequence_number=1,
        scheduled_time=datetime.combine(today + timedelta(days=1), datetime.min.time().replace(hour=14)),
        estimated_duration_minutes=20
    )
    create_visit(store, visit3_data)
    
    visit4_data = VisitCreate(
        route_id=route2["id"],
        store_id=store4["id"],
        sequence_number=2,
        scheduled_time=datetime.combine(today + timedelta(days=1), datetime.min.time().replace(hour=15)),
        estimated_duration_minutes=40,
        notes="Premium product reset"
    )
    create_visit(store, visit4_data)
    
    # Create sample activities
    activity1_data = ActivityCreate(
        visit_id=visit1["id"],
        activity_type="stock",
        notes="Restocked 24 units of premium beverages"
    )
    create_activity(store, activity1_data)
    
    activity2_data = ActivityCreate(
        visit_id=visit1["id"],
        activity_type="face",
        notes="Faced all products in aisle 3"
    )
    create_activity(store, activity2_data)
    
    activity3_data = ActivityCreate(
        visit_id=visit1["id"],
        activity_type="audit",
        notes="Completed shelf space audit",
        photo_url="https://storage.example.com/photos/audit_001.jpg"
    )
    create_activity(store, activity3_data)