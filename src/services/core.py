import uuid
import math
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    CustomerCreate, CustomerUpdate,
    DriverCreate, DriverUpdate,
    VehicleCreate, VehicleUpdate,
    BookingCreate, BookingUpdate,
    RatingCreate,
)
from src.database import get_store


# Haversine formula for distance calculation
def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371  # Earth's radius in km
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    a = math.sin(delta_lat / 2) ** 2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


# Booking number generator
def _next_booking_number(store: dict[str, Any]) -> str:
    count = len(store["bookings"])
    return f"BK-{count + 1:06d}"


# Trip number generator
def _next_trip_number(store: dict[str, Any]) -> str:
    count = len(store["trips"])
    return f"TR-{count + 1:06d}"


# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    for c in store["customers"].values():
        if c["email"] == data.email:
            return {"error": "Email already exists"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "total_bookings": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    return record


def get_customers(store: dict[str, Any], search: str = None, sort_by: str = "created_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["customers"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("email", "").lower() or search_lower in i.get("phone", "").lower()]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {"items": paginated, "total": total, "page": page, "page_size": page_size}


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store["customers"].get(customer_id)


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != record["email"]:
        for c in store["customers"].values():
            if c["email"] == update_data["email"] and c["id"] != customer_id:
                return {"error": "Email already exists"}
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    if customer_id not in store["customers"]:
        return False
    for b in store["bookings"].values():
        if b["customer_id"] == customer_id and b["status"] in ["pending", "confirmed", "assigned", "in_progress"]:
            return {"error": "Cannot delete customer with active bookings"}
    del store["customers"][customer_id]
    return True


# Driver functions
def create_driver(store: dict[str, Any], data: DriverCreate) -> dict:
    for d in store["drivers"].values():
        if d["email"] == data.email:
            return {"error": "Email already exists"}
        if d["license_number"] == data.license_number:
            return {"error": "License number already exists"}
    if data.vehicle_id and data.vehicle_id not in store["vehicles"]:
        return {"error": "Vehicle not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "license_number": data.license_number,
        "vehicle_id": data.vehicle_id,
        "status": "offline",
        "rating": 5.0,
        "total_trips": 0,
        "trips_today": 0,
        "acceptance_rate": 1.0,
        "current_latitude": None,
        "current_longitude": None,
        "created_at": now,
        "updated_at": now,
    }
    store["drivers"][record_id] = record
    return _enrich_driver(store, record)


def _enrich_driver(store: dict[str, Any], driver: dict) -> dict:
    result = dict(driver)
    result["vehicle_license_plate"] = None
    result["vehicle_type"] = None
    if driver.get("vehicle_id"):
        vehicle = store["vehicles"].get(driver["vehicle_id"])
        if vehicle:
            result["vehicle_license_plate"] = vehicle["license_plate"]
            result["vehicle_type"] = vehicle["type"]
    today = date.today()
    trips_today = sum(1 for t in store["trips"].values()
                      if t["driver_id"] == driver["id"] and t["created_at"].date() == today)
    result["trips_today"] = trips_today
    return result


def get_drivers(store: dict[str, Any], status: str = None, search: str = None,
                min_rating: float = None, sort_by: str = "created_at",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["drivers"].values())
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    if min_rating is not None:
        items = [i for i in items if i.get("rating", 0) >= min_rating]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_driver(store, d) for d in paginated]
    return {"items": enriched, "total": total, "page": page, "page_size": page_size}


def get_driver(store: dict[str, Any], driver_id: str) -> Optional[dict]:
    driver = store["drivers"].get(driver_id)
    if not driver:
        return None
    return _enrich_driver(store, driver)


def update_driver(store: dict[str, Any], driver_id: str, data: DriverUpdate) -> Optional[dict]:
    record = store["drivers"].get(driver_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != record["email"]:
        for d in store["drivers"].values():
            if d["email"] == update_data["email"] and d["id"] != driver_id:
                return {"error": "Email already exists"}
    if "license_number" in update_data and update_data["license_number"] != record["license_number"]:
        for d in store["drivers"].values():
            if d["license_number"] == update_data["license_number"] and d["id"] != driver_id:
                return {"error": "License number already exists"}
    if "vehicle_id" in update_data and update_data["vehicle_id"]:
        if update_data["vehicle_id"] not in store["vehicles"]:
            return {"error": "Vehicle not found"}
    if "status" in update_data and update_data["status"] == "available":
        vehicle_id = update_data.get("vehicle_id", record.get("vehicle_id"))
        if not vehicle_id:
            return {"error": "Cannot set status to available without assigned vehicle"}
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_driver(store, record)


def delete_driver(store: dict[str, Any], driver_id: str) -> bool:
    if driver_id not in store["drivers"]:
        return False
    for t in store["trips"].values():
        if t["driver_id"] == driver_id and t["status"] not in ["completed", "cancelled"]:
            return {"error": "Cannot delete driver with active trips"}
    del store["drivers"][driver_id]
    return True


def update_driver_location(store: dict[str, Any], driver_id: str, latitude: float, longitude: float) -> Optional[dict]:
    record = store["drivers"].get(driver_id)
    if not record:
        return None
    record["current_latitude"] = latitude
    record["current_longitude"] = longitude
    record["updated_at"] = datetime.utcnow()
    return _enrich_driver(store, record)


# Vehicle functions
def create_vehicle(store: dict[str, Any], data: VehicleCreate) -> dict:
    for v in store["vehicles"].values():
        if v["license_plate"] == data.license_plate:
            return {"error": "License plate already exists"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["vehicles"][record_id] = record
    return _enrich_vehicle(store, record)


def _enrich_vehicle(store: dict[str, Any], vehicle: dict) -> dict:
    result = dict(vehicle)
    result["assigned_driver_id"] = None
    result["assigned_driver_name"] = None
    for d in store["drivers"].values():
        if d.get("vehicle_id") == vehicle["id"]:
            result["assigned_driver_id"] = d["id"]
            result["assigned_driver_name"] = d["name"]
            break
    return result


def get_vehicles(store: dict[str, Any], vehicle_type: str = None, status: str = None,
                 driver_id: str = None, search: str = None, sort_by: str = "created_at",
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["vehicles"].values())
    if vehicle_type:
        items = [i for i in items if i.get("type") == vehicle_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if driver_id:
        driver = store["drivers"].get(driver_id)
        if driver and driver.get("vehicle_id"):
            items = [i for i in items if i["id"] == driver["vehicle_id"]]
        else:
            items = []
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("license_plate", "").lower()]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_vehicle(store, v) for v in paginated]
    return {"items": enriched, "total": total, "page": page, "page_size": page_size}


def get_vehicle(store: dict[str, Any], vehicle_id: str) -> Optional[dict]:
    vehicle = store["vehicles"].get(vehicle_id)
    if not vehicle:
        return None
    return _enrich_vehicle(store, vehicle)


def update_vehicle(store: dict[str, Any], vehicle_id: str, data: VehicleUpdate) -> Optional[dict]:
    record = store["vehicles"].get(vehicle_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "license_plate" in update_data and update_data["license_plate"] != record["license_plate"]:
        for v in store["vehicles"].values():
            if v["license_plate"] == update_data["license_plate"] and v["id"] != vehicle_id:
                return {"error": "License plate already exists"}
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_vehicle(store, record)


def delete_vehicle(store: dict[str, Any], vehicle_id: str) -> bool:
    if vehicle_id not in store["vehicles"]:
        return False
    for d in store["drivers"].values():
        if d.get("vehicle_id") == vehicle_id:
            d["vehicle_id"] = None
    del store["vehicles"][vehicle_id]
    return True


# Booking functions
def create_booking(store: dict[str, Any], data: BookingCreate) -> dict:
    customer = store["customers"].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    now = datetime.utcnow()
    min_time = now + timedelta(minutes=15)
    max_time = now + timedelta(days=7)
    if data.scheduled_pickup_time < min_time:
        return {"error": "Scheduled pickup time must be at least 15 minutes in the future"}
    if data.scheduled_pickup_time > max_time:
        return {"error": "Scheduled pickup time must be within 7 days"}
    distance_km = haversine_distance(
        data.pickup_latitude, data.pickup_longitude,
        data.dropoff_latitude, data.dropoff_longitude
    )
    estimated_fare = 5.0 + (distance_km * 2.0)
    estimated_duration_minutes = int(distance_km * 2)
    record_id = str(uuid.uuid4())
    booking_number = _next_booking_number(store)
    record = {
        "id": record_id,
        "booking_number": booking_number,
        **data.model_dump(),
        "status": "pending",
        "estimated_fare": round(estimated_fare, 2),
        "estimated_distance_km": round(distance_km, 2),
        "estimated_duration_minutes": max(estimated_duration_minutes, 1),
        "created_at": now,
        "updated_at": now,
    }
    store["bookings"][record_id] = record
    customer["total_bookings"] = customer.get("total_bookings", 0) + 1
    return _enrich_booking(store, record)


def _enrich_booking(store: dict[str, Any], booking: dict) -> dict:
    result = dict(booking)
    customer = store["customers"].get(booking["customer_id"])
    result["customer_name"] = customer["name"] if customer else None
    return result


def get_bookings(store: dict[str, Any], status: str = None, customer_id: str = None,
                 scheduled_date_from: date = None, scheduled_date_to: date = None,
                 search: str = None, sort_by: str = "created_at",
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["bookings"].values())
    if status:
        items = [i for i in items if i.get("status") == status]
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if scheduled_date_from:
        items = [i for i in items if i["scheduled_pickup_time"].date() >= scheduled_date_from]
    if scheduled_date_to:
        items = [i for i in items if i["scheduled_pickup_time"].date() <= scheduled_date_to]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("booking_number", "").lower()]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_booking(store, b) for b in paginated]
    return {"items": enriched, "total": total, "page": page, "page_size": page_size}


def get_booking(store: dict[str, Any], booking_id: str) -> Optional[dict]:
    booking = store["bookings"].get(booking_id)
    if not booking:
        return None
    return _enrich_booking(store, booking)


def update_booking(store: dict[str, Any], booking_id: str, data: BookingUpdate) -> Optional[dict]:
    record = store["bookings"].get(booking_id)
    if not record:
        return None
    if record["status"] not in ["pending", "confirmed"]:
        return {"error": "Cannot update booking in current status"}
    update_data = data.model_dump(exclude_unset=True)
    if "status" in update_data and update_data["status"] not in ["pending", "confirmed", "cancelled"]:
        return {"error": "Invalid status transition"}
    recalc_fare = False
    for field in ["pickup_latitude", "pickup_longitude", "dropoff_latitude", "dropoff_longitude"]:
        if field in update_data:
            recalc_fare = True
    for field, value in update_data.items():
        record[field] = value
    if recalc_fare:
        distance_km = haversine_distance(
            record["pickup_latitude"], record["pickup_longitude"],
            record["dropoff_latitude"], record["dropoff_longitude"]
        )
        record["estimated_fare"] = round(5.0 + (distance_km * 2.0), 2)
        record["estimated_distance_km"] = round(distance_km, 2)
        record["estimated_duration_minutes"] = max(int(distance_km * 2), 1)
    record["updated_at"] = datetime.utcnow()
    return _enrich_booking(store, record)


def delete_booking(store: dict[str, Any], booking_id: str) -> bool:
    record = store["bookings"].get(booking_id)
    if not record:
        return False
    if record["status"] not in ["pending", "confirmed"]:
        return {"error": "Cannot cancel booking in current status"}
    for t in store["trips"].values():
        if t["booking_id"] == booking_id and t["status"] == "in_progress":
            return {"error": "Cannot cancel booking with in-progress trip"}
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


def estimate_booking_fare(store: dict[str, Any], booking_id: str) -> Optional[dict]:
    booking = store["bookings"].get(booking_id)
    if not booking:
        return None
    return {
        "estimated_fare": booking["estimated_fare"],
        "distance_km": booking["estimated_distance_km"],
        "estimated_duration_minutes": booking["estimated_duration_minutes"],
    }


# Trip functions
def _enrich_trip(store: dict[str, Any], trip: dict) -> dict:
    result = dict(trip)
    booking = store["bookings"].get(trip["booking_id"])
    if booking:
        result["booking_number"] = booking["booking_number"]
        result["pickup_address"] = booking["pickup_address"]
        result["dropoff_address"] = booking["dropoff_address"]
        result["scheduled_pickup_time"] = booking["scheduled_pickup_time"]
        customer = store["customers"].get(booking["customer_id"])
        result["customer_name"] = customer["name"] if customer else None
    driver = store["drivers"].get(trip["driver_id"])
    result["driver_name"] = driver["name"] if driver else None
    return result


def get_trips(store: dict[str, Any], status: str = None, driver_id: str = None,
              booking_id: str = None, date_from: date = None, date_to: date = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["trips"].values())
    if status:
        items = [i for i in items if i.get("status") == status]
    if driver_id:
        items = [i for i in items if i.get("driver_id") == driver_id]
    if booking_id:
        items = [i for i in items if i.get("booking_id") == booking_id]
    if date_from:
        items = [i for i in items if i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i["created_at"].date() <= date_to]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_trip(store, t) for t in paginated]
    return {"items": enriched, "total": total, "page": page, "page_size": page_size}


def get_trip(store: dict[str, Any], trip_id: str) -> Optional[dict]:
    trip = store["trips"].get(trip_id)
    if not trip:
        return None
    return _enrich_trip(store, trip)


VALID_STATUS_TRANSITIONS = {
    "assigned": ["en_route_pickup", "cancelled"],
    "en_route_pickup": ["arrived_pickup", "cancelled"],
    "arrived_pickup": ["in_transit", "cancelled"],
    "in_transit": ["arrived_dropoff", "cancelled"],
    "arrived_dropoff": ["completed", "cancelled"],
    "completed": [],
    "cancelled": [],
}


def update_trip_status(store: dict[str, Any], trip_id: str, status: str, notes: str = None) -> Optional[dict]:
    trip = store["trips"].get(trip_id)
    if not trip:
        return None
    current_status = trip["status"]
    valid_next = VALID_STATUS_TRANSITIONS.get(current_status, [])
    if status not in valid_next:
        return {"error": f"Invalid status transition from {current_status} to {status}"}
    now = datetime.utcnow()
    trip["status"] = status
    if notes:
        trip["notes"] = notes
    if status == "en_route_pickup":
        trip["pickup_started_at"] = now
    elif status == "arrived_pickup":
        trip["pickup_arrived_at"] = now
    elif status == "in_transit":
        trip["trip_started_at"] = now
    elif status == "arrived_dropoff":
        pass
    elif status == "completed":
        trip["trip_completed_at"] = now
        booking = store["bookings"].get(trip["booking_id"])
        if booking:
            booking["status"] = "completed"
            booking["updated_at"] = now
            trip["actual_fare"] = booking["estimated_fare"]
            trip["actual_distance_km"] = booking["estimated_distance_km"]
        driver = store["drivers"].get(trip["driver_id"])
        if driver:
            driver["status"] = "available"
            driver["total_trips"] = driver.get("total_trips", 0) + 1
            driver["updated_at"] = now
    elif status == "cancelled":
        driver = store["drivers"].get(trip["driver_id"])
        if driver:
            driver["status"] = "available"
            driver["updated_at"] = now
    if status == "in_transit":
        booking = store["bookings"].get(trip["booking_id"])
        if booking:
            booking["status"] = "in_progress"
            booking["updated_at"] = now
    trip["updated_at"] = now
    return _enrich_trip(store, trip)


def upload_proof_of_delivery(store: dict[str, Any], trip_id: str, signature_url: str,
                             photo_url: str = None, recipient_name: str = None, notes: str = None) -> Optional[dict]:
    trip = store["trips"].get(trip_id)
    if not trip:
        return None
    if trip["status"] != "arrived_dropoff":
        return {"error": "Proof of delivery can only be uploaded when status is arrived_dropoff"}
    trip["proof_signature_url"] = signature_url
    if photo_url:
        trip["proof_photo_url"] = photo_url
    if recipient_name:
        trip["proof_recipient_name"] = recipient_name
    if notes:
        trip["notes"] = notes
    trip["updated_at"] = datetime.utcnow()
    return _enrich_trip(store, trip)


def reassign_trip(store: dict[str, Any], trip_id: str, new_driver_id: str, reason: str) -> Optional[dict]:
    trip = store["trips"].get(trip_id)
    if not trip:
        return None
    if trip["status"] in ["completed", "cancelled"]:
        return {"error": "Cannot reassign completed or cancelled trip"}
    new_driver = store["drivers"].get(new_driver_id)
    if not new_driver:
        return {"error": "New driver not found"}
    if new_driver["status"] not in ["available", "on_duty"]:
        return {"error": "New driver is not available"}
    old_driver = store["drivers"].get(trip["driver_id"])
    if old_driver:
        old_driver["status"] = "available"
        old_driver["updated_at"] = datetime.utcnow()
    trip["driver_id"] = new_driver_id
    new_driver["status"] = "busy"
    new_driver["updated_at"] = datetime.utcnow()
    trip["notes"] = f"Reassigned: {reason}" if not trip.get("notes") else f"{trip['notes']} | Reassigned: {reason}"
    trip["updated_at"] = datetime.utcnow()
    return _enrich_trip(store, trip)


# Dispatch functions
def auto_assign_booking(store: dict[str, Any], booking_id: str) -> Optional[dict]:
    booking = store["bookings"].get(booking_id)
    if not booking:
        return None
    if booking["status"] != "confirmed":
        return {"error": "Booking must be confirmed before auto-assignment"}
    eligible_drivers = []
    for d in store["drivers"].values():
        if d["status"] not in ["available", "on_duty"]:
            continue
        if d.get("rating", 0) < 3.5:
            continue
        if not d.get("vehicle_id"):
            continue
        vehicle = store["vehicles"].get(d["vehicle_id"])
        if not vehicle or vehicle["type"] != booking["vehicle_type"]:
            continue
        eligible_drivers.append(d)
    if not eligible_drivers:
        return {"error": "No eligible drivers available"}
    scored_drivers = []
    for driver in eligible_drivers:
        if driver.get("current_latitude") is not None and driver.get("current_longitude") is not None:
            distance = haversine_distance(
                driver["current_latitude"], driver["current_longitude"],
                booking["pickup_latitude"], booking["pickup_longitude"]
            )
        else:
            distance = 50
        proximity_score = max(0, 100 - distance * 10)
        today = date.today()
        trips_today = sum(1 for t in store["trips"].values()
                         if t["driver_id"] == driver["id"] and t["created_at"].date() == today)
        utilization_score = max(0, 100 - trips_today * 5)
        rating_score = driver.get("rating", 5.0) * 20
        acceptance_score = driver.get("acceptance_rate", 1.0) * 100
        total_score = (proximity_score * 0.4 + utilization_score * 0.3 +
                      rating_score * 0.2 + acceptance_score * 0.1)
        scored_drivers.append((driver, total_score, distance))
    scored_drivers.sort(key=lambda x: x[1], reverse=True)
    best_driver = scored_drivers[0][0]
    now = datetime.utcnow()
    trip_id = str(uuid.uuid4())
    trip_number = _next_trip_number(store)
    trip = {
        "id": trip_id,
        "trip_number": trip_number,
        "booking_id": booking_id,
        "driver_id": best_driver["id"],
        "status": "assigned",
        "assigned_at": now,
        "pickup_started_at": None,
        "pickup_arrived_at": None,
        "trip_started_at": None,
        "trip_completed_at": None,
        "estimated_arrival_time": None,
        "actual_fare": None,
        "actual_distance_km": None,
        "proof_signature_url": None,
        "proof_photo_url": None,
        "proof_recipient_name": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["trips"][trip_id] = trip
    booking["status"] = "assigned"
    booking["updated_at"] = now
    best_driver["status"] = "busy"
    best_driver["updated_at"] = now
    return _enrich_trip(store, trip)


def list_available_drivers(store: dict[str, Any], latitude: float, longitude: float,
                           vehicle_type: str = None, radius_km: float = 10) -> dict:
    drivers = []
    for d in store["drivers"].values():
        if d["status"] not in ["available", "on_duty"]:
            continue
        if d.get("current_latitude") is None or d.get("current_longitude") is None:
            continue
        distance = haversine_distance(latitude, longitude, d["current_latitude"], d["current_longitude"])
        if distance > radius_km:
            continue
        if vehicle_type and d.get("vehicle_id"):
            vehicle = store["vehicles"].get(d["vehicle_id"])
            if not vehicle or vehicle["type"] != vehicle_type:
                continue
        elif vehicle_type and not d.get("vehicle_id"):
            continue
        today = date.today()
        trips_today = sum(1 for t in store["trips"].values()
                         if t["driver_id"] == d["id"] and t["created_at"].date() == today)
        proximity_score = max(0, 100 - distance * 10)
        utilization_score = max(0, 100 - trips_today * 5)
        rating_score = d.get("rating", 5.0) * 20
        acceptance_score = d.get("acceptance_rate", 1.0) * 100
        total_score = (proximity_score * 0.4 + utilization_score * 0.3 +
                      rating_score * 0.2 + acceptance_score * 0.1)
        drivers.append({
            "driver": _enrich_driver(store, d),
            "distance_km": round(distance, 2),
            "proximity_score": round(proximity_score, 2),
            "utilization_score": round(utilization_score, 2),
            "rating_score": round(rating_score, 2),
            "acceptance_score": round(acceptance_score, 2),
            "total_score": round(total_score, 2),
        })
    drivers.sort(key=lambda x: x["total_score"], reverse=True)
    return {"items": drivers}


# Rating functions
def create_rating(store: dict[str, Any], data: RatingCreate) -> Optional[dict]:
    trip = store["trips"].get(data.trip_id)
    if not trip:
        return None
    if trip["status"] != "completed":
        return {"error": "Rating can only be created for completed trips"}
    for r in store["ratings"].values():
        if r["trip_id"] == data.trip_id:
            return {"error": "Rating already exists for this trip"}
    booking = store["bookings"].get(trip["booking_id"])
    if not booking:
        return {"error": "Booking not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "trip_id": data.trip_id,
        "driver_id": trip["driver_id"],
        "customer_id": booking["customer_id"],
        "score": data.score,
        "comment": data.comment,
        "created_at": now,
    }
    store["ratings"][record_id] = record
    driver = store["drivers"].get(trip["driver_id"])
    if driver:
        driver_ratings = [r["score"] for r in store["ratings"].values() if r["driver_id"] == driver["id"]]
        driver["rating"] = round(sum(driver_ratings) / len(driver_ratings), 2)
        driver["updated_at"] = now
    return _enrich_rating(store, record)


def _enrich_rating(store: dict[str, Any], rating: dict) -> dict:
    result = dict(rating)
    trip = store["trips"].get(rating["trip_id"])
    result["trip_number"] = trip["trip_number"] if trip else None
    driver = store["drivers"].get(rating["driver_id"])
    result["driver_name"] = driver["name"] if driver else None
    customer = store["customers"].get(rating["customer_id"])
    result["customer_name"] = customer["name"] if customer else None
    return result


def get_ratings(store: dict[str, Any], trip_id: str = None, driver_id: str = None,
                customer_id: str = None, min_score: int = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["ratings"].values())
    if trip_id:
        items = [i for i in items if i.get("trip_id") == trip_id]
    if driver_id:
        items = [i for i in items if i.get("driver_id") == driver_id]
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if min_score is not None:
        items = [i for i in items if i.get("score", 0) >= min_score]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_rating(store, r) for r in paginated]
    return {"items": enriched, "total": total, "page": page, "page_size": page_size}


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], date_from: date = None, date_to: date = None) -> dict:
    bookings = list(store["bookings"].values())
    trips = list(store["trips"].values())
    drivers = list(store["drivers"].values())
    if date_from:
        bookings = [b for b in bookings if b["created_at"].date() >= date_from]
        trips = [t for t in trips if t["created_at"].date() >= date_from]
    if date_to:
        bookings = [b for b in bookings if b["created_at"].date() <= date_to]
        trips = [t for t in trips if t["created_at"].date() <= date_to]
    total_bookings = len(bookings)
    active_trips = sum(1 for t in trips if t["status"] not in ["completed", "cancelled"])
    completed_trips = sum(1 for t in trips if t["status"] == "completed")
    available_drivers = sum(1 for d in drivers if d["status"] == "available")
    busy_drivers = sum(1 for d in drivers if d["status"] == "busy")
    dispatch_times = []
    for t in trips:
        booking = store["bookings"].get(t["booking_id"])
        if booking and t.get("assigned_at"):
            delta = (t["assigned_at"] - booking["created_at"]).total_seconds()
            dispatch_times.append(delta)
    avg_dispatch_time = sum(dispatch_times) / len(dispatch_times) if dispatch_times else None
    all_ratings = list(store["ratings"].values())
    avg_rating = sum(r["score"] for r in all_ratings) / len(all_ratings) if all_ratings else None
    bookings_by_status = {}
    for b in bookings:
        status = b["status"]
        bookings_by_status[status] = bookings_by_status.get(status, 0) + 1
    trips_by_status = {}
    for t in trips:
        status = t["status"]
        trips_by_status[status] = trips_by_status.get(status, 0) + 1
    return {
        "total_bookings": total_bookings,
        "active_trips": active_trips,
        "completed_trips": completed_trips,
        "available_drivers": available_drivers,
        "busy_drivers": busy_drivers,
        "avg_dispatch_time_seconds": round(avg_dispatch_time, 2) if avg_dispatch_time else None,
        "avg_rating": round(avg_rating, 2) if avg_rating else None,
        "bookings_by_status": bookings_by_status,
        "trips_by_status": trips_by_status,
    }


# Seed data function
def seed_data() -> None:
    store = get_store()
    if store["customers"]:
        return
    from src.schemas import CustomerCreate, DriverCreate, VehicleCreate, BookingCreate
    customers = [
        CustomerCreate(name="Alice Johnson", email="alice@example.com", phone="+1234567890", default_address="123 Main St, New York, NY"),
        CustomerCreate(name="Bob Smith", email="bob@example.com", phone="+1234567891", default_address="456 Oak Ave, Los Angeles, CA"),
        CustomerCreate(name="Carol Williams", email="carol@example.com", phone="+1234567892", default_address="789 Pine Rd, Chicago, IL"),
        CustomerCreate(name="David Brown", email="david@example.com", phone="+1234567893", default_address="321 Elm St, Houston, TX"),
    ]
    for c in customers:
        create_customer(store, c)
    vehicles = [
        VehicleCreate(license_plate="ABC-1234", type="sedan", make="Toyota", model="Camry", year=2022, color="White", capacity=4),
        VehicleCreate(license_plate="DEF-5678", type="suv", make="Honda", model="CR-V", year=2023, color="Black", capacity=5),
        VehicleCreate(license_plate="GHI-9012", type="van", make="Ford", model="Transit", year=2021, color="Blue", capacity=8),
        VehicleCreate(license_plate="JKL-3456", type="truck", make="Chevrolet", model="Silverado", year=2022, color="Red", capacity=3),
    ]
    vehicle_ids = []
    for v in vehicles:
        result = create_vehicle(store, v)
        vehicle_ids.append(result["id"])
    drivers = [
        DriverCreate(name="John Driver", email="john.driver@example.com", phone="+1987654321", license_number="DL-001", vehicle_id=vehicle_ids[0]),
        DriverCreate(name="Jane Driver", email="jane.driver@example.com", phone="+1987654322", license_number="DL-002", vehicle_id=vehicle_ids[1]),
        DriverCreate(name="Mike Driver", email="mike.driver@example.com", phone="+1987654323", license_number="DL-003", vehicle_id=vehicle_ids[2]),
        DriverCreate(name="Sarah Driver", email="sarah.driver@example.com", phone="+1987654324", license_number="DL-004", vehicle_id=vehicle_ids[3]),
    ]
    driver_records = []
    for d in drivers:
        result = create_driver(store, d)
        driver_records.append(result)
    for i, dr in enumerate(driver_records):
        driver = store["drivers"][dr["id"]]
        driver["status"] = "available" if i < 2 else "on_duty"
        driver["current_latitude"] = 40.7128 + (i * 0.01)
        driver["current_longitude"] = -74.0060 + (i * 0.01)
        driver["rating"] = 4.5 + (i * 0.1)
    customer_ids = list(store["customers"].keys())
    now = datetime.utcnow()
    bookings_data = [
        BookingCreate(
            customer_id=customer_ids[0],
            pickup_address="100 Broadway, New York, NY",
            pickup_latitude=40.7128,
            pickup_longitude=-74.0060,
            dropoff_address="200 5th Ave, New York, NY",
            dropoff_latitude=40.7410,
            dropoff_longitude=-73.9896,
            scheduled_pickup_time=now + timedelta(hours=2),
            vehicle_type="sedan",
            passenger_count=2,
            special_instructions="Please wait at the lobby",
        ),
        BookingCreate(
            customer_id=customer_ids[1],
            pickup_address="500 Market St, San Francisco, CA",
            pickup_latitude=37.7749,
            pickup_longitude=-122.4194,
            dropoff_address="1000 Van Ness Ave, San Francisco, CA",
            dropoff_latitude=37.7849,
            dropoff_longitude=-122.4294,
            scheduled_pickup_time=now + timedelta(hours=3),
            vehicle_type="suv",
            passenger_count=4,
        ),
        BookingCreate(
            customer_id=customer_ids[2],
            pickup_address="300 Michigan Ave, Chicago, IL",
            pickup_latitude=41.8781,
            pickup_longitude=-87.6298,
            dropoff_address="600 State St, Chicago, IL",
            dropoff_latitude=41.8881,
            dropoff_longitude=-87.6398,
            scheduled_pickup_time=now + timedelta(hours=4),
            vehicle_type="van",
            passenger_count=6,
        ),
    ]
    for b in bookings_data:
        result = create_booking(store, b)
        if "id" in result:
            store["bookings"][result["id"]]["status"] = "confirmed"