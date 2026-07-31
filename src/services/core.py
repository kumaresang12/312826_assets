import uuid
import math
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    VehicleCreate, VehicleUpdate,
    DepotCreate, DepotUpdate,
    ShipmentCreate, ShipmentUpdate,
    RouteCreate, RouteUpdate,
    OptimizationRequest
)
from src.database import get_store

# Collection constants
DEPOTS = "depots"
VEHICLES = "vehicles"
SHIPMENTS = "shipments"
ROUTES = "routes"
ROUTE_WAYPOINTS = "route_waypoints"
OPTIMIZATION_JOBS = "optimization_jobs"


# Helper functions
def _get_vehicle_count_for_depot(store: dict[str, Any], depot_id: str) -> int:
    return sum(1 for v in store[VEHICLES].values() if v.get("depot_id") == depot_id)


def _get_depot_name(store: dict[str, Any], depot_id: str) -> Optional[str]:
    depot = store[DEPOTS].get(depot_id)
    return depot.get("name") if depot else None


def _get_vehicle_info(store: dict[str, Any], vehicle_id: str) -> dict:
    vehicle = store[VEHICLES].get(vehicle_id)
    if not vehicle:
        return {}
    depot = store[DEPOTS].get(vehicle.get("depot_id", ""))
    return {
        "vehicle_name": vehicle.get("name"),
        "vehicle_license_plate": vehicle.get("license_plate"),
        "depot_id": vehicle.get("depot_id"),
        "depot_name": depot.get("name") if depot else None
    }


def _get_waypoints_for_route(store: dict[str, Any], route_id: str) -> List[dict]:
    waypoints = [w for w in store[ROUTE_WAYPOINTS].values() if w.get("route_id") == route_id]
    waypoints.sort(key=lambda w: w.get("sequence", 0))
    result = []
    for w in waypoints:
        shipment = store[SHIPMENTS].get(w.get("shipment_id", ""))
        result.append({
            "sequence": w.get("sequence"),
            "shipment_id": w.get("shipment_id"),
            "shipment_reference": shipment.get("reference") if shipment else None,
            "type": w.get("type"),
            "address": w.get("address"),
            "latitude": w.get("latitude"),
            "longitude": w.get("longitude"),
            "estimated_arrival": w.get("estimated_arrival")
        })
    return result


def _get_route_totals(store: dict[str, Any], route_id: str) -> dict:
    shipments = [s for s in store[SHIPMENTS].values() if s.get("route_id") == route_id]
    total_weight = sum(s.get("weight", 0) for s in shipments)
    total_volume = sum(s.get("volume", 0) for s in shipments)
    waypoints = [w for w in store[ROUTE_WAYPOINTS].values() if w.get("route_id") == route_id]
    stop_count = len([w for w in waypoints if w.get("type") != "depot"])
    return {
        "total_weight": total_weight,
        "total_volume": total_volume,
        "stop_count": stop_count
    }


def _next_shipment_reference(store: dict[str, Any]) -> str:
    count = len(store[SHIPMENTS])
    return f"SHP-{count + 1:06d}"


def _haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    a = math.sin(delta_lat / 2) ** 2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


# Depot functions
def create_depot(store: dict[str, Any], data: DepotCreate) -> dict:
    for depot in store[DEPOTS].values():
        if depot.get("code") == data.code:
            return {"error": f"Depot with code '{data.code}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[DEPOTS][record_id] = record
    return {**record, "vehicle_count": 0}


def get_depots(store: dict[str, Any], search: str = None, is_active: bool = None,
               sort_by: str = "name", order: str = "asc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DEPOTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() 
                 or search_lower in str(i.get("code", "")).lower()]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result = []
    for item in paginated:
        result.append({**item, "vehicle_count": _get_vehicle_count_for_depot(store, item["id"])})
    
    return {
        "items": result,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_depot(store: dict[str, Any], depot_id: str) -> Optional[dict]:
    depot = store[DEPOTS].get(depot_id)
    if not depot:
        return None
    return {**depot, "vehicle_count": _get_vehicle_count_for_depot(store, depot_id)}


def update_depot(store: dict[str, Any], depot_id: str, data: DepotUpdate) -> Optional[dict]:
    record = store[DEPOTS].get(depot_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "code" in update_data:
        for depot in store[DEPOTS].values():
            if depot.get("code") == update_data["code"] and depot.get("id") != depot_id:
                return {"error": f"Depot with code '{update_data['code']}' already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {**record, "vehicle_count": _get_vehicle_count_for_depot(store, depot_id)}


def delete_depot(store: dict[str, Any], depot_id: str) -> Any:
    if depot_id not in store[DEPOTS]:
        return False
    
    vehicle_count = _get_vehicle_count_for_depot(store, depot_id)
    if vehicle_count > 0:
        return {"error": f"Cannot delete depot with {vehicle_count} assigned vehicles"}
    
    del store[DEPOTS][depot_id]
    return True


# Vehicle functions
def create_vehicle(store: dict[str, Any], data: VehicleCreate) -> dict:
    if data.depot_id not in store[DEPOTS]:
        return {"error": "Depot not found", "status_code": 404}
    
    for vehicle in store[VEHICLES].values():
        if vehicle.get("license_plate") == data.license_plate:
            return {"error": f"Vehicle with license plate '{data.license_plate}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[VEHICLES][record_id] = record
    
    depot_name = _get_depot_name(store, data.depot_id)
    return {**record, "depot_name": depot_name}


def get_vehicles(store: dict[str, Any], search: str = None, depot_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[VEHICLES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() 
                 or search_lower in str(i.get("license_plate", "")).lower()]
    
    if depot_id:
        items = [i for i in items if i.get("depot_id") == depot_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result = []
    for item in paginated:
        depot_name = _get_depot_name(store, item.get("depot_id", ""))
        result.append({**item, "depot_name": depot_name})
    
    return {
        "items": result,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_vehicle(store: dict[str, Any], vehicle_id: str) -> Optional[dict]:
    vehicle = store[VEHICLES].get(vehicle_id)
    if not vehicle:
        return None
    depot_name = _get_depot_name(store, vehicle.get("depot_id", ""))
    return {**vehicle, "depot_name": depot_name}


def update_vehicle(store: dict[str, Any], vehicle_id: str, data: VehicleUpdate) -> Optional[dict]:
    record = store[VEHICLES].get(vehicle_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "depot_id" in update_data and update_data["depot_id"] not in store[DEPOTS]:
        return {"error": "Depot not found"}
    
    if "license_plate" in update_data:
        for vehicle in store[VEHICLES].values():
            if vehicle.get("license_plate") == update_data["license_plate"] and vehicle.get("id") != vehicle_id:
                return {"error": f"Vehicle with license plate '{update_data['license_plate']}' already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    depot_name = _get_depot_name(store, record.get("depot_id", ""))
    return {**record, "depot_name": depot_name}


def delete_vehicle(store: dict[str, Any], vehicle_id: str) -> Any:
    if vehicle_id not in store[VEHICLES]:
        return False
    
    active_routes = [r for r in store[ROUTES].values() 
                     if r.get("vehicle_id") == vehicle_id and r.get("status") == "in_progress"]
    if active_routes:
        return {"error": "Cannot delete vehicle with active routes"}
    
    del store[VEHICLES][vehicle_id]
    return True


# Shipment functions
def create_shipment(store: dict[str, Any], data: ShipmentCreate) -> dict:
    if data.depot_id and data.depot_id not in store[DEPOTS]:
        return {"error": "Depot not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    reference = _next_shipment_reference(store)
    
    record = {
        "id": record_id,
        "reference": reference,
        **data.model_dump(),
        "status": "pending",
        "route_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store[SHIPMENTS][record_id] = record
    
    depot_name = _get_depot_name(store, data.depot_id) if data.depot_id else None
    return {**record, "depot_name": depot_name}


def get_shipments(store: dict[str, Any], search: str = None, status: str = None,
                  priority: str = None, depot_id: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[SHIPMENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("reference", "")).lower() 
                 or search_lower in str(i.get("customer_name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if depot_id:
        items = [i for i in items if i.get("depot_id") == depot_id]
    
    reverse = (order == "desc")
    if sort_by == "delivery_deadline":
        items.sort(key=lambda i: i.get(sort_by) or datetime.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result = []
    for item in paginated:
        depot_name = _get_depot_name(store, item.get("depot_id")) if item.get("depot_id") else None
        result.append({**item, "depot_name": depot_name})
    
    return {
        "items": result,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_shipment(store: dict[str, Any], shipment_id: str) -> Optional[dict]:
    shipment = store[SHIPMENTS].get(shipment_id)
    if not shipment:
        return None
    depot_name = _get_depot_name(store, shipment.get("depot_id")) if shipment.get("depot_id") else None
    return {**shipment, "depot_name": depot_name}


def update_shipment(store: dict[str, Any], shipment_id: str, data: ShipmentUpdate) -> Optional[dict]:
    record = store[SHIPMENTS].get(shipment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "depot_id" in update_data and update_data["depot_id"] and update_data["depot_id"] not in store[DEPOTS]:
        return {"error": "Depot not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    depot_name = _get_depot_name(store, record.get("depot_id")) if record.get("depot_id") else None
    return {**record, "depot_name": depot_name}


def delete_shipment(store: dict[str, Any], shipment_id: str) -> Any:
    shipment = store[SHIPMENTS].get(shipment_id)
    if not shipment:
        return False
    
    if shipment.get("status") != "pending":
        return {"error": "Cannot delete shipment unless status is 'pending'"}
    
    if shipment.get("route_id"):
        for waypoint_id, waypoint in list(store[ROUTE_WAYPOINTS].items()):
            if waypoint.get("shipment_id") == shipment_id:
                del store[ROUTE_WAYPOINTS][waypoint_id]
    
    del store[SHIPMENTS][shipment_id]
    return True


# Route functions
def create_route(store: dict[str, Any], data: RouteCreate) -> dict:
    vehicle = store[VEHICLES].get(data.vehicle_id)
    if not vehicle:
        return {"error": "Vehicle not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "vehicle_id": data.vehicle_id,
        "scheduled_date": data.scheduled_date,
        "status": "draft",
        "total_distance": None,
        "total_duration": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ROUTES][record_id] = record
    
    if data.shipment_ids:
        depot = store[DEPOTS].get(vehicle.get("depot_id", ""))
        sequence = 0
        
        if depot:
            waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][waypoint_id] = {
                "id": waypoint_id,
                "route_id": record_id,
                "shipment_id": None,
                "sequence": sequence,
                "type": "depot",
                "address": depot.get("address", ""),
                "latitude": depot.get("latitude", 0),
                "longitude": depot.get("longitude", 0),
                "estimated_arrival": None
            }
            sequence += 1
        
        for shipment_id in data.shipment_ids:
            shipment = store[SHIPMENTS].get(shipment_id)
            if not shipment:
                continue
            if shipment.get("status") != "pending":
                return {"error": f"Shipment {shipment_id} is not in pending status", "status_code": 422}
            
            shipment["route_id"] = record_id
            shipment["status"] = "assigned"
            shipment["updated_at"] = now
            
            pickup_waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][pickup_waypoint_id] = {
                "id": pickup_waypoint_id,
                "route_id": record_id,
                "shipment_id": shipment_id,
                "sequence": sequence,
                "type": "pickup",
                "address": shipment.get("pickup_address", ""),
                "latitude": shipment.get("pickup_latitude", 0),
                "longitude": shipment.get("pickup_longitude", 0),
                "estimated_arrival": None
            }
            sequence += 1
            
            delivery_waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][delivery_waypoint_id] = {
                "id": delivery_waypoint_id,
                "route_id": record_id,
                "shipment_id": shipment_id,
                "sequence": sequence,
                "type": "delivery",
                "address": shipment.get("delivery_address", ""),
                "latitude": shipment.get("delivery_latitude", 0),
                "longitude": shipment.get("delivery_longitude", 0),
                "estimated_arrival": None
            }
            sequence += 1
        
        if depot:
            waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][waypoint_id] = {
                "id": waypoint_id,
                "route_id": record_id,
                "shipment_id": None,
                "sequence": sequence,
                "type": "depot",
                "address": depot.get("address", ""),
                "latitude": depot.get("latitude", 0),
                "longitude": depot.get("longitude", 0),
                "estimated_arrival": None
            }
    
    vehicle_info = _get_vehicle_info(store, data.vehicle_id)
    totals = _get_route_totals(store, record_id)
    waypoints = _get_waypoints_for_route(store, record_id)
    
    return {**record, **vehicle_info, **totals, "waypoints": waypoints}


def get_routes(store: dict[str, Any], status: str = None, vehicle_id: str = None,
               depot_id: str = None, date_from: date = None, date_to: date = None,
               sort_by: str = "scheduled_date", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ROUTES].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if vehicle_id:
        items = [i for i in items if i.get("vehicle_id") == vehicle_id]
    
    if depot_id:
        vehicle_ids = [v["id"] for v in store[VEHICLES].values() if v.get("depot_id") == depot_id]
        items = [i for i in items if i.get("vehicle_id") in vehicle_ids]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_date") and i.get("scheduled_date") >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_date") and i.get("scheduled_date") <= date_to]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result = []
    for item in paginated:
        vehicle_info = _get_vehicle_info(store, item.get("vehicle_id", ""))
        totals = _get_route_totals(store, item["id"])
        waypoints = _get_waypoints_for_route(store, item["id"])
        result.append({**item, **vehicle_info, **totals, "waypoints": waypoints})
    
    return {
        "items": result,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    route = store[ROUTES].get(route_id)
    if not route:
        return None
    
    vehicle_info = _get_vehicle_info(store, route.get("vehicle_id", ""))
    totals = _get_route_totals(store, route_id)
    waypoints = _get_waypoints_for_route(store, route_id)
    
    return {**route, **vehicle_info, **totals, "waypoints": waypoints}


def update_route(store: dict[str, Any], route_id: str, data: RouteUpdate) -> Optional[dict]:
    record = store[ROUTES].get(route_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    if "vehicle_id" in update_data:
        if update_data["vehicle_id"] not in store[VEHICLES]:
            return {"error": "Vehicle not found", "status_code": 422}
    
    if "shipment_ids" in update_data:
        for waypoint_id, waypoint in list(store[ROUTE_WAYPOINTS].items()):
            if waypoint.get("route_id") == route_id:
                del store[ROUTE_WAYPOINTS][waypoint_id]
        
        for shipment in store[SHIPMENTS].values():
            if shipment.get("route_id") == route_id:
                shipment["route_id"] = None
                shipment["status"] = "pending"
                shipment["updated_at"] = now
        
        vehicle_id = update_data.get("vehicle_id", record.get("vehicle_id"))
        vehicle = store[VEHICLES].get(vehicle_id)
        depot = store[DEPOTS].get(vehicle.get("depot_id", "")) if vehicle else None
        sequence = 0
        
        if depot:
            waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][waypoint_id] = {
                "id": waypoint_id,
                "route_id": route_id,
                "shipment_id": None,
                "sequence": sequence,
                "type": "depot",
                "address": depot.get("address", ""),
                "latitude": depot.get("latitude", 0),
                "longitude": depot.get("longitude", 0),
                "estimated_arrival": None
            }
            sequence += 1
        
        for shipment_id in update_data["shipment_ids"]:
            shipment = store[SHIPMENTS].get(shipment_id)
            if not shipment:
                continue
            if shipment.get("status") not in ["pending", "assigned"]:
                return {"error": f"Shipment {shipment_id} cannot be assigned", "status_code": 422}
            
            shipment["route_id"] = route_id
            shipment["status"] = "assigned"
            shipment["updated_at"] = now
            
            pickup_waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][pickup_waypoint_id] = {
                "id": pickup_waypoint_id,
                "route_id": route_id,
                "shipment_id": shipment_id,
                "sequence": sequence,
                "type": "pickup",
                "address": shipment.get("pickup_address", ""),
                "latitude": shipment.get("pickup_latitude", 0),
                "longitude": shipment.get("pickup_longitude", 0),
                "estimated_arrival": None
            }
            sequence += 1
            
            delivery_waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][delivery_waypoint_id] = {
                "id": delivery_waypoint_id,
                "route_id": route_id,
                "shipment_id": shipment_id,
                "sequence": sequence,
                "type": "delivery",
                "address": shipment.get("delivery_address", ""),
                "latitude": shipment.get("delivery_latitude", 0),
                "longitude": shipment.get("delivery_longitude", 0),
                "estimated_arrival": None
            }
            sequence += 1
        
        if depot:
            waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][waypoint_id] = {
                "id": waypoint_id,
                "route_id": route_id,
                "shipment_id": None,
                "sequence": sequence,
                "type": "depot",
                "address": depot.get("address", ""),
                "latitude": depot.get("latitude", 0),
                "longitude": depot.get("longitude", 0),
                "estimated_arrival": None
            }
        
        del update_data["shipment_ids"]
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = now
    
    vehicle_info = _get_vehicle_info(store, record.get("vehicle_id", ""))
    totals = _get_route_totals(store, route_id)
    waypoints = _get_waypoints_for_route(store, route_id)
    
    return {**record, **vehicle_info, **totals, "waypoints": waypoints}


def delete_route(store: dict[str, Any], route_id: str) -> Any:
    route = store[ROUTES].get(route_id)
    if not route:
        return False
    
    if route.get("status") not in ["draft", "optimized"]:
        return {"error": "Cannot delete route unless status is 'draft' or 'optimized'"}
    
    now = datetime.utcnow()
    for shipment in store[SHIPMENTS].values():
        if shipment.get("route_id") == route_id:
            shipment["route_id"] = None
            shipment["status"] = "pending"
            shipment["updated_at"] = now
    
    for waypoint_id, waypoint in list(store[ROUTE_WAYPOINTS].items()):
        if waypoint.get("route_id") == route_id:
            del store[ROUTE_WAYPOINTS][waypoint_id]
    
    del store[ROUTES][route_id]
    return True


def approve_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    route = store[ROUTES].get(route_id)
    if not route:
        return None
    
    if route.get("status") != "optimized":
        return {"error": "Route must be in 'optimized' status to be approved"}
    
    now = datetime.utcnow()
    route["status"] = "approved"
    route["updated_at"] = now
    
    for shipment in store[SHIPMENTS].values():
        if shipment.get("route_id") == route_id:
            shipment["status"] = "assigned"
            shipment["updated_at"] = now
    
    vehicle_info = _get_vehicle_info(store, route.get("vehicle_id", ""))
    totals = _get_route_totals(store, route_id)
    waypoints = _get_waypoints_for_route(store, route_id)
    
    return {**route, **vehicle_info, **totals, "waypoints": waypoints}


# Optimization functions
def run_optimization(store: dict[str, Any], data: OptimizationRequest) -> dict:
    depot = store[DEPOTS].get(data.depot_id)
    if not depot:
        return {"error": "Depot not found", "status_code": 404}
    
    if data.shipment_ids:
        shipments = [store[SHIPMENTS].get(sid) for sid in data.shipment_ids if store[SHIPMENTS].get(sid)]
        shipments = [s for s in shipments if s and s.get("status") == "pending"]
    else:
        shipments = [s for s in store[SHIPMENTS].values() 
                     if s.get("depot_id") == data.depot_id and s.get("status") == "pending"]
    
    if data.vehicle_ids:
        vehicles = [store[VEHICLES].get(vid) for vid in data.vehicle_ids if store[VEHICLES].get(vid)]
        vehicles = [v for v in vehicles if v and v.get("status") == "available"]
    else:
        vehicles = [v for v in store[VEHICLES].values() 
                    if v.get("depot_id") == data.depot_id and v.get("status") == "available"]
    
    if not vehicles:
        return {"error": "No available vehicles found", "status_code": 422}
    
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    job = {
        "id": job_id,
        "depot_id": data.depot_id,
        "scheduled_date": data.scheduled_date,
        "status": "running",
        "shipments_count": len(shipments),
        "vehicles_count": len(vehicles),
        "routes_created": None,
        "total_distance_before": None,
        "total_distance_after": None,
        "distance_reduction_percent": None,
        "unassigned_shipments": None,
        "error_message": None,
        "route_ids": None,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
    }
    store[OPTIMIZATION_JOBS][job_id] = job
    
    route_ids = []
    assigned_shipments = []
    total_distance = 0.0
    
    vehicles_sorted = sorted(vehicles, key=lambda v: v.get("capacity_weight", 0), reverse=True)
    shipments_sorted = sorted(shipments, key=lambda s: (
        {"urgent": 0, "high": 1, "normal": 2, "low": 3}.get(s.get("priority", "normal"), 2),
        s.get("delivery_deadline") or datetime.max
    ))
    
    for vehicle in vehicles_sorted:
        remaining_weight = vehicle.get("capacity_weight", 0)
        remaining_volume = vehicle.get("capacity_volume", 0)
        route_shipments = []
        
        for shipment in shipments_sorted:
            if shipment["id"] in assigned_shipments:
                continue
            if shipment.get("weight", 0) <= remaining_weight and shipment.get("volume", 0) <= remaining_volume:
                route_shipments.append(shipment)
                assigned_shipments.append(shipment["id"])
                remaining_weight -= shipment.get("weight", 0)
                remaining_volume -= shipment.get("volume", 0)
        
        if route_shipments:
            route_id = str(uuid.uuid4())
            route = {
                "id": route_id,
                "vehicle_id": vehicle["id"],
                "scheduled_date": data.scheduled_date,
                "status": "optimized",
                "total_distance": None,
                "total_duration": None,
                "created_at": now,
                "updated_at": now,
            }
            store[ROUTES][route_id] = route
            route_ids.append(route_id)
            
            sequence = 0
            prev_lat = depot.get("latitude", 0)
            prev_lon = depot.get("longitude", 0)
            route_distance = 0.0
            
            waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][waypoint_id] = {
                "id": waypoint_id,
                "route_id": route_id,
                "shipment_id": None,
                "sequence": sequence,
                "type": "depot",
                "address": depot.get("address", ""),
                "latitude": depot.get("latitude", 0),
                "longitude": depot.get("longitude", 0),
                "estimated_arrival": None
            }
            sequence += 1
            
            for shipment in route_shipments:
                shipment["route_id"] = route_id
                shipment["status"] = "assigned"
                shipment["updated_at"] = now
                
                pickup_lat = shipment.get("pickup_latitude", 0)
                pickup_lon = shipment.get("pickup_longitude", 0)
                route_distance += _haversine_distance(prev_lat, prev_lon, pickup_lat, pickup_lon)
                
                pickup_waypoint_id = str(uuid.uuid4())
                store[ROUTE_WAYPOINTS][pickup_waypoint_id] = {
                    "id": pickup_waypoint_id,
                    "route_id": route_id,
                    "shipment_id": shipment["id"],
                    "sequence": sequence,
                    "type": "pickup",
                    "address": shipment.get("pickup_address", ""),
                    "latitude": pickup_lat,
                    "longitude": pickup_lon,
                    "estimated_arrival": None
                }
                sequence += 1
                prev_lat, prev_lon = pickup_lat, pickup_lon
                
                delivery_lat = shipment.get("delivery_latitude", 0)
                delivery_lon = shipment.get("delivery_longitude", 0)
                route_distance += _haversine_distance(prev_lat, prev_lon, delivery_lat, delivery_lon)
                
                delivery_waypoint_id = str(uuid.uuid4())
                store[ROUTE_WAYPOINTS][delivery_waypoint_id] = {
                    "id": delivery_waypoint_id,
                    "route_id": route_id,
                    "shipment_id": shipment["id"],
                    "sequence": sequence,
                    "type": "delivery",
                    "address": shipment.get("delivery_address", ""),
                    "latitude": delivery_lat,
                    "longitude": delivery_lon,
                    "estimated_arrival": None
                }
                sequence += 1
                prev_lat, prev_lon = delivery_lat, delivery_lon
            
            route_distance += _haversine_distance(prev_lat, prev_lon, depot.get("latitude", 0), depot.get("longitude", 0))
            
            waypoint_id = str(uuid.uuid4())
            store[ROUTE_WAYPOINTS][waypoint_id] = {
                "id": waypoint_id,
                "route_id": route_id,
                "shipment_id": None,
                "sequence": sequence,
                "type": "depot",
                "address": depot.get("address", ""),
                "latitude": depot.get("latitude", 0),
                "longitude": depot.get("longitude", 0),
                "estimated_arrival": None
            }
            
            route["total_distance"] = round(route_distance, 2)
            route["total_duration"] = int(route_distance * 2)
            total_distance += route_distance
    
    unassigned = len(shipments) - len(assigned_shipments)
    
    total_before = 0.0
    for shipment in shipments:
        total_before += _haversine_distance(
            depot.get("latitude", 0), depot.get("longitude", 0),
            shipment.get("pickup_latitude", 0), shipment.get("pickup_longitude", 0)
        )
        total_before += _haversine_distance(
            shipment.get("pickup_latitude", 0), shipment.get("pickup_longitude", 0),
            shipment.get("delivery_latitude", 0), shipment.get("delivery_longitude", 0)
        )
        total_before += _haversine_distance(
            shipment.get("delivery_latitude", 0), shipment.get("delivery_longitude", 0),
            depot.get("latitude", 0), depot.get("longitude", 0)
        )
    
    reduction = ((total_before - total_distance) / total_before * 100) if total_before > 0 else 0.0
    
    job["status"] = "completed"
    job["routes_created"] = len(route_ids)
    job["total_distance_before"] = round(total_before, 2)
    job["total_distance_after"] = round(total_distance, 2)
    job["distance_reduction_percent"] = round(reduction, 2)
    job["unassigned_shipments"] = unassigned
    job["route_ids"] = route_ids
    job["completed_at"] = datetime.utcnow()
    
    return job


def get_optimization_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    return store[OPTIMIZATION_JOBS].get(job_id)


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    vehicles = list(store[VEHICLES].values())
    shipments = list(store[SHIPMENTS].values())
    routes = list(store[ROUTES].values())
    
    total_vehicles = len(vehicles)
    available_vehicles = sum(1 for v in vehicles if v.get("status") == "available")
    
    today = date.today()
    today_shipments = [s for s in shipments if s.get("created_at") and s["created_at"].date() == today]
    total_shipments_today = len(today_shipments)
    pending_shipments = sum(1 for s in shipments if s.get("status") == "pending")
    in_transit_shipments = sum(1 for s in shipments if s.get("status") == "in_transit")
    delivered_shipments = sum(1 for s in shipments if s.get("status") == "delivered")
    
    active_routes = sum(1 for r in routes if r.get("status") in ["approved", "in_progress"])
    
    today_routes = [r for r in routes if r.get("scheduled_date") == today]
    total_distance_today = sum(r.get("total_distance", 0) or 0 for r in today_routes)
    
    total_capacity = 0.0
    total_used = 0.0
    for r in routes:
        if r.get("status") in ["approved", "in_progress"]:
            vehicle = store[VEHICLES].get(r.get("vehicle_id", ""))
            if vehicle:
                total_capacity += vehicle.get("capacity_weight", 0)
                route_shipments = [s for s in shipments if s.get("route_id") == r["id"]]
                total_used += sum(s.get("weight", 0) for s in route_shipments)
    
    avg_utilization = (total_used / total_capacity * 100) if total_capacity > 0 else 0.0
    
    return {
        "total_vehicles": total_vehicles,
        "available_vehicles": available_vehicles,
        "total_shipments_today": total_shipments_today,
        "pending_shipments": pending_shipments,
        "in_transit_shipments": in_transit_shipments,
        "delivered_shipments": delivered_shipments,
        "active_routes": active_routes,
        "total_distance_today": round(total_distance_today, 2),
        "average_vehicle_utilization": round(avg_utilization, 2)
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[DEPOTS]:
        return
    
    now = datetime.utcnow()
    
    depot1_id = str(uuid.uuid4())
    store[DEPOTS][depot1_id] = {
        "id": depot1_id,
        "name": "Downtown Distribution Center",
        "code": "DDC-001",
        "address": "123 Main Street, Downtown, NY 10001",
        "latitude": 40.7128,
        "longitude": -74.0060,
        "operating_hours_start": "06:00",
        "operating_hours_end": "22:00",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    depot2_id = str(uuid.uuid4())
    store[DEPOTS][depot2_id] = {
        "id": depot2_id,
        "name": "Suburban Logistics Hub",
        "code": "SLH-002",
        "address": "456 Industrial Park, Brooklyn, NY 11201",
        "latitude": 40.6892,
        "longitude": -73.9857,
        "operating_hours_start": "05:00",
        "operating_hours_end": "23:00",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    depot3_id = str(uuid.uuid4())
    store[DEPOTS][depot3_id] = {
        "id": depot3_id,
        "name": "Airport Freight Terminal",
        "code": "AFT-003",
        "address": "789 Airport Road, Queens, NY 11430",
        "latitude": 40.6413,
        "longitude": -73.7781,
        "operating_hours_start": "00:00",
        "operating_hours_end": "23:59",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    vehicle1_id = str(uuid.uuid4())
    store[VEHICLES][vehicle1_id] = {
        "id": vehicle1_id,
        "name": "Express Van Alpha",
        "license_plate": "NY-EXP-001",
        "capacity_weight": 2000.0,
        "capacity_volume": 15.0,
        "depot_id": depot1_id,
        "status": "available",
        "created_at": now,
        "updated_at": now,
    }
    
    vehicle2_id = str(uuid.uuid4())
    store[VEHICLES][vehicle2_id] = {
        "id": vehicle2_id,
        "name": "Heavy Hauler Beta",
        "license_plate": "NY-HVY-002",
        "capacity_weight": 5000.0,
        "capacity_volume": 40.0,
        "depot_id": depot1_id,
        "status": "available",
        "created_at": now,
        "updated_at": now,
    }
    
    vehicle3_id = str(uuid.uuid4())
    store[VEHICLES][vehicle3_id] = {
        "id": vehicle3_id,
        "name": "City Runner Gamma",
        "license_plate": "NY-CTY-003",
        "capacity_weight": 1500.0,
        "capacity_volume": 10.0,
        "depot_id": depot2_id,
        "status": "available",
        "created_at": now,
        "updated_at": now,
    }
    
    vehicle4_id = str(uuid.uuid4())
    store[VEHICLES][vehicle4_id] = {
        "id": vehicle4_id,
        "name": "Freight Master Delta",
        "license_plate": "NY-FRT-004",
        "capacity_weight": 8000.0,
        "capacity_volume": 60.0,
        "depot_id": depot3_id,
        "status": "in_transit",
        "created_at": now,
        "updated_at": now,
    }
    
    shipment1_id = str(uuid.uuid4())
    store[SHIPMENTS][shipment1_id] = {
        "id": shipment1_id,
        "reference": "SHP-000001",
        "customer_name": "Tech Solutions Inc.",
        "weight": 150.0,
        "volume": 1.2,
        "pickup_address": "100 Tech Park, Manhattan, NY 10010",
        "pickup_latitude": 40.7420,
        "pickup_longitude": -73.9876,
        "delivery_address": "200 Business Plaza, Bronx, NY 10451",
        "delivery_latitude": 40.8176,
        "delivery_longitude": -73.9219,
        "delivery_deadline": now + timedelta(days=1),
        "priority": "high",
        "status": "pending",
        "depot_id": depot1_id,
        "route_id": None,
        "notes": "Handle with care - electronic equipment",
        "created_at": now,
        "updated_at": now,
    }
    
    shipment2_id = str(uuid.uuid4())
    store[SHIPMENTS][shipment2_id] = {
        "id": shipment2_id,
        "reference": "SHP-000002",
        "customer_name": "Fresh Foods Market",
        "weight": 500.0,
        "volume": 3.5,
        "pickup_address": "50 Farm Road, Staten Island, NY 10301",
        "pickup_latitude": 40.6424,
        "pickup_longitude": -74.0764,
        "delivery_address": "300 Grocery Lane, Brooklyn, NY 11215",
        "delivery_latitude": 40.6628,
        "delivery_longitude": -73.9828,
        "delivery_deadline": now + timedelta(hours=6),
        "priority": "urgent",
        "status": "pending",
        "depot_id": depot2_id,
        "route_id": None,
        "notes": "Temperature sensitive - keep refrigerated",
        "created_at": now,
        "updated_at": now,
    }
    
    shipment3_id = str(uuid.uuid4())
    store[SHIPMENTS][shipment3_id] = {
        "id": shipment3_id,
        "reference": "SHP-000003",
        "customer_name": "Office Supplies Co.",
        "weight": 75.0,
        "volume": 0.8,
        "pickup_address": "25 Warehouse Ave, Queens, NY 11101",
        "pickup_latitude": 40.7472,
        "pickup_longitude": -73.9438,
        "delivery_address": "400 Corporate Center, Manhattan, NY 10022",
        "delivery_latitude": 40.7587,
        "delivery_longitude": -73.9699,
        "delivery_deadline": now + timedelta(days=3),
        "priority": "normal",
        "status": "pending",
        "depot_id": depot1_id,
        "route_id": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    shipment4_id = str(uuid.uuid4())
    store[SHIPMENTS][shipment4_id] = {
        "id": shipment4_id,
        "reference": "SHP-000004",
        "customer_name": "Medical Supplies Ltd.",
        "weight": 200.0,
        "volume": 2.0,
        "pickup_address": "60 Pharma Drive, Queens, NY 11435",
        "pickup_latitude": 40.6976,
        "pickup_longitude": -73.8072,
        "delivery_address": "500 Hospital Way, Bronx, NY 10467",
        "delivery_latitude": 40.8796,
        "delivery_longitude": -73.8640,
        "delivery_deadline": now + timedelta(hours=12),
        "priority": "urgent",
        "status": "pending",
        "depot_id": depot3_id,
        "route_id": None,
        "notes": "Critical medical supplies - priority handling required",
        "created_at": now,
        "updated_at": now,
    }
    
    shipment5_id = str(uuid.uuid4())
    store[SHIPMENTS][shipment5_id] = {
        "id": shipment5_id,
        "reference": "SHP-000005",
        "customer_name": "Home Decor Store",
        "weight": 300.0,
        "volume": 4.5,
        "pickup_address": "75 Furniture Plaza, Brooklyn, NY 11220",
        "pickup_latitude": 40.6462,
        "pickup_longitude": -74.0098,
        "delivery_address": "600 Retail Row, Manhattan, NY 10003",
        "delivery_latitude": 40.7317,
        "delivery_longitude": -73.9892,
        "delivery_deadline": now + timedelta(days=5),
        "priority": "low",
        "status": "pending",
        "depot_id": depot2_id,
        "route_id": None,
        "notes": "Fragile items - furniture and decor",
        "created_at": now,
        "updated_at": now,
    }