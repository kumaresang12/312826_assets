import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    ShipmentRequest, ShipmentUpdate,
    CarrierRequest, CarrierUpdate,
    TrackingEventRequest
)

_SHIPMENTS_COLLECTION = "shipments"
_CARRIERS_COLLECTION = "carriers"
_TRACKING_EVENTS_COLLECTION = "tracking_events"

# Shipment functions
def _next_shipment_number(store: dict[str, Any]) -> str:
    count = len(store[_SHIPMENTS_COLLECTION])
    return f"SHP-{count + 1:04d}"

def create_shipment(store: dict[str, Any], data: ShipmentRequest) -> dict:
    # Validate pickup_date <= delivery_date
    if data.pickup_date > data.delivery_date:
        raise ValueError("Pickup date must be before or equal to delivery date")
    
    # Validate carrier exists if provided
    if data.carrier_id:
        carrier = get_carrier(store, data.carrier_id)
        if not carrier or carrier.get("status") != "ACTIVE":
            raise ValueError("Carrier not found or inactive")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "shipment_number": _next_shipment_number(store),
        **data.model_dump(),
        "status": "PENDING",
        "tracking_number": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add carrier_name if carrier_id is provided
    if data.carrier_id:
        carrier = get_carrier(store, data.carrier_id)
        record["carrier_name"] = carrier["name"] if carrier else None
    else:
        record["carrier_name"] = None
    
    store[_SHIPMENTS_COLLECTION][record_id] = record
    return record

def get_shipment(store: dict[str, Any], shipment_id: str) -> Optional[dict]:
    record = store[_SHIPMENTS_COLLECTION].get(shipment_id)
    if record:
        # Enrich with carrier_name
        if record.get("carrier_id"):
            carrier = get_carrier(store, record["carrier_id"])
            record["carrier_name"] = carrier["name"] if carrier else None
    return record

def get_shipments(store: dict[str, Any], status: str = None, carrier_id: str = None,
                  search: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SHIPMENTS_COLLECTION].values())
    
    # Enrich with carrier names
    for item in items:
        if item.get("carrier_id"):
            carrier = get_carrier(store, item["carrier_id"])
            item["carrier_name"] = carrier["name"] if carrier else None
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by carrier_id
    if carrier_id:
        items = [i for i in items if i.get("carrier_id") == carrier_id]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("shipment_number", "")).lower() or
                search_lower in str(i.get("origin_address", "")).lower() or
                search_lower in str(i.get("destination_address", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "delivery_date":
        items.sort(key=lambda i: i.get("delivery_date") or date.min, reverse=reverse)
    elif sort_by == "shipment_number":
        items.sort(key=lambda i: i.get("shipment_number", ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "shipments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_shipment(store: dict[str, Any], shipment_id: str, data: ShipmentRequest) -> Optional[dict]:
    record = store[_SHIPMENTS_COLLECTION].get(shipment_id)
    if not record:
        return None
    
    # Validate pickup_date <= delivery_date
    pickup_date = data.pickup_date
    delivery_date = data.delivery_date
    if pickup_date > delivery_date:
        raise ValueError("Pickup date must be before or equal to delivery date")
    
    # Validate carrier exists if provided
    if data.carrier_id:
        carrier = get_carrier(store, data.carrier_id)
        if not carrier or carrier.get("status") != "ACTIVE":
            raise ValueError("Carrier not found or inactive")
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    
    # Update carrier_name
    if data.carrier_id:
        carrier = get_carrier(store, data.carrier_id)
        record["carrier_name"] = carrier["name"] if carrier else None
    else:
        record["carrier_name"] = None
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_shipment(store: dict[str, Any], shipment_id: str) -> bool:
    if shipment_id not in store[_SHIPMENTS_COLLECTION]:
        return False
    
    # Delete related tracking events
    tracking_events = list(store[_TRACKING_EVENTS_COLLECTION].values())
    for event in tracking_events:
        if event.get("shipment_id") == shipment_id:
            del store[_TRACKING_EVENTS_COLLECTION][event["id"]]
    
    del store[_SHIPMENTS_COLLECTION][shipment_id]
    return True

# Carrier functions
def create_carrier(store: dict[str, Any], data: CarrierRequest) -> dict:
    # Check for unique name and email
    for carrier in store[_CARRIERS_COLLECTION].values():
        if carrier.get("name") == data.name:
            raise ValueError("Carrier name must be unique")
        if carrier.get("contact_email") == data.contact_email:
            raise ValueError("Carrier email must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "ACTIVE",
        "rating": Decimal("0.0"),
        "total_shipments": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CARRIERS_COLLECTION][record_id] = record
    return record

def get_carrier(store: dict[str, Any], carrier_id: str) -> Optional[dict]:
    record = store[_CARRIERS_COLLECTION].get(carrier_id)
    if record:
        # Calculate total_shipments
        shipments = [s for s in store[_SHIPMENTS_COLLECTION].values() 
                    if s.get("carrier_id") == carrier_id]
        record["total_shipments"] = len(shipments)
    return record

def get_carriers(store: dict[str, Any], status: str = None, search: str = None,
                sort_by: str = "name", order: str = "asc") -> list:
    items = list(store[_CARRIERS_COLLECTION].values())
    
    # Calculate total_shipments for each carrier
    for item in items:
        shipments = [s for s in store[_SHIPMENTS_COLLECTION].values() 
                    if s.get("carrier_id") == item["id"]]
        item["total_shipments"] = len(shipments)
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("contact_email", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)
    elif sort_by == "rating":
        items.sort(key=lambda i: i.get("rating") or Decimal("0"), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    return items

def update_carrier(store: dict[str, Any], carrier_id: str, data: CarrierRequest) -> Optional[dict]:
    record = store[_CARRIERS_COLLECTION].get(carrier_id)
    if not record:
        return None
    
    # Check for unique name and email (excluding current record)
    for cid, carrier in store[_CARRIERS_COLLECTION].items():
        if cid != carrier_id:
            if carrier.get("name") == data.name:
                raise ValueError("Carrier name must be unique")
            if carrier.get("contact_email") == data.contact_email:
                raise ValueError("Carrier email must be unique")
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_carrier(store: dict[str, Any], carrier_id: str) -> bool:
    if carrier_id not in store[_CARRIERS_COLLECTION]:
        return False
    
    # Check for active shipments
    active_shipments = [s for s in store[_SHIPMENTS_COLLECTION].values()
                       if s.get("carrier_id") == carrier_id and s.get("status") == "IN_TRANSIT"]
    
    if active_shipments:
        raise ValueError("Cannot delete carrier with active shipments")
    
    # Set carrier_id to None for all shipments
    for shipment in store[_SHIPMENTS_COLLECTION].values():
        if shipment.get("carrier_id") == carrier_id:
            shipment["carrier_id"] = None
            shipment["carrier_name"] = None
    
    del store[_CARRIERS_COLLECTION][carrier_id]
    return True

# Tracking Event functions
def create_tracking_event(store: dict[str, Any], data: TrackingEventRequest) -> dict:
    # Validate shipment exists
    shipment = get_shipment(store, data.shipment_id)
    if not shipment:
        raise ValueError("Shipment not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "timestamp": now,
    }
    
    store[_TRACKING_EVENTS_COLLECTION][record_id] = record
    
    # Update shipment status based on event type
    if data.event_type == "PICKUP":
        shipment["status"] = "IN_TRANSIT"
        shipment["updated_at"] = now
    elif data.event_type == "DELIVERY":
        shipment["status"] = "DELIVERED"
        shipment["updated_at"] = now
    
    return record

def get_shipment_tracking(store: dict[str, Any], shipment_id: str) -> list:
    events = [e for e in store[_TRACKING_EVENTS_COLLECTION].values()
              if e.get("shipment_id") == shipment_id]
    
    # Sort by timestamp descending
    events.sort(key=lambda e: e.get("timestamp") or datetime.min, reverse=True)
    return events

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], period: str = "30d") -> dict:
    # Calculate period start date
    today = date.today()
    if period == "7d":
        period_start = today - timedelta(days=7)
    elif period == "90d":
        period_start = today - timedelta(days=90)
    else:  # 30d default
        period_start = today - timedelta(days=30)
    
    # Get all shipments
    all_shipments = list(store[_SHIPMENTS_COLLECTION].values())
    
    # Filter shipments by period
    period_shipments = []
    for shipment in all_shipments:
        created_date = shipment.get("created_at")
        if created_date and created_date.date() >= period_start:
            period_shipments.append(shipment)
    
    # Calculate stats
    total_shipments = len(period_shipments)
    active_shipments = len([s for s in period_shipments if s.get("status") == "IN_TRANSIT"])
    delivered_shipments = len([s for s in period_shipments if s.get("status") == "DELIVERED"])
    
    # Calculate on-time percentage
    on_time_count = 0
    delivered_count = 0
    for shipment in period_shipments:
        if shipment.get("status") == "DELIVERED":
            delivered_count += 1
            # Find delivery event
            delivery_events = [e for e in store[_TRACKING_EVENTS_COLLECTION].values()
                             if e.get("shipment_id") == shipment["id"] and e.get("event_type") == "DELIVERY"]
            if delivery_events:
                delivery_event = max(delivery_events, key=lambda e: e.get("timestamp", datetime.min))
                delivery_date = delivery_event.get("timestamp").date()
                expected_date = shipment.get("delivery_date")
                if delivery_date <= expected_date:
                    on_time_count += 1
    
    on_time_percentage = Decimal(str(on_time_count / delivered_count * 100)) if delivered_count > 0 else Decimal("0")
    
    # Get total carriers
    total_carriers = len(store[_CARRIERS_COLLECTION])
    
    # Get recent shipments (last 5)
    recent_shipments = sorted(all_shipments, 
                            key=lambda s: s.get("created_at") or datetime.min, 
                            reverse=True)[:5]
    
    # Enrich recent shipments with carrier names
    for shipment in recent_shipments:
        if shipment.get("carrier_id"):
            carrier = get_carrier(store, shipment["carrier_id"])
            shipment["carrier_name"] = carrier["name"] if carrier else None
    
    return {
        "total_shipments": total_shipments,
        "active_shipments": active_shipments,
        "delivered_shipments": delivered_shipments,
        "total_carriers": total_carriers,
        "on_time_percentage": on_time_percentage,
        "recent_shipments": recent_shipments
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed carriers first
    if not store[_CARRIERS_COLLECTION]:
        carriers_data = [
            {
                "name": "Global Logistics Inc",
                "contact_email": "dispatch@globallogistics.com",
                "contact_phone": "+1-555-0101",
                "address": "123 Logistics Blvd, Transport City, TC 12345",
                "equipment_types": ["DRY_VAN", "REFRIGERATED"],
                "service_areas": ["North America", "Mexico"],
                "notes": "Reliable carrier with excellent track record"
            },
            {
                "name": "Express Freight Solutions",
                "contact_email": "operations@expressfreight.com", 
                "contact_phone": "+1-555-0102",
                "address": "456 Freight Ave, Shipping Town, ST 67890",
                "equipment_types": ["FLATBED", "DRY_VAN"],
                "service_areas": ["United States", "Canada"],
                "notes": "Specializes in oversized cargo"
            },
            {
                "name": "Regional Transport Co",
                "contact_email": "info@regionaltrans.com",
                "contact_phone": "+1-555-0103",
                "address": "789 Transport Way, Haul City, HC 13579",
                "equipment_types": ["DRY_VAN"],
                "service_areas": ["Midwest", "Southeast"],
                "notes": "Cost-effective regional shipping"
            }
        ]
        
        for carrier_data in carriers_data:
            from src.schemas import CarrierRequest
            create_carrier(store, CarrierRequest(**carrier_data))
    
    # Seed shipments
    if not store[_SHIPMENTS_COLLECTION]:
        carrier_ids = list(store[_CARRIERS_COLLECTION].keys())
        today = date.today()
        
        shipments_data = [
            {
                "origin_address": "1000 Manufacturing St, Production City, PC 11111",
                "destination_address": "2000 Retail Rd, Consumer Town, CT 22222", 
                "pickup_date": today + timedelta(days=1),
                "delivery_date": today + timedelta(days=5),
                "weight": Decimal("2500.50"),
                "volume": Decimal("150.25"),
                "carrier_id": carrier_ids[0] if carrier_ids else None,
                "commodity": "Electronics",
                "special_instructions": "Handle with care - fragile items"
            },
            {
                "origin_address": "3000 Warehouse Blvd, Storage City, SC 33333",
                "destination_address": "4000 Distribution Dr, Delivery Town, DT 44444",
                "pickup_date": today + timedelta(days=2),
                "delivery_date": today + timedelta(days=7),
                "weight": Decimal("5000.00"),
                "volume": Decimal("300.00"),
                "carrier_id": carrier_ids[1] if len(carrier_ids) > 1 else None,
                "commodity": "Automotive Parts",
                "special_instructions": "Temperature controlled transport required"
            },
            {
                "origin_address": "5000 Factory Lane, Industrial Park, IP 55555",
                "destination_address": "6000 Store Front St, Market Square, MS 66666",
                "pickup_date": today - timedelta(days=3),
                "delivery_date": today + timedelta(days=2),
                "weight": Decimal("1200.75"),
                "volume": Decimal("85.50"),
                "carrier_id": carrier_ids[2] if len(carrier_ids) > 2 else None,
                "commodity": "Textiles",
                "special_instructions": None
            },
            {
                "origin_address": "7000 Supply Chain Ave, Logistics Hub, LH 77777",
                "destination_address": "8000 Customer Cir, Service Center, SC 88888",
                "pickup_date": today - timedelta(days=10),
                "delivery_date": today - timedelta(days=5),
                "weight": Decimal("3750.25"),
                "volume": Decimal("200.75"),
                "carrier_id": carrier_ids[0] if carrier_ids else None,
                "commodity": "Medical Supplies",
                "special_instructions": "Urgent delivery - healthcare critical"
            }
        ]
        
        for shipment_data in shipments_data:
            from src.schemas import ShipmentRequest
            shipment = create_shipment(store, ShipmentRequest(**shipment_data))
            
            # Add some tracking events for variety
            if shipment_data["pickup_date"] <= today:
                # Add pickup event
                from src.schemas import TrackingEventRequest
                pickup_event = TrackingEventRequest(
                    shipment_id=shipment["id"],
                    event_type="PICKUP",
                    location=shipment_data["origin_address"].split(",")[1].strip(),
                    notes="Package picked up successfully"
                )
                create_tracking_event(store, pickup_event)
                
                # Add delivery event if past delivery date
                if shipment_data["delivery_date"] <= today:
                    delivery_event = TrackingEventRequest(
                        shipment_id=shipment["id"],
                        event_type="DELIVERY",
                        location=shipment_data["destination_address"].split(",")[1].strip(),
                        notes="Package delivered to recipient"
                    )
                    create_tracking_event(store, delivery_event)