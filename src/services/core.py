import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    CreateBookingRequest, UpdateBookingRequest,
    CreateCustomerRequest, UpdateCustomerRequest,
    CreatePricingRuleRequest, UpdatePricingRuleRequest,
    PricingEstimateRequest, PricingEstimateResponse, PricingBreakdownItem
)
from src.database import get_store

_BOOKINGS = "bookings"
_CUSTOMERS = "customers"
_PRICING_RULES = "pricing_rules"

# Booking functions
def _next_booking_reference(store: dict[str, Any]) -> str:
    count = len(store[_BOOKINGS])
    return f"BK-{count + 1:06d}"

def create_booking(store: dict[str, Any], data: CreateBookingRequest) -> dict:
    # Validate customer exists
    if data.customer_id not in store[_CUSTOMERS]:
        raise ValueError("Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate total amount
    estimate_req = PricingEstimateRequest(
        pickup_address=data.pickup_address,
        delivery_address=data.delivery_address,
        shipment_type=data.shipment_type,
        weight_kg=data.weight_kg,
        length_cm=data.length_cm,
        width_cm=data.width_cm,
        height_cm=data.height_cm,
        special_handling=data.special_handling,
        declared_value=data.declared_value
    )
    estimate = calculate_pricing_estimate(store, estimate_req)
    
    record = {
        "id": record_id,
        "reference_number": _next_booking_reference(store),
        "customer_id": data.customer_id,
        "pickup_address": data.pickup_address,
        "delivery_address": data.delivery_address,
        "pickup_date": data.pickup_date,
        "delivery_date": data.delivery_date,
        "shipment_type": data.shipment_type,
        "weight_kg": float(data.weight_kg),
        "length_cm": float(data.length_cm) if data.length_cm else None,
        "width_cm": float(data.width_cm) if data.width_cm else None,
        "height_cm": float(data.height_cm) if data.height_cm else None,
        "special_handling": data.special_handling or [],
        "description": data.description,
        "declared_value": float(data.declared_value) if data.declared_value else None,
        "status": "DRAFT",
        "total_amount": float(estimate.total_amount),
        "created_at": now,
        "updated_at": now,
    }
    store[_BOOKINGS][record_id] = record
    return _enrich_booking_with_customer_name(store, record)

def get_bookings(store: dict[str, Any], status: str = None, customer_id: str = None,
                reference_number: str = None, date_from: date = None, date_to: date = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_BOOKINGS].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if reference_number:
        items = [i for i in items if reference_number.lower() in i.get("reference_number", "").lower()]
    if date_from:
        items = [i for i in items if i.get("pickup_date") and i["pickup_date"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("pickup_date") and i["pickup_date"].date() <= date_to]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with customer names
    enriched = [_enrich_booking_with_customer_name(store, booking) for booking in paginated]
    
    return {
        "data": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_booking(store: dict[str, Any], booking_id: str) -> Optional[dict]:
    booking = store[_BOOKINGS].get(booking_id)
    if booking:
        return _enrich_booking_with_customer_name(store, booking)
    return None

def update_booking(store: dict[str, Any], booking_id: str, data: UpdateBookingRequest) -> Optional[dict]:
    booking = store[_BOOKINGS].get(booking_id)
    if not booking:
        return None
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ["weight_kg", "length_cm", "width_cm", "height_cm", "declared_value"] and value is not None:
            booking[field] = float(value)
        else:
            booking[field] = value
    
    # Recalculate total if pricing-related fields changed
    pricing_fields = {"pickup_address", "delivery_address", "shipment_type", "weight_kg", 
                     "length_cm", "width_cm", "height_cm", "special_handling", "declared_value"}
    if any(field in update_data for field in pricing_fields):
        estimate_req = PricingEstimateRequest(
            pickup_address=booking["pickup_address"],
            delivery_address=booking["delivery_address"],
            shipment_type=booking["shipment_type"],
            weight_kg=Decimal(str(booking["weight_kg"])),
            length_cm=Decimal(str(booking["length_cm"])) if booking.get("length_cm") else None,
            width_cm=Decimal(str(booking["width_cm"])) if booking.get("width_cm") else None,
            height_cm=Decimal(str(booking["height_cm"])) if booking.get("height_cm") else None,
            special_handling=booking.get("special_handling"),
            declared_value=Decimal(str(booking["declared_value"])) if booking.get("declared_value") else None
        )
        estimate = calculate_pricing_estimate(store, estimate_req)
        booking["total_amount"] = float(estimate.total_amount)
    
    booking["updated_at"] = datetime.utcnow()
    return _enrich_booking_with_customer_name(store, booking)

def delete_booking(store: dict[str, Any], booking_id: str) -> bool:
    if booking_id not in store[_BOOKINGS]:
        return False
    del store[_BOOKINGS][booking_id]
    return True

def update_booking_status(store: dict[str, Any], booking_id: str, status: str, notes: str = None) -> Optional[dict]:
    booking = store[_BOOKINGS].get(booking_id)
    if not booking:
        return None
    
    # Validate status transition
    current_status = booking["status"]
    valid_transitions = {
        "DRAFT": ["CONFIRMED"],
        "CONFIRMED": ["PICKED_UP"],
        "PICKED_UP": ["IN_TRANSIT"],
        "IN_TRANSIT": ["DELIVERED"],
        "DELIVERED": []
    }
    
    if status not in valid_transitions.get(current_status, []):
        raise ValueError(f"Invalid status transition from {current_status} to {status}")
    
    booking["status"] = status
    booking["updated_at"] = datetime.utcnow()
    if notes:
        booking["notes"] = notes
    
    return _enrich_booking_with_customer_name(store, booking)

def _enrich_booking_with_customer_name(store: dict[str, Any], booking: dict) -> dict:
    customer = store[_CUSTOMERS].get(booking["customer_id"])
    result = booking.copy()
    result["customer_name"] = customer.get("name") if customer else None
    return result

# Customer functions
def create_customer(store: dict[str, Any], data: CreateCustomerRequest) -> dict:
    # Validate unique email
    for customer in store[_CUSTOMERS].values():
        if customer.get("email") == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "company": data.company,
        "address": data.address,
        "status": "ACTIVE",
        "credit_limit": float(data.credit_limit or 5000),
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS][record_id] = record
    return _enrich_customer_with_booking_count(store, record)

def get_customers(store: dict[str, Any], status: str = None, search: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("company", "")).lower()
        )]
    
    # Sort by name asc
    items.sort(key=lambda i: i.get("name") or "")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with booking counts
    enriched = [_enrich_customer_with_booking_count(store, customer) for customer in paginated]
    
    return {
        "data": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[_CUSTOMERS].get(customer_id)
    if customer:
        return _enrich_customer_with_booking_count(store, customer)
    return None

def update_customer(store: dict[str, Any], customer_id: str, data: UpdateCustomerRequest) -> Optional[dict]:
    customer = store[_CUSTOMERS].get(customer_id)
    if not customer:
        return None
    
    # Validate unique email (excluding self)
    if data.email:
        for cid, c in store[_CUSTOMERS].items():
            if cid != customer_id and c.get("email") == data.email:
                raise ValueError("Email already exists")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "credit_limit" and value is not None:
            customer[field] = float(value)
        else:
            customer[field] = value
    
    customer["updated_at"] = datetime.utcnow()
    return _enrich_customer_with_booking_count(store, customer)

def _enrich_customer_with_booking_count(store: dict[str, Any], customer: dict) -> dict:
    count = sum(1 for booking in store[_BOOKINGS].values() 
               if booking.get("customer_id") == customer["id"])
    result = customer.copy()
    result["total_bookings"] = count
    return result

# Pricing Rule functions
def create_pricing_rule(store: dict[str, Any], data: CreatePricingRuleRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "rule_type": data.rule_type,
        "service_type": data.service_type,
        "rate": float(data.rate),
        "unit": data.unit,
        "min_weight": float(data.min_weight) if data.min_weight else None,
        "max_weight": float(data.max_weight) if data.max_weight else None,
        "min_distance": float(data.min_distance) if data.min_distance else None,
        "max_distance": float(data.max_distance) if data.max_distance else None,
        "location_zone": data.location_zone,
        "effective_from": data.effective_from,
        "effective_until": data.effective_until,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[_PRICING_RULES][record_id] = record
    return record

def get_pricing_rules(store: dict[str, Any], rule_type: str = None, is_active: bool = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PRICING_RULES].values())
    
    # Filters
    if rule_type:
        items = [i for i in items if i.get("rule_type") == rule_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort by rule_type then name asc
    items.sort(key=lambda i: (i.get("rule_type") or "", i.get("name") or ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_pricing_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store[_PRICING_RULES].get(rule_id)

def update_pricing_rule(store: dict[str, Any], rule_id: str, data: UpdatePricingRuleRequest) -> Optional[dict]:
    rule = store[_PRICING_RULES].get(rule_id)
    if not rule:
        return None
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ["rate", "min_weight", "max_weight", "min_distance", "max_distance"] and value is not None:
            rule[field] = float(value)
        else:
            rule[field] = value
    
    rule["updated_at"] = datetime.utcnow()
    return rule

def delete_pricing_rule(store: dict[str, Any], rule_id: str) -> bool:
    rule = store[_PRICING_RULES].get(rule_id)
    if not rule:
        return False
    rule["is_active"] = False
    rule["updated_at"] = datetime.utcnow()
    return True

# Pricing calculation functions
def calculate_pricing_estimate(store: dict[str, Any], data: PricingEstimateRequest) -> PricingEstimateResponse:
    # Mock distance calculation (in real app, use geocoding service)
    distance_km = _estimate_distance(data.pickup_address, data.delivery_address)
    
    # Get active pricing rules
    active_rules = [r for r in store[_PRICING_RULES].values() 
                   if r.get("is_active") and _rule_applies(r, data.shipment_type, float(data.weight_kg), distance_km)]
    
    # Calculate charges
    base_rate = Decimal("0")
    distance_charge = Decimal("0")
    weight_charge = Decimal("0")
    special_handling_charges = Decimal("0")
    location_surcharge = Decimal("0")
    fuel_surcharge = Decimal("0")
    tax_amount = Decimal("0")
    
    breakdown = []
    
    for rule in active_rules:
        rate = Decimal(str(rule["rate"]))
        
        if rule["rule_type"] == "BASE_RATE":
            base_rate += rate
            breakdown.append(PricingBreakdownItem(description=f"Base Rate - {rule['name']}", amount=rate))
        elif rule["rule_type"] == "DISTANCE":
            charge = rate * Decimal(str(distance_km))
            distance_charge += charge
            breakdown.append(PricingBreakdownItem(description=f"Distance Charge - {rule['name']}", amount=charge))
        elif rule["rule_type"] == "WEIGHT":
            charge = rate * data.weight_kg
            weight_charge += charge
            breakdown.append(PricingBreakdownItem(description=f"Weight Charge - {rule['name']}", amount=charge))
        elif rule["rule_type"] == "LOCATION":
            location_surcharge += rate
            breakdown.append(PricingBreakdownItem(description=f"Location Surcharge - {rule['name']}", amount=rate))
        elif rule["rule_type"] == "FUEL":
            fuel_surcharge += rate
            breakdown.append(PricingBreakdownItem(description=f"Fuel Surcharge - {rule['name']}", amount=rate))
        elif rule["rule_type"] == "TAX":
            # Tax is percentage of subtotal
            subtotal = base_rate + distance_charge + weight_charge + special_handling_charges + location_surcharge + fuel_surcharge
            tax = subtotal * (rate / Decimal("100"))
            tax_amount += tax
            breakdown.append(PricingBreakdownItem(description=f"Tax - {rule['name']}", amount=tax))
    
    # Special handling charges
    if data.special_handling:
        for handling in data.special_handling:
            charge = Decimal("25")  # Fixed charge per special handling
            special_handling_charges += charge
            breakdown.append(PricingBreakdownItem(description=f"Special Handling - {handling}", amount=charge))
    
    total_amount = base_rate + distance_charge + weight_charge + special_handling_charges + location_surcharge + fuel_surcharge + tax_amount
    
    # Estimate transit days based on distance
    transit_days = max(1, int(distance_km / 500))  # Rough estimate: 500km per day
    
    return PricingEstimateResponse(
        base_rate=base_rate,
        distance_charge=distance_charge,
        weight_charge=weight_charge,
        special_handling_charges=special_handling_charges if special_handling_charges > 0 else None,
        location_surcharge=location_surcharge if location_surcharge > 0 else None,
        fuel_surcharge=fuel_surcharge if fuel_surcharge > 0 else None,
        tax_amount=tax_amount if tax_amount > 0 else None,
        total_amount=total_amount,
        estimated_distance_km=Decimal(str(distance_km)),
        estimated_transit_days=transit_days,
        breakdown=breakdown
    )

def _estimate_distance(pickup: str, delivery: str) -> float:
    # Mock distance calculation - in real app, use geocoding service
    # Simple hash-based distance for consistent results
    import hashlib
    combined = f"{pickup.lower()}{delivery.lower()}"
    hash_val = int(hashlib.md5(combined.encode()).hexdigest()[:8], 16)
    return 50 + (hash_val % 2000)  # Distance between 50-2050 km

def _rule_applies(rule: dict, shipment_type: str, weight_kg: float, distance_km: float) -> bool:
    # Check service type
    if rule["service_type"] not in [shipment_type, "ALL"]:
        return False
    
    # Check weight range
    if rule.get("min_weight") is not None and weight_kg < rule["min_weight"]:
        return False
    if rule.get("max_weight") is not None and weight_kg > rule["max_weight"]:
        return False
    
    # Check distance range
    if rule.get("min_distance") is not None and distance_km < rule["min_distance"]:
        return False
    if rule.get("max_distance") is not None and distance_km > rule["max_distance"]:
        return False
    
    # Check date range
    now = datetime.utcnow()
    if rule.get("effective_from") and now < rule["effective_from"]:
        return False
    if rule.get("effective_until") and now > rule["effective_until"]:
        return False
    
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers
    if not store[_CUSTOMERS]:
        customers = [
            CreateCustomerRequest(
                name="Acme Corporation",
                email="logistics@acme.com",
                phone="+1-555-0101",
                company="Acme Corporation",
                address="123 Business District, New York, NY 10001",
                credit_limit=Decimal("25000")
            ),
            CreateCustomerRequest(
                name="Global Shipping Ltd",
                email="orders@globalship.com",
                phone="+1-555-0202",
                company="Global Shipping Ltd",
                address="456 Harbor View, Los Angeles, CA 90210",
                credit_limit=Decimal("50000")
            ),
            CreateCustomerRequest(
                name="Tech Solutions Inc",
                email="shipping@techsol.com", 
                phone="+1-555-0303",
                company="Tech Solutions Inc",
                address="789 Innovation Park, Austin, TX 78701",
                credit_limit=Decimal("15000")
            )
        ]
        
        for customer_data in customers:
            create_customer(store, customer_data)
    
    # Seed pricing rules
    if not store[_PRICING_RULES]:
        rules = [
            CreatePricingRuleRequest(
                name="Standard Base Rate - Parcel",
                description="Base rate for parcel shipments",
                rule_type="BASE_RATE",
                service_type="PARCEL",
                rate=Decimal("15.00"),
                unit="per_shipment"
            ),
            CreatePricingRuleRequest(
                name="Standard Base Rate - LTL",
                description="Base rate for LTL shipments",
                rule_type="BASE_RATE", 
                service_type="LTL",
                rate=Decimal("75.00"),
                unit="per_shipment"
            ),
            CreatePricingRuleRequest(
                name="Distance Rate",
                description="Per kilometer charge",
                rule_type="DISTANCE",
                service_type="ALL",
                rate=Decimal("1.25"),
                unit="per_km"
            ),
            CreatePricingRuleRequest(
                name="Weight Rate - Standard",
                description="Per kilogram charge for standard weight",
                rule_type="WEIGHT",
                service_type="ALL", 
                rate=Decimal("0.50"),
                unit="per_kg",
                min_weight=Decimal("0.5"),
                max_weight=Decimal("100")
            ),
            CreatePricingRuleRequest(
                name="Fuel Surcharge",
                description="Current fuel surcharge",
                rule_type="FUEL",
                service_type="ALL",
                rate=Decimal("8.50"),
                unit="per_shipment"
            ),
            CreatePricingRuleRequest(
                name="GST Tax",
                description="Goods and Services Tax",
                rule_type="TAX",
                service_type="ALL",
                rate=Decimal("10.0"),
                unit="percentage"
            )
        ]
        
        for rule_data in rules:
            create_pricing_rule(store, rule_data)
    
    # Seed bookings
    if not store[_BOOKINGS]:
        # Get customer IDs
        customer_ids = list(store[_CUSTOMERS].keys())
        
        bookings = [
            CreateBookingRequest(
                customer_id=customer_ids[0],
                pickup_address="123 Main St, New York, NY 10001",
                delivery_address="456 Oak Ave, Boston, MA 02101",
                pickup_date=datetime.utcnow() + timedelta(days=2),
                delivery_date=datetime.utcnow() + timedelta(days=5),
                shipment_type="PARCEL",
                weight_kg=Decimal("5.2"),
                length_cm=Decimal("30"),
                width_cm=Decimal("25"), 
                height_cm=Decimal("15"),
                description="Electronics equipment",
                special_handling=["FRAGILE"],
                declared_value=Decimal("1200")
            ),
            CreateBookingRequest(
                customer_id=customer_ids[1], 
                pickup_address="789 Industrial Blvd, Los Angeles, CA 90210",
                delivery_address="321 Commerce St, Phoenix, AZ 85001",
                pickup_date=datetime.utcnow() + timedelta(days=1),
                shipment_type="LTL",
                weight_kg=Decimal("250.0"),
                description="Machine parts",
                declared_value=Decimal("5500")
            ),
            CreateBookingRequest(
                customer_id=customer_ids[2],
                pickup_address="456 Tech Park, Austin, TX 78701", 
                delivery_address="123 Research Way, Seattle, WA 98101",
                pickup_date=datetime.utcnow() + timedelta(days=3),
                shipment_type="PARCEL",
                weight_kg=Decimal("12.8"),
                length_cm=Decimal("45"),
                width_cm=Decimal("35"),
                height_cm=Decimal("25"),
                description="Computer servers",
                special_handling=["SIGNATURE_REQUIRED"],
                declared_value=Decimal("8500")
            )
        ]
        
        for booking_data in bookings:
            create_booking(store, booking_data)