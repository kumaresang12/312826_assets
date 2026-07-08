import uuid
import math
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import (
    BookingRequest, DriverRequest, VehicleRequest, AssignmentRequest
)
from src.database import get_store

# Collection keys
BOOKINGS_COLLECTION = "bookings"
DRIVERS_COLLECTION = "drivers"
VEHICLES_COLLECTION = "vehicles"
ASSIGNMENTS_COLLECTION = "assignments"

def _calculate_distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate distance between two coordinates using Haversine formula"""
    R = 6371  # Earth's radius in km
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lng = math.radians(lng2 - lng1)
    
    a = (math.sin(delta_lat / 2) ** 2 +
         math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lng / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    
    return R * c

def _calculate_estimated_fare(distance_km: float, vehicle_type: str) -> float:
    """Calculate estimated fare based on distance and vehicle type"""
    base_fare = 5.0
    rate_per_km = {"car": 2.0, "van": 3.0, "truck": 4.0, "motorcycle": 1.5}
    
    # Check for surge pricing (peak hours)
    now = datetime.utcnow()
    hour = now.hour
    surge_multiplier = 1.5 if (6 <= hour <= 9) or (17 <= hour <= 20) else 1.0
    
    return (base_fare + distance_km * rate_per_km.get(vehicle_type, 2.0)) * surge_multiplier

def _next_booking_number(store: dict[str, Any]) -> str:
    """Generate next booking number as BK-NNNN"""
    count = len(store[BOOKINGS_COLLECTION])
    return f"BK-{count + 1:04d}"

def _next_driver_number(store: dict[str, Any]) -> str:
    """Generate next driver number as DR-NNNN"""
    count = len(store[DRIVERS_COLLECTION])
    return f"DR-{count + 1:04d}"

# Booking functions
def create_booking(store: dict[str, Any], data: BookingRequest) -> dict:
    """Create a new booking with calculated distance and estimated fare"""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate distance and estimated fare
    distance_km = _calculate_distance_km(
        data.pickup_lat, data.pickup_lng, data.dropoff_lat, data.dropoff_lng
    )
    estimated_fare = _calculate_estimated_fare(distance_km, data.vehicle_type)
    
    record = {
        "id": record_id,
        "booking_number": _next_booking_number(store),
        **data.model_dump(),
        "status": "pending",
        "distance_km": round(distance_km, 2),
        "estimated_fare": round(estimated_fare, 2),
        "actual_fare": None,
        "created_at": now,
        "updated_at": now,
    }
    store[BOOKINGS_COLLECTION][record_id] = record
    return record

def get_bookings(store: dict[str, Any], status: str = None, customer_id: str = None,
                driver_id: str = None, date_from: str = None, date_to: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated bookings"""
    items = list(store[BOOKINGS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if customer_id:
        items = [item for item in items if item.get("customer_id") == customer_id]
    
    if driver_id:
        # Find assignments for this driver and filter bookings by booking_id
        assignments = [a for a in store[ASSIGNMENTS_COLLECTION].values() 
                      if a.get("driver_id") == driver_id]
        booking_ids = {a.get("booking_id") for a in assignments}
        items = [item for item in items if item.get("id") in booking_ids]
    
    if date_from:
        date_from_dt = datetime.fromisoformat(date_from.replace('Z', '+00:00'))
        items = [item for item in items if item.get("created_at") >= date_from_dt]
    
    if date_to:
        date_to_dt = datetime.fromisoformat(date_to.replace('Z', '+00:00'))
        items = [item for item in items if item.get("created_at") <= date_to_dt]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"data": paginated, "total": total}

def get_booking(store: dict[str, Any], booking_id: str) -> Optional[dict]:
    """Get booking by ID"""
    return store[BOOKINGS_COLLECTION].get(booking_id)

def update_booking(store: dict[str, Any], booking_id: str, data: BookingRequest) -> Optional[dict]:
    """Update booking and recalculate fare if coordinates changed"""
    record = store[BOOKINGS_COLLECTION].get(booking_id)
    if not record:
        return None
    
    old_pickup_lat = record.get("pickup_lat")
    old_pickup_lng = record.get("pickup_lng")
    old_dropoff_lat = record.get("dropoff_lat")
    old_dropoff_lng = record.get("dropoff_lng")
    old_vehicle_type = record.get("vehicle_type")
    
    # Update all fields
    for field, value in data.model_dump().items():
        record[field] = value
    
    # Recalculate if coordinates or vehicle type changed
    if (data.pickup_lat != old_pickup_lat or data.pickup_lng != old_pickup_lng or
        data.dropoff_lat != old_dropoff_lat or data.dropoff_lng != old_dropoff_lng or
        data.vehicle_type != old_vehicle_type):
        
        distance_km = _calculate_distance_km(
            data.pickup_lat, data.pickup_lng, data.dropoff_lat, data.dropoff_lng
        )
        estimated_fare = _calculate_estimated_fare(distance_km, data.vehicle_type)
        record["distance_km"] = round(distance_km, 2)
        record["estimated_fare"] = round(estimated_fare, 2)
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_booking(store: dict[str, Any], booking_id: str) -> bool:
    """Cancel booking and related assignments"""
    if booking_id not in store[BOOKINGS_COLLECTION]:
        return False
    
    # Set status to cancelled
    store[BOOKINGS_COLLECTION][booking_id]["status"] = "cancelled"
    store[BOOKINGS_COLLECTION][booking_id]["updated_at"] = datetime.utcnow()
    
    # Cancel related assignments
    for assignment in store[ASSIGNMENTS_COLLECTION].values():
        if assignment.get("booking_id") == booking_id:
            assignment["status"] = "cancelled"
            assignment["updated_at"] = datetime.utcnow()
    
    return True

# Driver functions
def create_driver(store: dict[str, Any], data: DriverRequest) -> dict:
    """Create a new driver after validating vehicle exists and license is unique"""
    # Check if vehicle exists
    if data.vehicle_id not in store[VEHICLES_COLLECTION]:
        raise ValueError("Vehicle not found")
    
    # Check license number uniqueness
    for driver in store[DRIVERS_COLLECTION].values():
        if driver.get("license_number") == data.license_number:
            raise ValueError("License number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "driver_number": _next_driver_number(store),
        **data.model_dump(),
        "rating": 0.00,
        "total_trips": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[DRIVERS_COLLECTION][record_id] = record
    return record

def get_drivers(store: dict[str, Any], status: str = None, location_lat: float = None,
               location_lng: float = None, radius_km: float = None,
               page: int = 1, page_size: int = 20) -> dict:
    """Get filtered drivers with optional radius search"""
    items = list(store[DRIVERS_COLLECTION].values())
    
    # Calculate total trips for each driver
    for item in items:
        total_trips = sum(1 for a in store[ASSIGNMENTS_COLLECTION].values()
                         if a.get("driver_id") == item["id"] and a.get("status") == "completed")
        item["total_trips"] = total_trips
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Radius search if coordinates provided
    if location_lat is not None and location_lng is not None and radius_km is not None:
        filtered_items = []
        for item in items:
            if item.get("current_lat") is not None and item.get("current_lng") is not None:
                distance = _calculate_distance_km(
                    location_lat, location_lng, item["current_lat"], item["current_lng"]
                )
                if distance <= radius_km:
                    filtered_items.append(item)
        items = filtered_items
    
    # Sort by name
    items.sort(key=lambda x: x.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"data": paginated, "total": total}

def get_driver(store: dict[str, Any], driver_id: str) -> Optional[dict]:
    """Get driver by ID with calculated total trips"""
    driver = store[DRIVERS_COLLECTION].get(driver_id)
    if not driver:
        return None
    
    # Calculate total trips
    total_trips = sum(1 for a in store[ASSIGNMENTS_COLLECTION].values()
                     if a.get("driver_id") == driver_id and a.get("status") == "completed")
    driver["total_trips"] = total_trips
    
    return driver

def update_driver(store: dict[str, Any], driver_id: str, data: DriverRequest) -> Optional[dict]:
    """Update driver after validation"""
    record = store[DRIVERS_COLLECTION].get(driver_id)
    if not record:
        return None
    
    # Check if vehicle exists
    if data.vehicle_id not in store[VEHICLES_COLLECTION]:
        raise ValueError("Vehicle not found")
    
    # Check license number uniqueness (excluding current driver)
    for did, driver in store[DRIVERS_COLLECTION].items():
        if did != driver_id and driver.get("license_number") == data.license_number:
            raise ValueError("License number already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_driver(store: dict[str, Any], driver_id: str) -> bool:
    """Soft delete driver by setting status to inactive"""
    if driver_id not in store[DRIVERS_COLLECTION]:
        return False
    
    store[DRIVERS_COLLECTION][driver_id]["status"] = "inactive"
    store[DRIVERS_COLLECTION][driver_id]["updated_at"] = datetime.utcnow()
    
    # Cancel active assignments
    for assignment in store[ASSIGNMENTS_COLLECTION].values():
        if (assignment.get("driver_id") == driver_id and 
            assignment.get("status") in ["pending", "accepted", "in_progress"]):
            assignment["status"] = "cancelled"
            assignment["updated_at"] = datetime.utcnow()
    
    return True

# Vehicle functions
def create_vehicle(store: dict[str, Any], data: VehicleRequest) -> dict:
    """Create vehicle after validating license plate uniqueness"""
    # Check license plate uniqueness
    for vehicle in store[VEHICLES_COLLECTION].values():
        if vehicle.get("license_plate") == data.license_plate:
            raise ValueError("License plate already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "mileage": 0.0,
        "last_maintenance": None,
        "created_at": now,
        "updated_at": now,
    }
    store[VEHICLES_COLLECTION][record_id] = record
    return record

def get_vehicles(store: dict[str, Any], status: str = None, vehicle_type: str = None,
                driver_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get filtered vehicles"""
    items = list(store[VEHICLES_COLLECTION].values())
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if vehicle_type:
        items = [item for item in items if item.get("vehicle_type") == vehicle_type]
    
    if driver_id:
        # Find vehicles assigned to this driver
        assigned_vehicles = set()
        for driver in store[DRIVERS_COLLECTION].values():
            if driver.get("id") == driver_id:
                assigned_vehicles.add(driver.get("vehicle_id"))
        items = [item for item in items if item.get("id") in assigned_vehicles]
    
    # Sort by license plate
    items.sort(key=lambda x: x.get("license_plate", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"data": paginated, "total": total}

def get_vehicle(store: dict[str, Any], vehicle_id: str) -> Optional[dict]:
    """Get vehicle by ID"""
    return store[VEHICLES_COLLECTION].get(vehicle_id)

def update_vehicle(store: dict[str, Any], vehicle_id: str, data: VehicleRequest) -> Optional[dict]:
    """Update vehicle after validation"""
    record = store[VEHICLES_COLLECTION].get(vehicle_id)
    if not record:
        return None
    
    # Check license plate uniqueness (excluding current vehicle)
    for vid, vehicle in store[VEHICLES_COLLECTION].items():
        if vid != vehicle_id and vehicle.get("license_plate") == data.license_plate:
            raise ValueError("License plate already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_vehicle(store: dict[str, Any], vehicle_id: str) -> bool:
    """Delete vehicle after checking no active driver assignments"""
    if vehicle_id not in store[VEHICLES_COLLECTION]:
        return False
    
    # Check for active drivers using this vehicle
    for driver in store[DRIVERS_COLLECTION].values():
        if (driver.get("vehicle_id") == vehicle_id and 
            driver.get("status") in ["active", "available", "busy"]):
            raise ValueError("Vehicle is assigned to active driver")
    
    store[VEHICLES_COLLECTION][vehicle_id]["status"] = "out_of_service"
    store[VEHICLES_COLLECTION][vehicle_id]["updated_at"] = datetime.utcnow()
    return True

# Assignment functions
def create_assignment(store: dict[str, Any], data: AssignmentRequest) -> dict:
    """Create assignment after verifying booking and driver exist"""
    # Verify booking exists
    if data.booking_id not in store[BOOKINGS_COLLECTION]:
        raise ValueError("Booking not found")
    
    # Verify driver exists
    if data.driver_id not in store[DRIVERS_COLLECTION]:
        raise ValueError("Driver not found")
    
    # Check driver availability
    driver = store[DRIVERS_COLLECTION][data.driver_id]
    if driver.get("status") not in ["available", "active"]:
        raise ValueError("Driver not available")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Set estimated pickup time if not provided
    estimated_pickup_time = data.estimated_pickup_time
    if not estimated_pickup_time:
        estimated_pickup_time = now + timedelta(minutes=30)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "assigned_at": now,
        "accepted_at": None,
        "pickup_time": None,
        "dropoff_time": None,
        "estimated_pickup_time": estimated_pickup_time,
        "actual_duration": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ASSIGNMENTS_COLLECTION][record_id] = record
    
    # Update driver status
    driver["status"] = "busy"
    driver["updated_at"] = now
    
    return record

def get_assignments(store: dict[str, Any], status: str = None, driver_id: str = None,
                   booking_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get filtered assignments"""
    items = list(store[ASSIGNMENTS_COLLECTION].values())
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if driver_id:
        items = [item for item in items if item.get("driver_id") == driver_id]
    
    if booking_id:
        items = [item for item in items if item.get("booking_id") == booking_id]
    
    # Sort by assigned_at desc
    items.sort(key=lambda x: x.get("assigned_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"data": paginated, "total": total}

def get_assignment(store: dict[str, Any], assignment_id: str) -> Optional[dict]:
    """Get assignment by ID"""
    return store[ASSIGNMENTS_COLLECTION].get(assignment_id)

def update_assignment(store: dict[str, Any], assignment_id: str, data: AssignmentRequest) -> Optional[dict]:
    """Update assignment and calculate actual duration"""
    record = store[ASSIGNMENTS_COLLECTION].get(assignment_id)
    if not record:
        return None
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    # Calculate actual duration if both pickup_time and dropoff_time exist
    if record.get("pickup_time") and record.get("dropoff_time"):
        pickup_dt = record["pickup_time"]
        dropoff_dt = record["dropoff_time"]
        duration_minutes = int((dropoff_dt - pickup_dt).total_seconds() / 60)
        record["actual_duration"] = duration_minutes
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_assignment(store: dict[str, Any], assignment_id: str) -> bool:
    """Cancel assignment and update driver status"""
    if assignment_id not in store[ASSIGNMENTS_COLLECTION]:
        return False
    
    assignment = store[ASSIGNMENTS_COLLECTION][assignment_id]
    assignment["status"] = "cancelled"
    assignment["updated_at"] = datetime.utcnow()
    
    # Update driver status to available
    driver_id = assignment.get("driver_id")
    if driver_id and driver_id in store[DRIVERS_COLLECTION]:
        store[DRIVERS_COLLECTION][driver_id]["status"] = "available"
        store[DRIVERS_COLLECTION][driver_id]["updated_at"] = datetime.utcnow()
    
    return True

def get_dashboard_stats(store: dict[str, Any], period: str = "today") -> dict:
    """Get dashboard statistics for specified period"""
    now = datetime.utcnow()
    today = now.date()
    
    # Determine date range
    if period == "today":
        start_date = today
    elif period == "week":
        start_date = today - timedelta(days=7)
    else:  # month
        start_date = today - timedelta(days=30)
    
    start_datetime = datetime.combine(start_date, datetime.min.time())
    
    # Filter items by period
    bookings = [b for b in store[BOOKINGS_COLLECTION].values()
               if b.get("created_at", datetime.min) >= start_datetime]
    
    assignments = [a for a in store[ASSIGNMENTS_COLLECTION].values()
                  if a.get("created_at", datetime.min) >= start_datetime]
    
    # Calculate stats
    total_bookings = len(bookings)
    
    # Active drivers (currently available or busy)
    active_drivers = sum(1 for d in store[DRIVERS_COLLECTION].values()
                        if d.get("status") in ["available", "busy"])
    
    # Revenue from completed bookings
    completed_bookings = [b for b in bookings if b.get("status") == "completed"]
    revenue = sum(b.get("actual_fare", b.get("estimated_fare", 0)) for b in completed_bookings)
    
    # Completed trips
    completed_trips = len([a for a in assignments if a.get("status") == "completed"])
    
    # Average trip time
    completed_with_duration = [a for a in assignments 
                             if a.get("status") == "completed" and a.get("actual_duration")]
    avg_trip_time = (sum(a["actual_duration"] for a in completed_with_duration) / 
                    len(completed_with_duration)) if completed_with_duration else 0
    
    # Customer satisfaction (average driver rating)
    drivers_with_rating = [d for d in store[DRIVERS_COLLECTION].values() if d.get("rating", 0) > 0]
    customer_satisfaction = (sum(d["rating"] for d in drivers_with_rating) / 
                           len(drivers_with_rating)) if drivers_with_rating else 0
    
    return {
        "total_bookings": total_bookings,
        "active_drivers": active_drivers,
        "revenue": round(revenue, 2),
        "completed_trips": completed_trips,
        "avg_trip_time": round(avg_trip_time, 2),
        "customer_satisfaction": round(customer_satisfaction, 2)
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    store = get_store()
    
    # Only seed if collections are empty
    if (store[VEHICLES_COLLECTION] or store[DRIVERS_COLLECTION] or 
        store[BOOKINGS_COLLECTION] or store[ASSIGNMENTS_COLLECTION]):
        return
    
    # Create sample vehicles
    vehicles_data = [
        VehicleRequest(
            license_plate="ABC-123",
            make="Toyota",
            model="Camry",
            year=2020,
            vehicle_type="car",
            color="White",
            capacity=4,
            status="active"
        ),
        VehicleRequest(
            license_plate="XYZ-789",
            make="Ford",
            model="Transit",
            year=2019,
            vehicle_type="van",
            color="Blue",
            capacity=8,
            status="active"
        ),
        VehicleRequest(
            license_plate="DEF-456",
            make="Mercedes",
            model="Sprinter",
            year=2021,
            vehicle_type="truck",
            color="Silver",
            capacity=2,
            status="active"
        )
    ]
    
    vehicle_ids = []
    for vehicle_data in vehicles_data:
        vehicle = create_vehicle(store, vehicle_data)
        vehicle_ids.append(vehicle["id"])
    
    # Create sample drivers
    drivers_data = [
        DriverRequest(
            name="John Smith",
            phone="+1234567890",
            email="john@example.com",
            license_number="DL123456",
            vehicle_id=vehicle_ids[0],
            status="available",
            current_lat=40.7128,
            current_lng=-74.0060
        ),
        DriverRequest(
            name="Sarah Johnson",
            phone="+1234567891",
            email="sarah@example.com",
            license_number="DL789012",
            vehicle_id=vehicle_ids[1],
            status="busy",
            current_lat=40.7589,
            current_lng=-73.9851
        ),
        DriverRequest(
            name="Mike Wilson",
            phone="+1234567892",
            email="mike@example.com",
            license_number="DL345678",
            vehicle_id=vehicle_ids[2],
            status="available",
            current_lat=40.7505,
            current_lng=-73.9934
        )
    ]
    
    driver_ids = []
    for driver_data in drivers_data:
        driver = create_driver(store, driver_data)
        driver_ids.append(driver["id"])
    
    # Create sample bookings
    bookings_data = [
        BookingRequest(
            customer_name="Alice Brown",
            customer_phone="+1987654321",
            customer_email="alice@example.com",
            pickup_address="123 Main St, New York, NY",
            dropoff_address="456 Park Ave, New York, NY",
            pickup_lat=40.7128,
            pickup_lng=-74.0060,
            dropoff_lat=40.7589,
            dropoff_lng=-73.9851,
            scheduled_at=datetime.utcnow() + timedelta(hours=2),
            vehicle_type="car",
            notes="Please call when arrived"
        ),
        BookingRequest(
            customer_name="Bob Davis",
            customer_phone="+1987654322",
            pickup_address="789 Broadway, New York, NY",
            dropoff_address="321 5th Ave, New York, NY",
            pickup_lat=40.7505,
            pickup_lng=-73.9934,
            dropoff_lat=40.7614,
            dropoff_lng=-73.9776,
            vehicle_type="van",
            notes="Large furniture pickup"
        ),
        BookingRequest(
            customer_name="Carol White",
            customer_phone="+1987654323",
            customer_email="carol@example.com",
            pickup_address="555 Wall St, New York, NY",
            dropoff_address="888 Madison Ave, New York, NY",
            pickup_lat=40.7074,
            pickup_lng=-74.0113,
            dropoff_lat=40.7736,
            dropoff_lng=-73.9566,
            vehicle_type="car"
        )
    ]
    
    booking_ids = []
    for booking_data in bookings_data:
        booking = create_booking(store, booking_data)
        booking_ids.append(booking["id"])
    
    # Create sample assignments
    assignments_data = [
        AssignmentRequest(
            booking_id=booking_ids[0],
            driver_id=driver_ids[0],
            estimated_pickup_time=datetime.utcnow() + timedelta(minutes=30),
            estimated_duration=25,
            notes="Priority booking"
        ),
        AssignmentRequest(
            booking_id=booking_ids[1],
            driver_id=driver_ids[1],
            estimated_pickup_time=datetime.utcnow() + timedelta(hours=1),
            estimated_duration=45
        )
    ]
    
    for assignment_data in assignments_data:
        create_assignment(store, assignment_data)