import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    VehicleRequest, VehicleUpdate,
    DriverRequest, DriverUpdate, 
    RouteRequest, RouteUpdate,
    MaintenanceRequest, MaintenanceUpdate
)
from src.database import get_store

# Vehicle functions
def create_vehicle(store: dict[str, Any], data: VehicleRequest) -> dict:
    # Check for duplicate license plate
    vehicles = store["vehicles"]
    for vehicle in vehicles.values():
        if vehicle["license_plate"] == data.license_plate:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="License plate already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["vehicles"][record_id] = record
    return record

def get_vehicles(store: dict[str, Any], status: str = None, vehicle_type: str = None, 
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["vehicles"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("license_plate", "")).lower() or
            search_lower in str(i.get("make", "")).lower() or
            search_lower in str(i.get("model", "")).lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if vehicle_type:
        items = [i for i in items if i.get("vehicle_type") == vehicle_type]
    
    items.sort(key=lambda i: i.get("license_plate", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "vehicles": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_vehicle(store: dict[str, Any], vehicle_id: str) -> Optional[dict]:
    return store["vehicles"].get(vehicle_id)

def update_vehicle(store: dict[str, Any], vehicle_id: str, data: VehicleRequest) -> Optional[dict]:
    record = store["vehicles"].get(vehicle_id)
    if not record:
        return None
    
    # Check for duplicate license plate if changing it
    if data.license_plate != record["license_plate"]:
        for vid, vehicle in store["vehicles"].items():
            if vid != vehicle_id and vehicle["license_plate"] == data.license_plate:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="License plate already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_vehicle(store: dict[str, Any], vehicle_id: str) -> bool:
    if vehicle_id not in store["vehicles"]:
        return False
    
    # Check for active routes
    for route in store["routes"].values():
        if route["vehicle_id"] == vehicle_id and route["status"] in ["planned", "active"]:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Cannot delete vehicle with active routes")
    
    # Soft delete by setting status to inactive
    vehicle = store["vehicles"][vehicle_id]
    vehicle["status"] = "inactive"
    vehicle["updated_at"] = datetime.utcnow()
    return True

# Driver functions
def create_driver(store: dict[str, Any], data: DriverRequest) -> dict:
    # Check for duplicate license number and email
    drivers = store["drivers"]
    for driver in drivers.values():
        if driver["license_number"] == data.license_number:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="License number already exists")
        if driver["email"] == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["drivers"][record_id] = record
    return record

def get_drivers(store: dict[str, Any], status: str = None, license_class: str = None,
               search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["drivers"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if license_class:
        items = [i for i in items if i.get("license_class") == license_class]
    
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "drivers": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_driver(store: dict[str, Any], driver_id: str) -> Optional[dict]:
    return store["drivers"].get(driver_id)

def update_driver(store: dict[str, Any], driver_id: str, data: DriverRequest) -> Optional[dict]:
    record = store["drivers"].get(driver_id)
    if not record:
        return None
    
    # Check for duplicates if changing license number or email
    for did, driver in store["drivers"].items():
        if did != driver_id:
            if data.license_number == driver["license_number"]:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="License number already exists")
            if data.email == driver["email"]:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_driver(store: dict[str, Any], driver_id: str) -> bool:
    if driver_id not in store["drivers"]:
        return False
    
    # Check for active routes
    for route in store["routes"].values():
        if route["driver_id"] == driver_id and route["status"] in ["planned", "active"]:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Cannot delete driver with active routes")
    
    # Soft delete by setting status to inactive
    driver = store["drivers"][driver_id]
    driver["status"] = "inactive"
    driver["updated_at"] = datetime.utcnow()
    return True

# Route functions
def create_route(store: dict[str, Any], data: RouteRequest) -> dict:
    # Validate driver exists
    if data.driver_id not in store["drivers"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Driver not found")
    
    # Validate vehicle exists  
    if data.vehicle_id not in store["vehicles"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    # Check driver availability
    driver = store["drivers"][data.driver_id]
    if driver["status"] != "available":
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Driver is not available")
    
    # Check vehicle availability
    vehicle = store["vehicles"][data.vehicle_id]
    if vehicle["status"] != "active":
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Vehicle is not active")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_start": None,
        "actual_duration_minutes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["routes"][record_id] = record
    return record

def get_routes(store: dict[str, Any], status: str = None, driver_id: str = None,
              vehicle_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["routes"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if driver_id:
        items = [i for i in items if i.get("driver_id") == driver_id]
    
    if vehicle_id:
        items = [i for i in items if i.get("vehicle_id") == vehicle_id]
    
    items.sort(key=lambda i: i.get("scheduled_start") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "routes": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    return store["routes"].get(route_id)

def update_route(store: dict[str, Any], route_id: str, data: RouteRequest) -> Optional[dict]:
    record = store["routes"].get(route_id)
    if not record:
        return None
    
    # Validate driver exists if changed
    if data.driver_id != record["driver_id"]:
        if data.driver_id not in store["drivers"]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Driver not found")
    
    # Validate vehicle exists if changed
    if data.vehicle_id != record["vehicle_id"]:
        if data.vehicle_id not in store["vehicles"]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Vehicle not found")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_route(store: dict[str, Any], route_id: str) -> bool:
    if route_id not in store["routes"]:
        return False
    
    # Only allow deletion if status is planned
    route = store["routes"][route_id]
    if route["status"] != "planned":
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Cannot delete route with status other than 'planned'")
    
    del store["routes"][route_id]
    return True

# Maintenance functions
def create_maintenance_record(store: dict[str, Any], data: MaintenanceRequest) -> dict:
    # Validate vehicle exists
    if data.vehicle_id not in store["vehicles"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "completed_date": None,
        "actual_cost": None,
        "created_at": now,
        "updated_at": now,
    }
    store["maintenance"][record_id] = record
    return record

def get_maintenance_records(store: dict[str, Any], status: str = None, vehicle_id: str = None,
                          maintenance_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["maintenance"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if vehicle_id:
        items = [i for i in items if i.get("vehicle_id") == vehicle_id]
    
    if maintenance_type:
        items = [i for i in items if i.get("maintenance_type") == maintenance_type]
    
    items.sort(key=lambda i: i.get("scheduled_date") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "maintenance": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_maintenance_record(store: dict[str, Any], maintenance_id: str) -> Optional[dict]:
    return store["maintenance"].get(maintenance_id)

def update_maintenance_record(store: dict[str, Any], maintenance_id: str, data: MaintenanceRequest) -> Optional[dict]:
    record = store["maintenance"].get(maintenance_id)
    if not record:
        return None
    
    # Validate vehicle exists if changed
    if data.vehicle_id != record["vehicle_id"]:
        if data.vehicle_id not in store["vehicles"]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Vehicle not found")
    
    old_status = record.get("status")
    for field, value in data.model_dump().items():
        record[field] = value
    
    # Auto-set completed_date when status changes to completed
    if old_status != "completed" and data.status == "completed":
        record["completed_date"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_maintenance_record(store: dict[str, Any], maintenance_id: str) -> bool:
    if maintenance_id not in store["maintenance"]:
        return False
    
    # Only allow deletion if status is scheduled
    maintenance = store["maintenance"][maintenance_id]
    if maintenance["status"] != "scheduled":
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Cannot delete maintenance record with status other than 'scheduled'")
    
    del store["maintenance"][maintenance_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed vehicles
    if not store["vehicles"]:
        from src.schemas import VehicleRequest
        
        vehicles_data = [
            VehicleRequest(
                license_plate="TRK-001",
                make="Ford",
                model="F-150",
                year=2022,
                vehicle_type="truck",
                capacity_kg=Decimal("2000.00"),
                fuel_type="gasoline",
                status="active",
                current_mileage=15000
            ),
            VehicleRequest(
                license_plate="VAN-002", 
                make="Mercedes",
                model="Sprinter",
                year=2023,
                vehicle_type="van",
                capacity_kg=Decimal("3500.00"),
                fuel_type="diesel",
                status="active",
                current_mileage=8000
            ),
            VehicleRequest(
                license_plate="SEM-003",
                make="Peterbilt",
                model="579",
                year=2021,
                vehicle_type="semi",
                capacity_kg=Decimal("18000.00"),
                fuel_type="diesel",
                status="maintenance",
                current_mileage=125000
            )
        ]
        
        for vehicle_data in vehicles_data:
            create_vehicle(store, vehicle_data)
    
    # Seed drivers
    if not store["drivers"]:
        from src.schemas import DriverRequest
        
        drivers_data = [
            DriverRequest(
                first_name="John",
                last_name="Smith",
                license_number="CDL123456",
                license_class="CDL_A",
                license_expiry=date.today() + timedelta(days=365),
                phone="555-0101",
                email="john.smith@transport.com",
                status="available",
                hire_date=date.today() - timedelta(days=730)
            ),
            DriverRequest(
                first_name="Maria",
                last_name="Rodriguez", 
                license_number="CDL789012",
                license_class="CDL_B",
                license_expiry=date.today() + timedelta(days=180),
                phone="555-0202",
                email="maria.rodriguez@transport.com",
                status="assigned",
                hire_date=date.today() - timedelta(days=450)
            ),
            DriverRequest(
                first_name="David",
                last_name="Johnson",
                license_number="REG345678",
                license_class="Regular",
                license_expiry=date.today() + timedelta(days=90),
                phone="555-0303",
                email="david.johnson@transport.com",
                status="off_duty",
                hire_date=date.today() - timedelta(days=1095)
            )
        ]
        
        for driver_data in drivers_data:
            create_driver(store, driver_data)
    
    # Seed routes
    if not store["routes"]:
        from src.schemas import RouteRequest
        
        driver_ids = list(store["drivers"].keys())
        vehicle_ids = list(store["vehicles"].keys())
        
        if driver_ids and vehicle_ids:
            routes_data = [
                RouteRequest(
                    route_name="Downtown Delivery Run",
                    start_location="Warehouse District, 123 Industrial Blvd",
                    end_location="Downtown Business Center, 456 Main St",
                    driver_id=driver_ids[0],
                    vehicle_id=vehicle_ids[0],
                    scheduled_start=datetime.utcnow() + timedelta(hours=2),
                    estimated_duration_minutes=180,
                    distance_km=Decimal("45.5"),
                    status="planned",
                    notes="Priority delivery for new client"
                ),
                RouteRequest(
                    route_name="Port to Airport Route",
                    start_location="Harbor Port Terminal, Pier 12",
                    end_location="International Airport, Cargo Terminal B",
                    driver_id=driver_ids[1],
                    vehicle_id=vehicle_ids[1],
                    scheduled_start=datetime.utcnow() - timedelta(hours=1),
                    estimated_duration_minutes=120,
                    distance_km=Decimal("28.3"),
                    status="active",
                    notes="Time-sensitive cargo transfer"
                )
            ]
            
            for route_data in routes_data:
                create_route(store, route_data)
    
    # Seed maintenance records
    if not store["maintenance"]:
        from src.schemas import MaintenanceRequest
        
        vehicle_ids = list(store["vehicles"].keys())
        
        if vehicle_ids:
            maintenance_data = [
                MaintenanceRequest(
                    vehicle_id=vehicle_ids[0],
                    maintenance_type="preventive",
                    description="Regular oil change and tire rotation",
                    scheduled_date=datetime.utcnow() + timedelta(days=7),
                    estimated_cost=Decimal("350.00"),
                    priority="medium",
                    status="scheduled",
                    technician_notes="Standard preventive maintenance - 15k mile service"
                ),
                MaintenanceRequest(
                    vehicle_id=vehicle_ids[1], 
                    maintenance_type="inspection",
                    description="Annual DOT safety inspection",
                    scheduled_date=datetime.utcnow() + timedelta(days=14),
                    estimated_cost=Decimal("125.00"),
                    priority="high",
                    status="scheduled",
                    technician_notes="DOT inspection due for renewal"
                ),
                MaintenanceRequest(
                    vehicle_id=vehicle_ids[2] if len(vehicle_ids) > 2 else vehicle_ids[0],
                    maintenance_type="corrective",
                    description="Brake system repair - grinding noise reported",
                    scheduled_date=datetime.utcnow() + timedelta(days=1),
                    estimated_cost=Decimal("850.00"),
                    priority="critical",
                    status="in_progress",
                    technician_notes="Driver reported grinding noise, suspected worn brake pads"
                )
            ]
            
            for maint_data in maintenance_data:
                create_maintenance_record(store, maint_data)