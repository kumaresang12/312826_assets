import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional, Dict, List
from src.database import get_store
from src.schemas import (
    CreateRouteRequest, UpdateRouteRequest,
    CreateOrderRequest, UpdateOrderRequest,
    CreateVehicleRequest, UpdateVehicleRequest,
    CreateDriverRequest, UpdateDriverRequest
)

# Collection names
ROUTES_COLLECTION = "routes"
ORDERS_COLLECTION = "orders"
VEHICLES_COLLECTION = "vehicles"
DRIVERS_COLLECTION = "drivers"

def _next_route_number(store: dict[str, Any]) -> str:
    count = len(store[ROUTES_COLLECTION])
    return f"RT-{count + 1:03d}"

def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store[ORDERS_COLLECTION])
    return f"ORD-{count + 1:03d}"

def _geocode_address(address: str, city: str, postcode: str) -> tuple[float, float]:
    """Mock geocoding - returns random coordinates in London area"""
    base_lat = 51.5074
    base_lng = -0.1278
    lat_offset = random.uniform(-0.1, 0.1)
    lng_offset = random.uniform(-0.1, 0.1)
    return base_lat + lat_offset, base_lng + lng_offset

def _calculate_route_totals(store: dict[str, Any], order_ids: List[str]) -> Dict[str, float]:
    """Calculate totals for a route based on its orders"""
    total_weight = 0.0
    total_volume = 0.0
    total_stops = len(order_ids)
    
    for order_id in order_ids:
        order = store[ORDERS_COLLECTION].get(order_id)
        if order:
            total_weight += order.get("weight_kg", 0)
            total_volume += order.get("volume_m3", 0)
    
    # Mock distance and duration calculations
    total_distance_km = total_stops * random.uniform(5, 15) if total_stops > 0 else 0
    estimated_duration_hours = total_stops * random.uniform(0.5, 1.5) if total_stops > 0 else 0
    
    return {
        "total_stops": total_stops,
        "total_distance_km": round(total_distance_km, 2),
        "estimated_duration_hours": round(estimated_duration_hours, 2),
        "total_weight_kg": round(total_weight, 2),
        "total_volume_m3": round(total_volume, 2)
    }

# Route functions
def create_route(store: dict[str, Any], data: CreateRouteRequest) -> dict:
    # Validate all order IDs exist
    for order_id in data.order_ids:
        if order_id not in store[ORDERS_COLLECTION]:
            raise ValueError(f"Order {order_id} not found")
    
    route_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate totals from orders
    totals = _calculate_route_totals(store, data.order_ids)
    
    route = {
        "id": route_id,
        "route_number": _next_route_number(store),
        "status": "DRAFT",
        "planned_date": data.planned_date,
        "vehicle_id": data.vehicle_id,
        "driver_id": data.driver_id,
        **totals,
        "optimization_score": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[ROUTES_COLLECTION][route_id] = route
    
    # Assign orders to this route
    for order_id in data.order_ids:
        order = store[ORDERS_COLLECTION].get(order_id)
        if order:
            order["route_id"] = route_id
            order["status"] = "ASSIGNED"
            order["updated_at"] = now
    
    return route

def get_routes(store: dict[str, Any], status: Optional[str] = None, driver_id: Optional[str] = None,
               vehicle_id: Optional[str] = None, date: Optional[str] = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ROUTES_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [r for r in items if r.get("status") == status]
    if driver_id:
        items = [r for r in items if r.get("driver_id") == driver_id]
    if vehicle_id:
        items = [r for r in items if r.get("vehicle_id") == vehicle_id]
    if date:
        items = [r for r in items if str(r.get("planned_date")) == date]
    
    # Sort by created_at desc
    items.sort(key=lambda r: r.get("created_at", ""), reverse=True)
    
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

def get_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    return store[ROUTES_COLLECTION].get(route_id)

def update_route(store: dict[str, Any], route_id: str, data: UpdateRouteRequest) -> Optional[dict]:
    route = store[ROUTES_COLLECTION].get(route_id)
    if not route:
        return None
    
    # Only allow updates to DRAFT routes for assignments
    if route.get("status") != "DRAFT" and (data.vehicle_id is not None or data.driver_id is not None):
        raise ValueError("Cannot change vehicle/driver assignments for non-DRAFT routes")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        route[field] = value
    
    route["updated_at"] = datetime.utcnow()
    return route

def delete_route(store: dict[str, Any], route_id: str) -> bool:
    route = store[ROUTES_COLLECTION].get(route_id)
    if not route:
        return False
    
    # Only allow deletion of DRAFT routes
    if route.get("status") != "DRAFT":
        raise ValueError("Cannot delete non-DRAFT routes")
    
    # Unassign orders
    for order in store[ORDERS_COLLECTION].values():
        if order.get("route_id") == route_id:
            order["route_id"] = None
            order["status"] = "PENDING"
            order["updated_at"] = datetime.utcnow()
    
    del store[ROUTES_COLLECTION][route_id]
    return True

def optimize_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    route = store[ROUTES_COLLECTION].get(route_id)
    if not route:
        return None
    
    if route.get("status") not in ["DRAFT", "OPTIMIZED"]:
        raise ValueError("Can only optimize DRAFT or OPTIMIZED routes")
    
    # Set status to OPTIMIZING
    route["status"] = "OPTIMIZING"
    route["updated_at"] = datetime.utcnow()
    
    # Mock optimization - recalculate totals and add optimization score
    order_ids = [o["id"] for o in store[ORDERS_COLLECTION].values() if o.get("route_id") == route_id]
    totals = _calculate_route_totals(store, order_ids)
    
    route.update(totals)
    route["optimization_score"] = round(random.uniform(85, 98), 2)
    route["status"] = "OPTIMIZED"
    route["updated_at"] = datetime.utcnow()
    
    return route

def dispatch_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    route = store[ROUTES_COLLECTION].get(route_id)
    if not route:
        return None
    
    if route.get("status") != "OPTIMIZED":
        raise ValueError("Route must be optimized before dispatch")
    
    if not route.get("vehicle_id") or not route.get("driver_id"):
        raise ValueError("Route must have both vehicle and driver assigned")
    
    # Verify vehicle and driver exist and are available
    vehicle = store[VEHICLES_COLLECTION].get(route["vehicle_id"])
    driver = store[DRIVERS_COLLECTION].get(route["driver_id"])
    
    if not vehicle or vehicle.get("status") != "AVAILABLE":
        raise ValueError("Vehicle not available")
    
    if not driver or driver.get("status") != "AVAILABLE":
        raise ValueError("Driver not available")
    
    route["status"] = "DISPATCHED"
    route["updated_at"] = datetime.utcnow()
    
    # Update vehicle and driver status
    vehicle["status"] = "ASSIGNED"
    driver["status"] = "ASSIGNED"
    
    return route

# Order functions
def create_order(store: dict[str, Any], data: CreateOrderRequest) -> dict:
    order_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Mock geocoding
    lat, lng = _geocode_address(data.delivery_address, data.delivery_city, data.delivery_postcode)
    
    order = {
        "id": order_id,
        "order_number": _next_order_number(store),
        "customer_name": data.customer_name,
        "delivery_address": data.delivery_address,
        "delivery_city": data.delivery_city,
        "delivery_postcode": data.delivery_postcode,
        "latitude": lat,
        "longitude": lng,
        "status": "PENDING",
        "priority": data.priority,
        "delivery_date": data.delivery_date,
        "delivery_time_window_start": data.delivery_time_window_start,
        "delivery_time_window_end": data.delivery_time_window_end,
        "weight_kg": data.weight_kg,
        "volume_m3": data.volume_m3,
        "pallet_positions": data.pallet_positions,
        "special_requirements": data.special_requirements,
        "route_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[ORDERS_COLLECTION][order_id] = order
    return order

def get_orders(store: dict[str, Any], status: Optional[str] = None, priority: Optional[str] = None,
               delivery_date: Optional[str] = None, search: Optional[str] = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ORDERS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [o for o in items if o.get("status") == status]
    if priority:
        items = [o for o in items if o.get("priority") == priority]
    if delivery_date:
        items = [o for o in items if str(o.get("delivery_date")) == delivery_date]
    if search:
        search_lower = search.lower()
        items = [o for o in items if search_lower in o.get("customer_name", "").lower() or
                 search_lower in o.get("order_number", "").lower()]
    
    # Sort by priority then delivery_date
    priority_order = {"URGENT": 4, "HIGH": 3, "NORMAL": 2, "LOW": 1}
    items.sort(key=lambda o: (priority_order.get(o.get("priority"), 0), o.get("delivery_date", "")), reverse=True)
    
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

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    return store[ORDERS_COLLECTION].get(order_id)

def update_order(store: dict[str, Any], order_id: str, data: UpdateOrderRequest) -> Optional[dict]:
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Prevent changes if status IN_TRANSIT/DELIVERED
    if order.get("status") in ["IN_TRANSIT", "DELIVERED"]:
        raise ValueError("Cannot modify orders that are in transit or delivered")
    
    # Check if address changed for re-geocoding
    address_changed = any([
        data.delivery_address and data.delivery_address != order.get("delivery_address"),
        data.delivery_city and data.delivery_city != order.get("delivery_city"),
        data.delivery_postcode and data.delivery_postcode != order.get("delivery_postcode")
    ])
    
    for field, value in data.model_dump(exclude_unset=True).items():
        order[field] = value
    
    # Re-geocode if address changed
    if address_changed:
        lat, lng = _geocode_address(
            order.get("delivery_address", ""),
            order.get("delivery_city", ""),
            order.get("delivery_postcode", "")
        )
        order["latitude"] = lat
        order["longitude"] = lng
    
    order["updated_at"] = datetime.utcnow()
    return order

def delete_order(store: dict[str, Any], order_id: str) -> bool:
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return False
    
    # Prevent deletion if assigned to route - set to cancelled instead
    if order.get("route_id"):
        order["status"] = "CANCELLED"
        order["updated_at"] = datetime.utcnow()
        return True
    
    del store[ORDERS_COLLECTION][order_id]
    return True

# Fleet functions
def get_fleet(store: dict[str, Any], vehicle_type: Optional[str] = None, status: Optional[str] = None,
              page: int = 1, page_size: int = 20) -> dict:
    vehicles = list(store[VEHICLES_COLLECTION].values())
    drivers = list(store[DRIVERS_COLLECTION].values())
    
    # Apply vehicle filters
    if vehicle_type:
        vehicles = [v for v in vehicles if v.get("vehicle_type") == vehicle_type]
    if status:
        vehicles = [v for v in vehicles if v.get("status") == status]
    
    # Paginate vehicles (drivers return all for simplicity)
    total_vehicles = len(vehicles)
    start = (page - 1) * page_size
    paginated_vehicles = vehicles[start:start + page_size]
    
    # Calculate summary
    available_vehicles = len([v for v in store[VEHICLES_COLLECTION].values() if v.get("status") == "AVAILABLE"])
    available_drivers = len([d for d in store[DRIVERS_COLLECTION].values() if d.get("status") == "AVAILABLE"])
    
    return {
        "vehicles": paginated_vehicles,
        "drivers": drivers,
        "summary": {
            "total_vehicles": len(store[VEHICLES_COLLECTION]),
            "available_vehicles": available_vehicles,
            "total_drivers": len(store[DRIVERS_COLLECTION]),
            "available_drivers": available_drivers
        }
    }

# Vehicle functions
def create_vehicle(store: dict[str, Any], data: CreateVehicleRequest) -> dict:
    # Check registration uniqueness
    for vehicle in store[VEHICLES_COLLECTION].values():
        if vehicle.get("registration") == data.registration:
            raise ValueError("Registration already exists")
    
    vehicle_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    vehicle = {
        "id": vehicle_id,
        "registration": data.registration,
        "vehicle_type": data.vehicle_type,
        "status": "AVAILABLE",
        "max_weight_kg": data.max_weight_kg,
        "max_volume_m3": data.max_volume_m3,
        "max_pallet_positions": data.max_pallet_positions,
        "hazmat_capable": data.hazmat_capable,
        "daily_cost": data.daily_cost,
        "cost_per_km": data.cost_per_km,
        "cost_per_hour": data.cost_per_hour,
        "created_at": now,
        "updated_at": now,
    }
    
    store[VEHICLES_COLLECTION][vehicle_id] = vehicle
    return vehicle

def update_vehicle(store: dict[str, Any], vehicle_id: str, data: UpdateVehicleRequest) -> Optional[dict]:
    vehicle = store[VEHICLES_COLLECTION].get(vehicle_id)
    if not vehicle:
        return None
    
    # Check if vehicle is assigned to active route
    is_assigned = any(
        route.get("vehicle_id") == vehicle_id and route.get("status") in ["DISPATCHED", "IN_PROGRESS"]
        for route in store[ROUTES_COLLECTION].values()
    )
    
    if is_assigned and data.registration:  # Prevent capacity changes when assigned
        raise ValueError("Cannot change vehicle details while assigned to active route")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        vehicle[field] = value
    
    vehicle["updated_at"] = datetime.utcnow()
    return vehicle

# Driver functions
def create_driver(store: dict[str, Any], data: CreateDriverRequest) -> dict:
    driver_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    driver = {
        "id": driver_id,
        "name": data.name,
        "license_type": data.license_type,
        "status": "AVAILABLE",
        "experience_years": data.experience_years,
        "max_hours_daily": data.max_hours_daily,
        "max_hours_weekly": data.max_hours_weekly,
        "phone": data.phone,
        "email": data.email,
        "created_at": now,
        "updated_at": now,
    }
    
    store[DRIVERS_COLLECTION][driver_id] = driver
    return driver

def update_driver(store: dict[str, Any], driver_id: str, data: UpdateDriverRequest) -> Optional[dict]:
    driver = store[DRIVERS_COLLECTION].get(driver_id)
    if not driver:
        return None
    
    # Check license downgrade prevention
    current_license = driver.get("license_type")
    if data.license_type and current_license:
        license_hierarchy = {"C": 3, "C1": 2, "B": 1}
        if license_hierarchy.get(data.license_type, 0) < license_hierarchy.get(current_license, 0):
            # Check if assigned to incompatible vehicle
            is_assigned = any(
                route.get("driver_id") == driver_id and route.get("status") in ["DISPATCHED", "IN_PROGRESS"]
                for route in store[ROUTES_COLLECTION].values()
            )
            if is_assigned:
                raise ValueError("Cannot downgrade license while assigned to active route")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        driver[field] = value
    
    driver["updated_at"] = datetime.utcnow()
    return driver

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed vehicles
    if not store[VEHICLES_COLLECTION]:
        vehicles_data = [
            CreateVehicleRequest(
                registration="VAN001",
                vehicle_type="VAN",
                max_weight_kg=1000.0,
                max_volume_m3=10.0,
                max_pallet_positions=4,
                hazmat_capable=False,
                daily_cost=50.0,
                cost_per_km=0.30,
                cost_per_hour=25.0
            ),
            CreateVehicleRequest(
                registration="TRK001",
                vehicle_type="TRUCK",
                max_weight_kg=7500.0,
                max_volume_m3=35.0,
                max_pallet_positions=15,
                hazmat_capable=True,
                daily_cost=120.0,
                cost_per_km=0.65,
                cost_per_hour=45.0
            ),
            CreateVehicleRequest(
                registration="VAN002",
                vehicle_type="VAN",
                max_weight_kg=1200.0,
                max_volume_m3=12.0,
                max_pallet_positions=5,
                hazmat_capable=False,
                daily_cost=55.0,
                cost_per_km=0.32,
                cost_per_hour=27.0
            )
        ]
        
        for vehicle_data in vehicles_data:
            create_vehicle(store, vehicle_data)
    
    # Seed drivers
    if not store[DRIVERS_COLLECTION]:
        drivers_data = [
            CreateDriverRequest(
                name="John Smith",
                license_type="C",
                experience_years=8,
                max_hours_daily=10,
                max_hours_weekly=48,
                phone="+44 7700 123456",
                email="john.smith@company.com"
            ),
            CreateDriverRequest(
                name="Sarah Johnson",
                license_type="C1",
                experience_years=5,
                max_hours_daily=9,
                max_hours_weekly=45,
                phone="+44 7700 234567",
                email="sarah.johnson@company.com"
            ),
            CreateDriverRequest(
                name="Mike Brown",
                license_type="B",
                experience_years=3,
                max_hours_daily=8,
                max_hours_weekly=40,
                phone="+44 7700 345678",
                email="mike.brown@company.com"
            )
        ]
        
        for driver_data in drivers_data:
            create_driver(store, driver_data)
    
    # Seed orders
    if not store[ORDERS_COLLECTION]:
        today = date.today()
        orders_data = [
            CreateOrderRequest(
                customer_name="Acme Corp",
                delivery_address="123 Business Park",
                delivery_city="London",
                delivery_postcode="SW1A 1AA",
                priority="HIGH",
                delivery_date=today + timedelta(days=1),
                delivery_time_window_start=None,
                delivery_time_window_end=None,
                weight_kg=150.0,
                volume_m3=2.5,
                pallet_positions=1,
                special_requirements="Fragile items"
            ),
            CreateOrderRequest(
                customer_name="Tech Solutions Ltd",
                delivery_address="456 Innovation Street",
                delivery_city="Manchester",
                delivery_postcode="M1 1AA",
                priority="NORMAL",
                delivery_date=today + timedelta(days=2),
                weight_kg=300.0,
                volume_m3=5.0,
                pallet_positions=2,
                special_requirements=None
            ),
            CreateOrderRequest(
                customer_name="Global Retail",
                delivery_address="789 Commerce Road",
                delivery_city="Birmingham",
                delivery_postcode="B1 1AA",
                priority="URGENT",
                delivery_date=today + timedelta(days=1),
                weight_kg=500.0,
                volume_m3=8.0,
                pallet_positions=3,
                special_requirements="Temperature controlled"
            ),
            CreateOrderRequest(
                customer_name="Local Store",
                delivery_address="321 High Street",
                delivery_city="Leeds",
                delivery_postcode="LS1 1AA",
                priority="LOW",
                delivery_date=today + timedelta(days=3),
                weight_kg=75.0,
                volume_m3=1.2,
                pallet_positions=1,
                special_requirements=None
            )
        ]
        
        for order_data in orders_data:
            create_order(store, order_data)
    
    # Seed a sample route
    if not store[ROUTES_COLLECTION]:
        # Get first two orders
        order_ids = list(store[ORDERS_COLLECTION].keys())[:2]
        if order_ids:
            vehicle_ids = list(store[VEHICLES_COLLECTION].keys())
            driver_ids = list(store[DRIVERS_COLLECTION].keys())
            
            route_data = CreateRouteRequest(
                planned_date=date.today() + timedelta(days=1),
                order_ids=order_ids,
                vehicle_id=vehicle_ids[0] if vehicle_ids else None,
                driver_id=driver_ids[0] if driver_ids else None
            )
            create_route(store, route_data)