import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    RouteCreateRequest, RouteUpdateRequest,
    VehicleCreateRequest, VehicleUpdateRequest,
    DriverCreateRequest, DriverUpdateRequest,
    BookingCreateRequest, BookingUpdateRequest
)
from src.database import get_store

# Route functions
_ROUTES_COLLECTION = "routes"

def create_route(store: dict[str, Any], data: RouteCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_ROUTES_COLLECTION][record_id] = record
    return record

def get_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    return store[_ROUTES_COLLECTION].get(route_id)

def get_routes(store: dict[str, Any], route_type: str = None, status: str = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ROUTES_COLLECTION].values())
    
    # Filter by route_type
    if route_type:
        items = [i for i in items if i.get("route_type") == route_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "routes": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_route(store: dict[str, Any], route_id: str, data: RouteUpdateRequest) -> Optional[dict]:
    record = store[_ROUTES_COLLECTION].get(route_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_route(store: dict[str, Any], route_id: str) -> bool:
    if route_id not in store[_ROUTES_COLLECTION]:
        return False
    # Check for active trips before deletion
    active_trips = [trip for trip in store["trips"].values() 
                   if trip.get("route_id") == route_id and trip.get("status") in ["scheduled", "in_progress"]]
    if active_trips:
        # Soft delete by setting status to inactive
        store[_ROUTES_COLLECTION][route_id]["status"] = "inactive"
        store[_ROUTES_COLLECTION][route_id]["updated_at"] = datetime.utcnow()
    else:
        del store[_ROUTES_COLLECTION][route_id]
    return True

# Vehicle functions
_VEHICLES_COLLECTION = "vehicles"

def create_vehicle(store: dict[str, Any], data: VehicleCreateRequest) -> dict:
    # Check license plate uniqueness
    existing = [v for v in store[_VEHICLES_COLLECTION].values() 
               if v.get("license_plate") == data.license_plate]
    if existing:
        raise ValueError("License plate already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_VEHICLES_COLLECTION][record_id] = record
    return record

def get_vehicle(store: dict[str, Any], vehicle_id: str) -> Optional[dict]:
    return store[_VEHICLES_COLLECTION].get(vehicle_id)

def get_vehicles(store: dict[str, Any], vehicle_type: str = None, status: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_VEHICLES_COLLECTION].values())
    
    # Filter by vehicle_type
    if vehicle_type:
        items = [i for i in items if i.get("vehicle_type") == vehicle_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by license_plate
    items.sort(key=lambda i: i.get("license_plate", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "vehicles": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_vehicle(store: dict[str, Any], vehicle_id: str, data: VehicleUpdateRequest) -> Optional[dict]:
    record = store[_VEHICLES_COLLECTION].get(vehicle_id)
    if not record:
        return None
    
    # Check license plate uniqueness if being updated
    update_data = data.model_dump(exclude_unset=True)
    if "license_plate" in update_data:
        existing = [v for v in store[_VEHICLES_COLLECTION].values() 
                   if v.get("license_plate") == update_data["license_plate"] and v.get("id") != vehicle_id]
        if existing:
            raise ValueError("License plate already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_vehicle(store: dict[str, Any], vehicle_id: str) -> bool:
    if vehicle_id not in store[_VEHICLES_COLLECTION]:
        return False
    # Check for active trip assignments
    active_trips = [trip for trip in store["trips"].values() 
                   if trip.get("vehicle_id") == vehicle_id and trip.get("status") in ["scheduled", "in_progress"]]
    if active_trips:
        # Set status to out_of_service
        store[_VEHICLES_COLLECTION][vehicle_id]["status"] = "out_of_service"
        store[_VEHICLES_COLLECTION][vehicle_id]["updated_at"] = datetime.utcnow()
    else:
        del store[_VEHICLES_COLLECTION][vehicle_id]
    return True

# Driver functions
_DRIVERS_COLLECTION = "drivers"

def create_driver(store: dict[str, Any], data: DriverCreateRequest) -> dict:
    # Check email and license_number uniqueness
    existing_email = [d for d in store[_DRIVERS_COLLECTION].values() 
                     if d.get("email") == data.email]
    if existing_email:
        raise ValueError("Email already exists")
    
    existing_license = [d for d in store[_DRIVERS_COLLECTION].values() 
                       if d.get("license_number") == data.license_number]
    if existing_license:
        raise ValueError("License number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_DRIVERS_COLLECTION][record_id] = record
    return record

def get_driver(store: dict[str, Any], driver_id: str) -> Optional[dict]:
    return store[_DRIVERS_COLLECTION].get(driver_id)

def get_drivers(store: dict[str, Any], status: str = None, available_only: bool = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DRIVERS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter available_only (active status drivers)
    if available_only:
        items = [i for i in items if i.get("status") == "active"]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "drivers": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_driver(store: dict[str, Any], driver_id: str, data: DriverUpdateRequest) -> Optional[dict]:
    record = store[_DRIVERS_COLLECTION].get(driver_id)
    if not record:
        return None
    
    # Check email and license uniqueness if being updated
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        existing = [d for d in store[_DRIVERS_COLLECTION].values() 
                   if d.get("email") == update_data["email"] and d.get("id") != driver_id]
        if existing:
            raise ValueError("Email already exists")
    
    if "license_number" in update_data:
        existing = [d for d in store[_DRIVERS_COLLECTION].values() 
                   if d.get("license_number") == update_data["license_number"] and d.get("id") != driver_id]
        if existing:
            raise ValueError("License number already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_driver(store: dict[str, Any], driver_id: str) -> bool:
    if driver_id not in store[_DRIVERS_COLLECTION]:
        return False
    # Check for active trip assignments
    active_trips = [trip for trip in store["trips"].values() 
                   if trip.get("driver_id") == driver_id and trip.get("status") in ["scheduled", "in_progress"]]
    if active_trips:
        # Set status to inactive
        store[_DRIVERS_COLLECTION][driver_id]["status"] = "inactive"
        store[_DRIVERS_COLLECTION][driver_id]["updated_at"] = datetime.utcnow()
    else:
        del store[_DRIVERS_COLLECTION][driver_id]
    return True

# Booking functions
_BOOKINGS_COLLECTION = "bookings"

def _next_booking_number(store: dict[str, Any]) -> str:
    count = len(store[_BOOKINGS_COLLECTION])
    return f"BOOK-{count + 1:03d}"

def create_booking(store: dict[str, Any], data: BookingCreateRequest) -> dict:
    # Verify route_id exists
    if data.route_id not in store[_ROUTES_COLLECTION]:
        raise ValueError("Route not found")
    
    # Validate trip_date is future
    if data.trip_date <= date.today():
        raise ValueError("Trip date must be in the future")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    booking_number = _next_booking_number(store)
    route = store[_ROUTES_COLLECTION][data.route_id]
    
    record = {
        "id": record_id,
        "booking_number": booking_number,
        **data.model_dump(),
        "route_name": route.get("name", ""),
        "status": "confirmed",
        "created_at": now,
        "updated_at": now,
    }
    store[_BOOKINGS_COLLECTION][record_id] = record
    return record

def get_booking(store: dict[str, Any], booking_id: str) -> Optional[dict]:
    booking = store[_BOOKINGS_COLLECTION].get(booking_id)
    if booking:
        # Populate route_name
        route = store[_ROUTES_COLLECTION].get(booking["route_id"])
        if route:
            booking["route_name"] = route.get("name", "")
    return booking

def get_bookings(store: dict[str, Any], status: str = None, passenger_email: str = None,
                route_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_BOOKINGS_COLLECTION].values())
    
    # Populate route_name for all bookings
    for booking in items:
        route = store[_ROUTES_COLLECTION].get(booking["route_id"])
        if route:
            booking["route_name"] = route.get("name", "")
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by passenger_email
    if passenger_email:
        items = [i for i in items if passenger_email.lower() in i.get("passenger_email", "").lower()]
    
    # Filter by route_id
    if route_id:
        items = [i for i in items if i.get("route_id") == route_id]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "bookings": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_booking(store: dict[str, Any], booking_id: str, data: BookingUpdateRequest) -> Optional[dict]:
    record = store[_BOOKINGS_COLLECTION].get(booking_id)
    if not record:
        return None
    
    # Validate route_id if changed
    update_data = data.model_dump(exclude_unset=True)
    if "route_id" in update_data:
        if update_data["route_id"] not in store[_ROUTES_COLLECTION]:
            raise ValueError("Route not found")
        # Update route_name
        route = store[_ROUTES_COLLECTION][update_data["route_id"]]
        record["route_name"] = route.get("name", "")
    
    for field, value in update_data.items():
        if field != "route_id" or field == "route_id":  # Always update route_id if provided
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def cancel_booking(store: dict[str, Any], booking_id: str) -> bool:
    if booking_id not in store[_BOOKINGS_COLLECTION]:
        return False
    store[_BOOKINGS_COLLECTION][booking_id]["status"] = "cancelled"
    store[_BOOKINGS_COLLECTION][booking_id]["updated_at"] = datetime.utcnow()
    return True

# Trip functions
_TRIPS_COLLECTION = "trips"

def _next_trip_number(store: dict[str, Any]) -> str:
    count = len(store[_TRIPS_COLLECTION])
    return f"TRIP-{count + 1:03d}"

def get_trips(store: dict[str, Any], status: str = None, route_id: str = None,
             vehicle_id: str = None, driver_id: str = None, date: str = None,
             page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TRIPS_COLLECTION].values())
    
    # Populate foreign key names and passenger_count
    for trip in items:
        # Route name
        route = store[_ROUTES_COLLECTION].get(trip["route_id"])
        if route:
            trip["route_name"] = route.get("name", "")
        
        # Vehicle license plate
        vehicle = store[_VEHICLES_COLLECTION].get(trip["vehicle_id"])
        if vehicle:
            trip["vehicle_license_plate"] = vehicle.get("license_plate", "")
        
        # Driver name
        driver = store[_DRIVERS_COLLECTION].get(trip["driver_id"])
        if driver:
            trip["driver_name"] = f"{driver.get('first_name', '')} {driver.get('last_name', '')}".strip()
        
        # Passenger count (count confirmed bookings for this route/date)
        trip_date = trip.get("scheduled_departure")
        if trip_date:
            trip_date_only = trip_date.date() if hasattr(trip_date, 'date') else trip_date
            confirmed_bookings = [
                b for b in store[_BOOKINGS_COLLECTION].values()
                if (b.get("route_id") == trip["route_id"] and 
                    b.get("trip_date") == trip_date_only and 
                    b.get("status") == "confirmed")
            ]
            trip["passenger_count"] = sum(b.get("passenger_count", 0) for b in confirmed_bookings)
        else:
            trip["passenger_count"] = 0
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by route_id
    if route_id:
        items = [i for i in items if i.get("route_id") == route_id]
    
    # Filter by vehicle_id
    if vehicle_id:
        items = [i for i in items if i.get("vehicle_id") == vehicle_id]
    
    # Filter by driver_id
    if driver_id:
        items = [i for i in items if i.get("driver_id") == driver_id]
    
    # Filter by date
    if date:
        try:
            filter_date = datetime.fromisoformat(date).date()
            items = [i for i in items if i.get("scheduled_departure") and 
                    i.get("scheduled_departure").date() == filter_date]
        except (ValueError, AttributeError):
            pass  # Invalid date format, skip filtering
    
    # Sort by scheduled_departure
    items.sort(key=lambda i: i.get("scheduled_departure", datetime.min))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "trips": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_trip(store: dict[str, Any], trip_id: str) -> Optional[dict]:
    trip = store[_TRIPS_COLLECTION].get(trip_id)
    if not trip:
        return None
    
    # Populate foreign key names and passenger_count
    route = store[_ROUTES_COLLECTION].get(trip["route_id"])
    if route:
        trip["route_name"] = route.get("name", "")
    
    vehicle = store[_VEHICLES_COLLECTION].get(trip["vehicle_id"])
    if vehicle:
        trip["vehicle_license_plate"] = vehicle.get("license_plate", "")
    
    driver = store[_DRIVERS_COLLECTION].get(trip["driver_id"])
    if driver:
        trip["driver_name"] = f"{driver.get('first_name', '')} {driver.get('last_name', '')}".strip()
    
    # Passenger count
    trip_date = trip.get("scheduled_departure")
    if trip_date:
        trip_date_only = trip_date.date() if hasattr(trip_date, 'date') else trip_date
        confirmed_bookings = [
            b for b in store[_BOOKINGS_COLLECTION].values()
            if (b.get("route_id") == trip["route_id"] and 
                b.get("trip_date") == trip_date_only and 
                b.get("status") == "confirmed")
        ]
        trip["passenger_count"] = sum(b.get("passenger_count", 0) for b in confirmed_bookings)
    else:
        trip["passenger_count"] = 0
    
    return trip

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed routes
    if not store[_ROUTES_COLLECTION]:
        routes_data = [
            {
                "name": "Downtown Express",
                "route_type": "express",
                "origin": "Central Station",
                "destination": "Business District",
                "description": "Direct express service to downtown business area",
                "distance_km": Decimal("12.5"),
                "estimated_duration_minutes": 25,
                "status": "active"
            },
            {
                "name": "University Loop",
                "route_type": "circular",
                "origin": "Main Campus",
                "destination": "Main Campus",
                "description": "Circular route serving university campus and nearby dormitories",
                "distance_km": Decimal("8.2"),
                "estimated_duration_minutes": 20,
                "status": "active"
            },
            {
                "name": "Airport Shuttle",
                "route_type": "fixed",
                "origin": "City Center",
                "destination": "Regional Airport",
                "description": "Regular shuttle service to regional airport",
                "distance_km": Decimal("28.7"),
                "estimated_duration_minutes": 45,
                "status": "active"
            },
            {
                "name": "Flexible Community Service",
                "route_type": "flexible",
                "origin": "Various Pickup Points",
                "destination": "Medical Center",
                "description": "On-demand service for medical appointments",
                "distance_km": Decimal("15.0"),
                "estimated_duration_minutes": 35,
                "status": "active"
            }
        ]
        
        for route_data in routes_data:
            from src.schemas import RouteCreateRequest
            route_req = RouteCreateRequest(**route_data)
            create_route(store, route_req)
    
    # Seed vehicles
    if not store[_VEHICLES_COLLECTION]:
        vehicles_data = [
            {
                "license_plate": "BUS001",
                "vehicle_type": "bus",
                "capacity": 40,
                "make": "Mercedes",
                "model": "Citaro",
                "year": 2020,
                "vin": "WDB9305321A123456",
                "accessibility_features": True,
                "gps_enabled": True,
                "status": "active"
            },
            {
                "license_plate": "VAN002",
                "vehicle_type": "shuttle_van",
                "capacity": 12,
                "make": "Ford",
                "model": "Transit",
                "year": 2021,
                "vin": "1FTBW2XM5MKA12345",
                "accessibility_features": False,
                "gps_enabled": True,
                "status": "active"
            },
            {
                "license_plate": "MIN003",
                "vehicle_type": "minibus",
                "capacity": 25,
                "make": "Iveco",
                "model": "Daily Minibus",
                "year": 2019,
                "vin": "ZCFC35A200S123456",
                "accessibility_features": True,
                "gps_enabled": True,
                "status": "active"
            },
            {
                "license_plate": "ACC004",
                "vehicle_type": "accessible_shuttle",
                "capacity": 8,
                "make": "Toyota",
                "model": "Hiace Accessible",
                "year": 2022,
                "vin": "JTFHZ3CW0N1234567",
                "accessibility_features": True,
                "gps_enabled": True,
                "status": "active"
            }
        ]
        
        for vehicle_data in vehicles_data:
            from src.schemas import VehicleCreateRequest
            vehicle_req = VehicleCreateRequest(**vehicle_data)
            create_vehicle(store, vehicle_req)
    
    # Seed drivers
    if not store[_DRIVERS_COLLECTION]:
        drivers_data = [
            {
                "first_name": "James",
                "last_name": "Wilson",
                "license_number": "D1234567",
                "license_class": "CDL-B",
                "license_expiry": date.today() + timedelta(days=365),
                "phone": "+1-555-0101",
                "email": "james.wilson@shuttleservice.com",
                "hire_date": date.today() - timedelta(days=730),
                "status": "active"
            },
            {
                "first_name": "Maria",
                "last_name": "Garcia",
                "license_number": "D2345678",
                "license_class": "CDL-B", 
                "license_expiry": date.today() + timedelta(days=540),
                "phone": "+1-555-0102",
                "email": "maria.garcia@shuttleservice.com",
                "hire_date": date.today() - timedelta(days=450),
                "status": "active"
            },
            {
                "first_name": "Robert",
                "last_name": "Chen",
                "license_number": "D3456789",
                "license_class": "CDL-A",
                "license_expiry": date.today() + timedelta(days=200),
                "phone": "+1-555-0103", 
                "email": "robert.chen@shuttleservice.com",
                "hire_date": date.today() - timedelta(days=180),
                "status": "active"
            },
            {
                "first_name": "Sarah",
                "last_name": "Johnson",
                "license_number": "D4567890",
                "license_class": "CDL-B",
                "license_expiry": date.today() + timedelta(days=800),
                "phone": "+1-555-0104",
                "email": "sarah.johnson@shuttleservice.com", 
                "hire_date": date.today() - timedelta(days=1200),
                "status": "active"
            }
        ]
        
        for driver_data in drivers_data:
            from src.schemas import DriverCreateRequest
            driver_req = DriverCreateRequest(**driver_data)
            create_driver(store, driver_req)
    
    # Seed bookings
    if not store[_BOOKINGS_COLLECTION]:
        route_ids = list(store[_ROUTES_COLLECTION].keys())
        if route_ids:
            bookings_data = [
                {
                    "route_id": route_ids[0],
                    "trip_date": date.today() + timedelta(days=3),
                    "passenger_name": "Alice Smith",
                    "passenger_email": "alice.smith@email.com",
                    "passenger_phone": "+1-555-2001",
                    "passenger_count": 1,
                    "accessibility_required": False,
                    "pickup_location": "Main Terminal",
                    "dropoff_location": "Financial District",
                    "special_requests": None
                },
                {
                    "route_id": route_ids[1],
                    "trip_date": date.today() + timedelta(days=5),
                    "passenger_name": "Bob Johnson",
                    "passenger_email": "bob.johnson@university.edu",
                    "passenger_phone": None,
                    "passenger_count": 2,
                    "accessibility_required": False,
                    "pickup_location": "North Campus",
                    "dropoff_location": "Student Center",
                    "special_requests": "Student group booking"
                },
                {
                    "route_id": route_ids[2],
                    "trip_date": date.today() + timedelta(days=7),
                    "passenger_name": "Carol Williams",
                    "passenger_email": "carol.williams@email.com",
                    "passenger_phone": "+1-555-2003",
                    "passenger_count": 1,
                    "accessibility_required": True,
                    "pickup_location": "Hotel Downtown",
                    "dropoff_location": "Terminal B",
                    "special_requests": "Wheelchair accessible vehicle required"
                }
            ]
            
            for booking_data in bookings_data:
                from src.schemas import BookingCreateRequest
                booking_req = BookingCreateRequest(**booking_data)
                create_booking(store, booking_req)
    
    # Seed trips
    if not store[_TRIPS_COLLECTION]:
        route_ids = list(store[_ROUTES_COLLECTION].keys())
        vehicle_ids = list(store[_VEHICLES_COLLECTION].keys())
        driver_ids = list(store[_DRIVERS_COLLECTION].keys())
        
        if route_ids and vehicle_ids and driver_ids:
            trips_data = [
                {
                    "trip_number": _next_trip_number(store),
                    "route_id": route_ids[0],
                    "vehicle_id": vehicle_ids[0],
                    "driver_id": driver_ids[0],
                    "scheduled_departure": datetime.now() + timedelta(days=3, hours=8),
                    "estimated_arrival": datetime.now() + timedelta(days=3, hours=8, minutes=25),
                    "current_latitude": Decimal("40.7128"),
                    "current_longitude": Decimal("-74.0060"),
                    "status": "scheduled"
                },
                {
                    "trip_number": _next_trip_number(store),
                    "route_id": route_ids[1], 
                    "vehicle_id": vehicle_ids[1],
                    "driver_id": driver_ids[1],
                    "scheduled_departure": datetime.now() + timedelta(days=5, hours=14),
                    "estimated_arrival": datetime.now() + timedelta(days=5, hours=14, minutes=20),
                    "current_latitude": None,
                    "current_longitude": None,
                    "status": "scheduled"
                },
                {
                    "trip_number": _next_trip_number(store),
                    "route_id": route_ids[2],
                    "vehicle_id": vehicle_ids[2], 
                    "driver_id": driver_ids[2],
                    "scheduled_departure": datetime.now() + timedelta(days=7, hours=10),
                    "estimated_arrival": datetime.now() + timedelta(days=7, hours=10, minutes=45),
                    "current_latitude": None,
                    "current_longitude": None,
                    "status": "scheduled"
                }
            ]
            
            for trip_data in trips_data:
                record_id = str(uuid.uuid4())
                now = datetime.utcnow()
                record = {
                    "id": record_id,
                    **trip_data,
                    "created_at": now,
                    "updated_at": now,
                }
                store[_TRIPS_COLLECTION][record_id] = record