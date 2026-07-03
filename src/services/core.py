import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Dict
from decimal import Decimal
from src.schemas import OrderCreate, OrderUpdate, VendorCreate, VendorUpdate, DeliveryCreate, DeliveryUpdate
from src.database import get_store

# Collection keys
ORDERS_COLLECTION = "orders"
VENDORS_COLLECTION = "vendors"
DELIVERIES_COLLECTION = "deliveries"

# Helper functions for sequential numbers
def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store[ORDERS_COLLECTION])
    return f"ORD-{count + 1:03d}"

def _next_delivery_number(store: dict[str, Any]) -> str:
    count = len(store[DELIVERIES_COLLECTION])
    return f"DEL-{count + 1:03d}"

# Mock data for driver names (since we don't have a drivers table)
MOCK_DRIVERS = {
    "driver-001": "Marco Rodriguez",
    "driver-002": "Sarah Chen",
    "driver-003": "Ahmed Hassan",
    "driver-004": "Lisa Thompson",
    "driver-005": "Carlos Mendez"
}

# Order functions
def create_order(store: dict[str, Any], data: OrderCreate) -> dict:
    # Validate vendor exists
    vendor = store[VENDORS_COLLECTION].get(data.vendor_id)
    if not vendor:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Vendor not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    commission_rate = data.commission_rate or vendor.get("commission_rate", Decimal("0"))
    commission_amount = (data.total_amount * commission_rate) / Decimal("100")
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        "vendor_id": data.vendor_id,
        "vendor_name": vendor["name"],
        "customer_name": data.customer_name,
        "customer_phone": data.customer_phone,
        "customer_email": data.customer_email,
        "delivery_address": data.delivery_address,
        "delivery_date": data.delivery_date,
        "event_type": data.event_type,
        "guest_count": data.guest_count,
        "items": data.items,
        "special_instructions": data.special_instructions,
        "status": "pending",
        "total_amount": data.total_amount,
        "commission_rate": commission_rate,
        "commission_amount": commission_amount,
        "created_at": now,
        "updated_at": now
    }
    store[ORDERS_COLLECTION][record_id] = record
    return record

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Ensure vendor_name is populated
    vendor = store[VENDORS_COLLECTION].get(order["vendor_id"])
    if vendor:
        order["vendor_name"] = vendor["name"]
    
    return order

def get_orders(store: dict[str, Any], status: Optional[str] = None, vendor_id: Optional[str] = None,
               customer_name: Optional[str] = None, date_from: Optional[date] = None,
               date_to: Optional[date] = None, sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ORDERS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    
    if customer_name:
        customer_name_lower = customer_name.lower()
        items = [i for i in items if customer_name_lower in str(i.get("customer_name", "")).lower()]
    
    if date_from:
        items = [i for i in items if i.get("delivery_date") and i["delivery_date"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("delivery_date") and i["delivery_date"].date() <= date_to]
    
    # Ensure vendor_name is populated for all orders
    for item in items:
        vendor = store[VENDORS_COLLECTION].get(item["vendor_id"])
        if vendor:
            item["vendor_name"] = vendor["name"]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "delivery_date":
        items.sort(key=lambda i: i.get("delivery_date") or datetime.min, reverse=reverse)
    elif sort_by == "total_amount":
        items.sort(key=lambda i: float(i.get("total_amount", 0)), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    record = store[ORDERS_COLLECTION].get(order_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate commission amount if total_amount or commission_rate changed
    if "total_amount" in update_data or "commission_rate" in update_data:
        total_amount = record.get("total_amount", Decimal("0"))
        commission_rate = record.get("commission_rate", Decimal("0"))
        record["commission_amount"] = (total_amount * commission_rate) / Decimal("100")
    
    record["updated_at"] = datetime.utcnow()
    return record

def update_order_status(store: dict[str, Any], order_id: str, status: str) -> Optional[dict]:
    record = store[ORDERS_COLLECTION].get(order_id)
    if not record:
        return None
    
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    return record

# Vendor functions
def create_vendor(store: dict[str, Any], data: VendorCreate) -> dict:
    # Check email uniqueness
    for vendor in store[VENDORS_COLLECTION].values():
        if vendor["email"] == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "segment": data.segment,
        "contact_person": data.contact_person,
        "phone": data.phone,
        "email": data.email,
        "address": data.address,
        "city": data.city,
        "cuisine_types": data.cuisine_types,
        "capacity": data.capacity,
        "status": "pending",
        "commission_rate": data.commission_rate,
        "rating": None,
        "specialties": data.specialties,
        "certifications": data.certifications,
        "total_orders": 0,
        "created_at": now,
        "updated_at": now
    }
    store[VENDORS_COLLECTION][record_id] = record
    return record

def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    vendor = store[VENDORS_COLLECTION].get(vendor_id)
    if not vendor:
        return None
    
    # Calculate total orders
    total_orders = sum(1 for order in store[ORDERS_COLLECTION].values() 
                      if order.get("vendor_id") == vendor_id)
    vendor["total_orders"] = total_orders
    
    return vendor

def get_vendors(store: dict[str, Any], status: Optional[str] = None, segment: Optional[str] = None,
                city: Optional[str] = None, search: Optional[str] = None, sort_by: str = "name",
                order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[VENDORS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if segment:
        items = [i for i in items if i.get("segment") == segment]
    
    if city:
        items = [i for i in items if i.get("city") == city]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Calculate total orders for each vendor
    for item in items:
        total_orders = sum(1 for order in store[ORDERS_COLLECTION].values() 
                          if order.get("vendor_id") == item["id"])
        item["total_orders"] = total_orders
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "rating":
        items.sort(key=lambda i: float(i.get("rating") or 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get("name", "")), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_vendor(store: dict[str, Any], vendor_id: str, data: VendorUpdate) -> Optional[dict]:
    record = store[VENDORS_COLLECTION].get(vendor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data and update_data["email"] != record["email"]:
        for vendor in store[VENDORS_COLLECTION].values():
            if vendor["id"] != vendor_id and vendor["email"] == update_data["email"]:
                from fastapi import HTTPException
                raise HTTPException(status_code=400, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Delivery functions
def create_delivery(store: dict[str, Any], data: DeliveryCreate) -> dict:
    # Validate order exists
    order = store[ORDERS_COLLECTION].get(data.order_id)
    if not order:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Order not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Use delivery address from order if delivery_location not provided
    delivery_location = data.delivery_location or order.get("delivery_address")
    
    record = {
        "id": record_id,
        "delivery_number": _next_delivery_number(store),
        "order_id": data.order_id,
        "order_number": order.get("order_number", ""),
        "driver_id": data.driver_id,
        "driver_name": MOCK_DRIVERS.get(data.driver_id, "Unknown Driver"),
        "vehicle_type": data.vehicle_type,
        "status": "assigned",
        "scheduled_time": data.scheduled_time,
        "actual_pickup_time": None,
        "estimated_arrival": None,
        "actual_delivery_time": None,
        "pickup_location": data.pickup_location,
        "delivery_location": delivery_location,
        "current_location": None,
        "current_temperature": None,
        "special_handling": data.special_handling,
        "delivery_notes": None,
        "created_at": now,
        "updated_at": now
    }
    store[DELIVERIES_COLLECTION][record_id] = record
    return record

def get_delivery(store: dict[str, Any], delivery_id: str) -> Optional[dict]:
    delivery = store[DELIVERIES_COLLECTION].get(delivery_id)
    if not delivery:
        return None
    
    # Ensure order_number and driver_name are populated
    order = store[ORDERS_COLLECTION].get(delivery["order_id"])
    if order:
        delivery["order_number"] = order["order_number"]
    
    delivery["driver_name"] = MOCK_DRIVERS.get(delivery["driver_id"], "Unknown Driver")
    
    return delivery

def get_deliveries(store: dict[str, Any], status: Optional[str] = None, driver_id: Optional[str] = None,
                   vehicle_type: Optional[str] = None, date_from: Optional[date] = None,
                   date_to: Optional[date] = None, sort_by: str = "scheduled_time", order: str = "asc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DELIVERIES_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if driver_id:
        items = [i for i in items if i.get("driver_id") == driver_id]
    
    if vehicle_type:
        items = [i for i in items if i.get("vehicle_type") == vehicle_type]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"].date() <= date_to]
    
    # Ensure order_number and driver_name are populated
    for item in items:
        order = store[ORDERS_COLLECTION].get(item["order_id"])
        if order:
            item["order_number"] = order["order_number"]
        item["driver_name"] = MOCK_DRIVERS.get(item["driver_id"], "Unknown Driver")
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "estimated_arrival":
        items.sort(key=lambda i: i.get("estimated_arrival") or datetime.max, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("scheduled_time") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_delivery(store: dict[str, Any], delivery_id: str, data: DeliveryUpdate) -> Optional[dict]:
    record = store[DELIVERIES_COLLECTION].get(delivery_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    # Update driver name if driver_id changed
    if "driver_id" in update_data:
        record["driver_name"] = MOCK_DRIVERS.get(record["driver_id"], "Unknown Driver")
    
    record["updated_at"] = datetime.utcnow()
    return record

def update_delivery_status(store: dict[str, Any], delivery_id: str, status: str,
                          location: Optional[dict] = None, temperature: Optional[float] = None,
                          notes: Optional[str] = None) -> Optional[dict]:
    record = store[DELIVERIES_COLLECTION].get(delivery_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["status"] = status
    
    # Update location and temperature if provided
    if location:
        record["current_location"] = location
    
    if temperature is not None:
        record["current_temperature"] = temperature
    
    if notes:
        record["delivery_notes"] = notes
    
    # Auto-set timestamps for key status changes
    if status == "picked_up" and not record.get("actual_pickup_time"):
        record["actual_pickup_time"] = now
        # Set estimated arrival (2 hours from pickup for example)
        record["estimated_arrival"] = now + timedelta(hours=2)
    elif status == "delivered" and not record.get("actual_delivery_time"):
        record["actual_delivery_time"] = now
    
    record["updated_at"] = now
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed vendors first (since orders depend on them)
    if not store[VENDORS_COLLECTION]:
        vendors_data = [
            {
                "name": "La Bernardin Fine Dining",
                "segment": "premium_fine_dining",
                "contact_person": "Jean-Claude Dubois",
                "phone": "+1-212-555-0101",
                "email": "contact@labernadin.com",
                "address": "155 W 51st St, New York, NY 10019",
                "city": "New York",
                "cuisine_types": "French, Seafood",
                "capacity": 200,
                "commission_rate": Decimal("20.0"),
                "specialties": "Michelin-starred seafood cuisine, wine pairing",
                "certifications": "Michelin 3-star, James Beard Award"
            },
            {
                "name": "Elite Event Catering Co",
                "segment": "event_caterers",
                "contact_person": "Maria Rodriguez",
                "phone": "+1-212-555-0102",
                "email": "events@elitecatering.com",
                "address": "75 9th Ave, New York, NY 10011",
                "city": "New York",
                "cuisine_types": "International, Contemporary American",
                "capacity": 500,
                "commission_rate": Decimal("18.5"),
                "specialties": "Corporate events, wedding catering, cocktail receptions",
                "certifications": "HACCP Certified, Kosher Certified"
            },
            {
                "name": "Artisanal Vegan Kitchen",
                "segment": "niche_specialists",
                "contact_person": "David Chen",
                "phone": "+1-212-555-0103",
                "email": "info@artisanalvegan.com",
                "address": "234 E 4th St, New York, NY 10009",
                "city": "New York",
                "cuisine_types": "Vegan, Plant-based",
                "capacity": 150,
                "commission_rate": Decimal("17.0"),
                "specialties": "Gourmet vegan cuisine, allergen-free options",
                "certifications": "Vegan Certified, Organic Certified"
            },
            {
                "name": "Rising Star Bistro",
                "segment": "emerging_premium",
                "contact_person": "Sarah Kim",
                "phone": "+1-212-555-0104",
                "email": "hello@risingstarbistro.com",
                "address": "456 Brooklyn Ave, Brooklyn, NY 11215",
                "city": "New York",
                "cuisine_types": "Modern American, Farm-to-table",
                "capacity": 100,
                "commission_rate": Decimal("16.0"),
                "specialties": "Locally sourced ingredients, seasonal menus",
                "certifications": "Sustainable Restaurant Certified"
            }
        ]
        
        for vendor_data in vendors_data:
            create_vendor(store, VendorCreate(**vendor_data))
    
    # Seed orders
    if not store[ORDERS_COLLECTION]:
        vendor_ids = list(store[VENDORS_COLLECTION].keys())
        base_date = datetime.utcnow()
        
        orders_data = [
            {
                "vendor_id": vendor_ids[0],
                "customer_name": "Goldman Sachs Events",
                "customer_phone": "+1-212-555-1001",
                "customer_email": "events@goldmansachs.com",
                "delivery_address": "200 West St, New York, NY 10282",
                "delivery_date": base_date + timedelta(days=3),
                "event_type": "corporate",
                "guest_count": 150,
                "items": "3-course tasting menu, wine pairing, vegetarian options",
                "special_instructions": "Setup required by 6 PM, dietary restrictions list attached",
                "total_amount": Decimal("15000.00"),
                "commission_rate": Decimal("20.0")
            },
            {
                "vendor_id": vendor_ids[1],
                "customer_name": "Madison Wedding Planners",
                "customer_phone": "+1-212-555-1002",
                "customer_email": "madison@weddingplanners.com",
                "delivery_address": "Central Park Boathouse, New York, NY 10019",
                "delivery_date": base_date + timedelta(days=7),
                "event_type": "wedding",
                "guest_count": 200,
                "items": "Cocktail hour appetizers, 4-course dinner, wedding cake service",
                "special_instructions": "White glove service, coordination with venue staff required",
                "total_amount": Decimal("25000.00"),
                "commission_rate": Decimal("18.5")
            },
            {
                "vendor_id": vendor_ids[2],
                "customer_name": "Tech Summit NYC",
                "customer_phone": "+1-212-555-1003",
                "customer_email": "catering@techsummit.com",
                "delivery_address": "Jacob Javits Center, New York, NY 10001",
                "delivery_date": base_date + timedelta(days=14),
                "event_type": "conference",
                "guest_count": 300,
                "items": "Vegan lunch boxes, plant-based snacks, cold-pressed juices",
                "special_instructions": "All items must be clearly labeled for allergens",
                "total_amount": Decimal("8500.00"),
                "commission_rate": Decimal("17.0")
            }
        ]
        
        for order_data in orders_data:
            create_order(store, OrderCreate(**order_data))
    
    # Seed deliveries
    if not store[DELIVERIES_COLLECTION]:
        order_ids = list(store[ORDERS_COLLECTION].keys())
        driver_ids = list(MOCK_DRIVERS.keys())
        base_time = datetime.utcnow()
        
        deliveries_data = [
            {
                "order_id": order_ids[0],
                "driver_id": driver_ids[0],
                "vehicle_type": "premium_van",
                "scheduled_time": base_time + timedelta(days=3, hours=16),
                "pickup_location": "155 W 51st St, New York, NY 10019",
                "special_handling": "Temperature controlled transport, fragile items"
            },
            {
                "order_id": order_ids[1],
                "driver_id": driver_ids[1],
                "vehicle_type": "setup_truck",
                "scheduled_time": base_time + timedelta(days=7, hours=12),
                "pickup_location": "75 9th Ave, New York, NY 10011",
                "special_handling": "Full setup service, linens and tableware included"
            },
            {
                "order_id": order_ids[2],
                "driver_id": driver_ids[2],
                "vehicle_type": "refrigerated_unit",
                "scheduled_time": base_time + timedelta(days=14, hours=10),
                "pickup_location": "234 E 4th St, New York, NY 10009",
                "special_handling": "Temperature monitoring required, maintain 35-40°F"
            }
        ]
        
        for delivery_data in deliveries_data:
            create_delivery(store, DeliveryCreate(**delivery_data))