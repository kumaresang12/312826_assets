import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import VehicleRequest, VehicleUpdate, DriverRequest, DriverUpdate, DeliveryRequest, DeliveryUpdate
from src.database import get_store

# Vehicle functions
_VEHICLES_COLLECTION = "vehicles"

def create_vehicle(store: dict[str, Any], data: VehicleRequest) -> dict:
    # Check uniqueness of VIN and license_plate
    for vehicle in store[_VEHICLES_COLLECTION].values():
        if vehicle["vin"] == data.vin:
            raise HTTPException(status_code=422, detail="VIN already exists")
        if vehicle["license_plate"] == data.license_plate:
            raise HTTPException(status_code=422, detail="License plate already exists")
    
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

def get_vehicles(store: dict[str, Any], search: str = None, vehicle_type: list[str] = None,
                status: list[str] = None, depot_id: str = None, sort_by: str = "created_at",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_VEHICLES_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("license_plate", "")).lower() or
            search_lower in str(i.get("make", "")).lower() or
            search_lower in str(i.get("model", "")).lower()
        )]

    # Filters
    if vehicle_type:
        items = [i for i in items if i.get("vehicle_type") in vehicle_type]
    if status:
        items = [i for i in items if i.get("status") in status]
    if depot_id:
        items = [i for i in items if i.get("depot_id") == depot_id]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_vehicle(store: dict[str, Any], vehicle_id: str, data: VehicleUpdate) -> Optional[dict]:
    record = store[_VEHICLES_COLLECTION].get(vehicle_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check uniqueness for updated fields
    if "vin" in update_data and update_data["vin"] != record["vin"]:
        for vid, vehicle in store[_VEHICLES_COLLECTION].items():
            if vid != vehicle_id and vehicle["vin"] == update_data["vin"]:
                raise HTTPException(status_code=422, detail="VIN already exists")
    
    if "license_plate" in update_data and update_data["license_plate"] != record["license_plate"]:
        for vid, vehicle in store[_VEHICLES_COLLECTION].items():
            if vid != vehicle_id and vehicle["license_plate"] == update_data["license_plate"]:
                raise HTTPException(status_code=422, detail="License plate already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_vehicle(store: dict[str, Any], vehicle_id: str) -> bool:
    if vehicle_id not in store[_VEHICLES_COLLECTION]:
        return False
    
    # Check if vehicle has active deliveries
    active_deliveries = [d for d in store["deliveries"].values() 
                        if d.get("vehicle_id") == vehicle_id and d.get("status") in ["assigned", "in_transit"]]
    
    if active_deliveries:
        # Soft delete - mark as inactive
        vehicle = store[_VEHICLES_COLLECTION][vehicle_id]
        vehicle["status"] = "inactive"
        vehicle["updated_at"] = datetime.utcnow()
    else:
        # Hard delete
        del store[_VEHICLES_COLLECTION][vehicle_id]
    
    return True

# Driver functions
_DRIVERS_COLLECTION = "drivers"

def create_driver(store: dict[str, Any], data: DriverRequest) -> dict:
    # Check uniqueness of employee_id and license_number
    for driver in store[_DRIVERS_COLLECTION].values():
        if driver["employee_id"] == data.employee_id:
            raise HTTPException(status_code=422, detail="Employee ID already exists")
        if driver["license_number"] == data.license_number:
            raise HTTPException(status_code=422, detail="License number already exists")
    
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

def get_drivers(store: dict[str, Any], search: str = None, status: list[str] = None,
               sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DRIVERS_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("employee_id", "")).lower() or
            search_lower in str(i.get("license_number", "")).lower()
        )]

    # Filters
    if status:
        items = [i for i in items if i.get("status") in status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_driver(store: dict[str, Any], driver_id: str, data: DriverUpdate) -> Optional[dict]:
    record = store[_DRIVERS_COLLECTION].get(driver_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check uniqueness for updated fields
    if "employee_id" in update_data and update_data["employee_id"] != record["employee_id"]:
        for did, driver in store[_DRIVERS_COLLECTION].items():
            if did != driver_id and driver["employee_id"] == update_data["employee_id"]:
                raise HTTPException(status_code=422, detail="Employee ID already exists")
    
    if "license_number" in update_data and update_data["license_number"] != record["license_number"]:
        for did, driver in store[_DRIVERS_COLLECTION].items():
            if did != driver_id and driver["license_number"] == update_data["license_number"]:
                raise HTTPException(status_code=422, detail="License number already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_driver(store: dict[str, Any], driver_id: str) -> bool:
    if driver_id not in store[_DRIVERS_COLLECTION]:
        return False
    
    # Check if driver has active deliveries
    active_deliveries = [d for d in store["deliveries"].values() 
                        if d.get("driver_id") == driver_id and d.get("status") in ["assigned", "in_transit"]]
    
    if active_deliveries:
        # Soft delete - mark as inactive
        driver = store[_DRIVERS_COLLECTION][driver_id]
        driver["status"] = "inactive"
        driver["updated_at"] = datetime.utcnow()
    else:
        # Hard delete
        del store[_DRIVERS_COLLECTION][driver_id]
    
    return True

# Delivery functions
_DELIVERIES_COLLECTION = "deliveries"

def _next_delivery_number(store: dict[str, Any]) -> str:
    count = len(store[_DELIVERIES_COLLECTION])
    return f"DEL-{count + 1:03d}"

def create_delivery(store: dict[str, Any], data: DeliveryRequest) -> dict:
    # Validate driver_id and vehicle_id if provided
    if data.driver_id and data.driver_id not in store[_DRIVERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Driver not found")
    if data.vehicle_id and data.vehicle_id not in store[_VEHICLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "delivery_number": _next_delivery_number(store),
        **data.model_dump(),
        "delivered_at": None,
        "proof_of_delivery_url": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DELIVERIES_COLLECTION][record_id] = record
    return record

def get_delivery(store: dict[str, Any], delivery_id: str) -> Optional[dict]:
    return store[_DELIVERIES_COLLECTION].get(delivery_id)

def get_deliveries(store: dict[str, Any], search: str = None, status: list[str] = None,
                  driver_id: str = None, vehicle_id: str = None, delivery_date: str = None,
                  sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DELIVERIES_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("delivery_number", "")).lower() or
            search_lower in str(i.get("customer_name", "")).lower()
        )]

    # Filters
    if status:
        items = [i for i in items if i.get("status") in status]
    if driver_id:
        items = [i for i in items if i.get("driver_id") == driver_id]
    if vehicle_id:
        items = [i for i in items if i.get("vehicle_id") == vehicle_id]
    if delivery_date:
        items = [i for i in items if str(i.get("delivery_date", "")).startswith(delivery_date)]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_delivery(store: dict[str, Any], delivery_id: str, data: DeliveryUpdate) -> Optional[dict]:
    record = store[_DELIVERIES_COLLECTION].get(delivery_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate driver_id and vehicle_id if changed
    if "driver_id" in update_data and update_data["driver_id"] and update_data["driver_id"] not in store[_DRIVERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Driver not found")
    if "vehicle_id" in update_data and update_data["vehicle_id"] and update_data["vehicle_id"] not in store[_VEHICLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    # Auto-set delivered_at when status changes to 'delivered'
    if "status" in update_data and update_data["status"] == "delivered" and record.get("status") != "delivered":
        update_data["delivered_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_delivery(store: dict[str, Any], delivery_id: str) -> bool:
    record = store[_DELIVERIES_COLLECTION].get(delivery_id)
    if not record:
        return False
    
    # Prevent deletion if status is 'in_transit' or 'delivered'
    if record.get("status") in ["in_transit", "delivered"]:
        raise HTTPException(status_code=422, detail="Cannot delete delivery in transit or delivered")
    
    del store[_DELIVERIES_COLLECTION][delivery_id]
    return True

# Tracking functions
_TRACKING_COLLECTION = "tracking_data"

def get_tracking_data(store: dict[str, Any], vehicle_id: str = None, driver_id: str = None,
                     delivery_id: str = None, from_time: str = None, to_time: str = None) -> dict:
    items = list(store[_TRACKING_COLLECTION].values())

    # Filters
    if vehicle_id:
        items = [i for i in items if i.get("vehicle_id") == vehicle_id]
    if driver_id:
        items = [i for i in items if i.get("driver_id") == driver_id]
    if delivery_id:
        items = [i for i in items if i.get("delivery_id") == delivery_id]
    if from_time:
        items = [i for i in items if str(i.get("timestamp", "")) >= from_time]
    if to_time:
        items = [i for i in items if str(i.get("timestamp", "")) <= to_time]

    # Sort by timestamp desc
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)

    return {"items": items}

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed vehicles
    if not store[_VEHICLES_COLLECTION]:
        sample_depots = [str(uuid.uuid4()) for _ in range(3)]
        
        vehicles_data = [
            VehicleRequest(
                license_plate="ABC-123",
                vehicle_type="van",
                vin="1HGCM82633A123456",
                make="Honda",
                model="Pilot",
                year=2020,
                capacity_kg=1500.0,
                fuel_type="gasoline",
                status="active",
                depot_id=sample_depots[0],
                notes="Primary delivery van"
            ),
            VehicleRequest(
                license_plate="DEF-456",
                vehicle_type="truck",
                vin="2T1BR32E17C123456",
                make="Ford",
                model="Transit",
                year=2019,
                capacity_kg=3000.0,
                fuel_type="diesel",
                status="active",
                depot_id=sample_depots[1],
                notes="Heavy cargo truck"
            ),
            VehicleRequest(
                license_plate="GHI-789",
                vehicle_type="motorcycle",
                vin="JH2RC50M5JM123456",
                make="Yamaha",
                model="MT-07",
                year=2021,
                capacity_kg=50.0,
                fuel_type="gasoline",
                status="maintenance",
                depot_id=sample_depots[0],
                notes="Express delivery bike"
            ),
            VehicleRequest(
                license_plate="JKL-012",
                vehicle_type="van",
                vin="WVWZZZ3CXBE123456",
                make="Volkswagen",
                model="Crafter",
                year=2022,
                capacity_kg=2000.0,
                fuel_type="electric",
                status="active",
                depot_id=sample_depots[2],
                notes="Electric van for city deliveries"
            )
        ]
        
        for vehicle_data in vehicles_data:
            create_vehicle(store, vehicle_data)
    
    # Seed drivers
    if not store[_DRIVERS_COLLECTION]:
        today = date.today()
        
        drivers_data = [
            DriverRequest(
                name="John Smith",
                employee_id="EMP001",
                license_number="DL123456789",
                license_expiry=today + timedelta(days=365),
                phone="+1234567890",
                email="john.smith@company.com",
                status="on_shift",
                hire_date=today - timedelta(days=730),
                notes="Experienced driver, 5+ years"
            ),
            DriverRequest(
                name="Maria Garcia",
                employee_id="EMP002",
                license_number="DL987654321",
                license_expiry=today + timedelta(days=180),
                phone="+1987654321",
                email="maria.garcia@company.com",
                status="active",
                hire_date=today - timedelta(days=365),
                notes="Specializes in fragile goods"
            ),
            DriverRequest(
                name="David Johnson",
                employee_id="EMP003",
                license_number="DL456789123",
                license_expiry=today + timedelta(days=90),
                phone="+1456789123",
                email="david.johnson@company.com",
                status="off_shift",
                hire_date=today - timedelta(days=1095),
                notes="Motorcycle courier"
            ),
            DriverRequest(
                name="Sarah Wilson",
                employee_id="EMP004",
                license_number="DL789123456",
                license_expiry=today + timedelta(days=270),
                phone="+1789123456",
                email="sarah.wilson@company.com",
                status="on_shift",
                hire_date=today - timedelta(days=500),
                notes="Long-distance specialist"
            )
        ]
        
        for driver_data in drivers_data:
            create_driver(store, driver_data)
    
    # Seed deliveries
    if not store[_DELIVERIES_COLLECTION]:
        vehicle_ids = list(store[_VEHICLES_COLLECTION].keys())
        driver_ids = list(store[_DRIVERS_COLLECTION].keys())
        today = date.today()
        
        deliveries_data = [
            DeliveryRequest(
                customer_name="Acme Corporation",
                customer_phone="+1555123456",
                delivery_address="123 Business Blvd",
                delivery_city="New York",
                delivery_postal_code="10001",
                delivery_date=today + timedelta(days=1),
                time_window_start="09:00",
                time_window_end="17:00",
                package_count=5,
                weight_kg=25.5,
                special_instructions="Fragile electronics - handle with care",
                driver_id=driver_ids[0] if driver_ids else None,
                vehicle_id=vehicle_ids[0] if vehicle_ids else None,
                status="assigned"
            ),
            DeliveryRequest(
                customer_name="Downtown Cafe",
                customer_phone="+1555234567",
                delivery_address="456 Main Street",
                delivery_city="Brooklyn",
                delivery_postal_code="11201",
                delivery_date=today,
                time_window_start="06:00",
                time_window_end="10:00",
                package_count=2,
                weight_kg=15.0,
                special_instructions="Fresh food delivery - keep refrigerated",
                driver_id=driver_ids[1] if driver_ids else None,
                vehicle_id=vehicle_ids[1] if vehicle_ids else None,
                status="in_transit"
            ),
            DeliveryRequest(
                customer_name="Tech Solutions Ltd",
                customer_phone="+1555345678",
                delivery_address="789 Innovation Drive",
                delivery_city="Manhattan",
                delivery_postal_code="10012",
                delivery_date=today - timedelta(days=1),
                time_window_start="14:00",
                time_window_end="18:00",
                package_count=1,
                weight_kg=5.2,
                special_instructions="Requires signature",
                driver_id=driver_ids[2] if driver_ids else None,
                vehicle_id=vehicle_ids[2] if vehicle_ids else None,
                status="delivered"
            ),
            DeliveryRequest(
                customer_name="Fashion Boutique",
                customer_phone="+1555456789",
                delivery_address="321 Style Avenue",
                delivery_city="Queens",
                delivery_postal_code="11375",
                delivery_date=today + timedelta(days=3),
                time_window_start="10:00",
                time_window_end="16:00",
                package_count=8,
                weight_kg=12.8,
                special_instructions="Multiple packages - check count",
                status="pending"
            )
        ]
        
        for delivery_data in deliveries_data:
            create_delivery(store, delivery_data)
    
    # Seed tracking data
    if not store[_TRACKING_COLLECTION]:
        vehicle_ids = list(store[_VEHICLES_COLLECTION].keys())
        driver_ids = list(store[_DRIVERS_COLLECTION].keys())
        delivery_ids = list(store[_DELIVERIES_COLLECTION].keys())
        
        if vehicle_ids and driver_ids:
            now = datetime.utcnow()
            
            # Create sample tracking points
            tracking_points = [
                {
                    "id": str(uuid.uuid4()),
                    "vehicle_id": vehicle_ids[0],
                    "driver_id": driver_ids[0],
                    "delivery_id": delivery_ids[0] if delivery_ids else None,
                    "latitude": 40.7589,
                    "longitude": -73.9851,
                    "speed_kmh": 45.5,
                    "heading": 90,
                    "timestamp": now - timedelta(minutes=5)
                },
                {
                    "id": str(uuid.uuid4()),
                    "vehicle_id": vehicle_ids[1],
                    "driver_id": driver_ids[1],
                    "delivery_id": delivery_ids[1] if len(delivery_ids) > 1 else None,
                    "latitude": 40.6892,
                    "longitude": -74.0445,
                    "speed_kmh": 30.2,
                    "heading": 180,
                    "timestamp": now - timedelta(minutes=2)
                },
                {
                    "id": str(uuid.uuid4()),
                    "vehicle_id": vehicle_ids[0],
                    "driver_id": driver_ids[0],
                    "delivery_id": delivery_ids[0] if delivery_ids else None,
                    "latitude": 40.7614,
                    "longitude": -73.9776,
                    "speed_kmh": 0.0,
                    "heading": 90,
                    "timestamp": now
                }
            ]
            
            for point in tracking_points:
                store[_TRACKING_COLLECTION][point["id"]] = point