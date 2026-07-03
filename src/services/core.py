import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import FarmerRequest, FarmerUpdate, CropRequest, CropUpdate, ProcurementOrderRequest, ProcurementOrderUpdate
from src.database import get_store

# MSP (Minimum Support Price) reference table
MSP_PRICES = {
    "rice": 2200.0,
    "wheat": 2125.0,
    "sugarcane": 290.0,
    "cotton": 6080.0,
    "maize": 1870.0,
    "pulses": 5100.0
}

# Collection keys
_FARMERS_COLLECTION = "farmers"
_CROPS_COLLECTION = "crops"
_PROCUREMENT_ORDERS_COLLECTION = "procurement_orders"

# Farmer functions
def create_farmer(store: dict[str, Any], data: FarmerRequest) -> dict:
    # Check phone uniqueness
    for farmer in store[_FARMERS_COLLECTION].values():
        if farmer["phone"] == data.phone:
            return {"error": "Phone number already registered"}
    
    farmer_id = str(uuid.uuid4())
    now = datetime.utcnow()
    farmer = {
        "id": farmer_id,
        **data.model_dump(),
        "verification_status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_FARMERS_COLLECTION][farmer_id] = farmer
    
    # Simulate OTP sending
    _send_otp(farmer["phone"])
    
    return farmer

def get_farmer(store: dict[str, Any], farmer_id: str) -> Optional[dict]:
    return store[_FARMERS_COLLECTION].get(farmer_id)

def get_farmers(store: dict[str, Any], search: str = None, location: str = None,
                verification_status: str = None, page: int = 1, page_size: int = 20) -> dict:
    farmers = list(store[_FARMERS_COLLECTION].values())
    
    # Search by name or phone
    if search:
        search_lower = search.lower()
        farmers = [f for f in farmers if 
                   search_lower in f.get("name", "").lower() or 
                   search_lower in f.get("phone", "").lower()]
    
    # Filter by location (exact match)
    if location:
        farmers = [f for f in farmers if f.get("location") == location]
    
    # Filter by verification status
    if verification_status:
        farmers = [f for f in farmers if f.get("verification_status") == verification_status]
    
    # Sort by created_at desc
    farmers.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(farmers)
    start = (page - 1) * page_size
    paginated = farmers[start:start + page_size]
    
    # Build next/previous URLs
    next_url = None
    previous_url = None
    if start + page_size < total:
        next_url = f"/api/v1/farmers?page={page + 1}&page_size={page_size}"
    if page > 1:
        previous_url = f"/api/v1/farmers?page={page - 1}&page_size={page_size}"
    
    return {
        "count": total,
        "next": next_url,
        "previous": previous_url,
        "results": paginated
    }

def update_farmer(store: dict[str, Any], farmer_id: str, data: FarmerRequest) -> Optional[dict]:
    farmer = store[_FARMERS_COLLECTION].get(farmer_id)
    if not farmer:
        return None
    
    # Check phone uniqueness (exclude current farmer)
    for other_id, other_farmer in store[_FARMERS_COLLECTION].items():
        if other_id != farmer_id and other_farmer["phone"] == data.phone:
            return {"error": "Phone number already registered"}
    
    # Update fields (verification_status is immutable)
    update_data = data.model_dump()
    for field, value in update_data.items():
        farmer[field] = value
    
    farmer["updated_at"] = datetime.utcnow()
    return farmer

def delete_farmer(store: dict[str, Any], farmer_id: str) -> bool:
    if farmer_id not in store[_FARMERS_COLLECTION]:
        return False
    
    # Cascade delete crops and procurement orders
    crops_to_delete = [crop_id for crop_id, crop in store[_CROPS_COLLECTION].items() 
                       if crop.get("farmer_id") == farmer_id]
    for crop_id in crops_to_delete:
        delete_crop(store, crop_id)
    
    del store[_FARMERS_COLLECTION][farmer_id]
    return True

def verify_farmer(store: dict[str, Any], farmer_id: str, otp_code: str) -> Optional[dict]:
    farmer = store[_FARMERS_COLLECTION].get(farmer_id)
    if not farmer:
        return None
    
    # Simple OTP validation (in production, this would check against stored OTP)
    if otp_code == "123456":  # Accept any 6-digit code for demo
        farmer["verification_status"] = "verified"
        farmer["updated_at"] = datetime.utcnow()
        return farmer
    else:
        return {"error": "Invalid OTP code"}

# Crop functions
def create_crop(store: dict[str, Any], data: CropRequest) -> dict:
    # Validate farmer exists
    farmer = store[_FARMERS_COLLECTION].get(data.farmer_id)
    if not farmer:
        return {"error": "Farmer not found"}
    
    crop_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Set certification status based on documents
    certification_status = "pending" if data.certification_documents else "none"
    
    # Get MSP price
    msp_price = MSP_PRICES.get(data.crop_type, 0.0)
    
    crop = {
        "id": crop_id,
        **data.model_dump(),
        "farmer_name": farmer["name"],
        "certification_status": certification_status,
        "msp_price": msp_price,
        "created_at": now,
        "updated_at": now,
    }
    store[_CROPS_COLLECTION][crop_id] = crop
    return crop

def get_crop(store: dict[str, Any], crop_id: str) -> Optional[dict]:
    crop = store[_CROPS_COLLECTION].get(crop_id)
    if not crop:
        return None
    
    # Join farmer name
    farmer = store[_FARMERS_COLLECTION].get(crop["farmer_id"])
    if farmer:
        crop["farmer_name"] = farmer["name"]
    
    return crop

def get_crops(store: dict[str, Any], search: str = None, crop_type: str = None,
              location: str = None, min_price: float = None, max_price: float = None,
              quality_grade: str = None, certification_status: str = None,
              farmer_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    crops = list(store[_CROPS_COLLECTION].values())
    
    # Join farmer data
    for crop in crops:
        farmer = store[_FARMERS_COLLECTION].get(crop["farmer_id"])
        if farmer:
            crop["farmer_name"] = farmer["name"]
            crop["farmer_location"] = farmer["location"]
    
    # Search by crop type or variety
    if search:
        search_lower = search.lower()
        crops = [c for c in crops if 
                 search_lower in c.get("crop_type", "").lower() or 
                 search_lower in c.get("variety", "").lower()]
    
    # Filter by crop type
    if crop_type:
        crops = [c for c in crops if c.get("crop_type") == crop_type]
    
    # Filter by farmer location
    if location:
        crops = [c for c in crops if c.get("farmer_location") == location]
    
    # Filter by price range
    if min_price is not None:
        crops = [c for c in crops if c.get("price_per_kg", 0) >= min_price]
    if max_price is not None:
        crops = [c for c in crops if c.get("price_per_kg", 0) <= max_price]
    
    # Filter by quality grade
    if quality_grade:
        crops = [c for c in crops if c.get("quality_grade") == quality_grade]
    
    # Filter by certification status
    if certification_status:
        crops = [c for c in crops if c.get("certification_status") == certification_status]
    
    # Filter by farmer ID
    if farmer_id:
        crops = [c for c in crops if c.get("farmer_id") == farmer_id]
    
    # Sort by created_at desc
    crops.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(crops)
    start = (page - 1) * page_size
    paginated = crops[start:start + page_size]
    
    # Build next/previous URLs
    next_url = None
    previous_url = None
    if start + page_size < total:
        next_url = f"/api/v1/crops?page={page + 1}&page_size={page_size}"
    if page > 1:
        previous_url = f"/api/v1/crops?page={page - 1}&page_size={page_size}"
    
    return {
        "count": total,
        "next": next_url,
        "previous": previous_url,
        "results": paginated
    }

def update_crop(store: dict[str, Any], crop_id: str, data: CropRequest) -> Optional[dict]:
    crop = store[_CROPS_COLLECTION].get(crop_id)
    if not crop:
        return None
    
    # Validate farmer exists (farmer_id is immutable after creation)
    if crop["farmer_id"] != data.farmer_id:
        return {"error": "Cannot change farmer_id after creation"}
    
    farmer = store[_FARMERS_COLLECTION].get(data.farmer_id)
    if not farmer:
        return {"error": "Farmer not found"}
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        crop[field] = value
    
    # Update certification status based on documents
    crop["certification_status"] = "pending" if data.certification_documents else "none"
    
    # Update MSP price if crop type changed
    crop["msp_price"] = MSP_PRICES.get(data.crop_type, 0.0)
    
    crop["farmer_name"] = farmer["name"]
    crop["updated_at"] = datetime.utcnow()
    return crop

def delete_crop(store: dict[str, Any], crop_id: str) -> bool:
    if crop_id not in store[_CROPS_COLLECTION]:
        return False
    
    # Reject all pending procurement orders for this crop
    for order in store[_PROCUREMENT_ORDERS_COLLECTION].values():
        if order.get("crop_id") == crop_id and order.get("status") == "pending":
            order["status"] = "rejected"
            order["rejection_reason"] = "Crop listing removed"
            order["updated_at"] = datetime.utcnow()
    
    del store[_CROPS_COLLECTION][crop_id]
    return True

# Procurement Order functions
def _next_order_number(store: dict[str, Any]) -> str:
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    
    # Count existing orders for today
    existing_orders = [o for o in store[_PROCUREMENT_ORDERS_COLLECTION].values() 
                      if o.get("order_number", "").startswith(f"PO-{date_str}")]
    count = len(existing_orders) + 1
    
    return f"PO-{date_str}-{count:03d}"

def create_procurement_order(store: dict[str, Any], data: ProcurementOrderRequest) -> dict:
    # Validate crop exists
    crop = store[_CROPS_COLLECTION].get(data.crop_id)
    if not crop:
        return {"error": "Crop not found"}
    
    # Get farmer details
    farmer = store[_FARMERS_COLLECTION].get(crop["farmer_id"])
    if not farmer:
        return {"error": "Farmer not found"}
    
    order_id = str(uuid.uuid4())
    now = datetime.utcnow()
    order_number = _next_order_number(store)
    total_amount = data.quantity_requested * data.offered_price_per_kg
    
    order = {
        "id": order_id,
        "order_number": order_number,
        **data.model_dump(),
        "crop_type": crop["crop_type"],
        "farmer_id": crop["farmer_id"],
        "farmer_name": farmer["name"],
        "total_amount": total_amount,
        "status": "pending",
        "payment_status": "pending",
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PROCUREMENT_ORDERS_COLLECTION][order_id] = order
    return order

def get_procurement_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store[_PROCUREMENT_ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Join crop and farmer data
    crop = store[_CROPS_COLLECTION].get(order["crop_id"])
    if crop:
        order["crop_type"] = crop["crop_type"]
        farmer = store[_FARMERS_COLLECTION].get(crop["farmer_id"])
        if farmer:
            order["farmer_name"] = farmer["name"]
    
    return order

def get_procurement_orders(store: dict[str, Any], search: str = None, status: str = None,
                          farmer_id: str = None, crop_id: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    orders = list(store[_PROCUREMENT_ORDERS_COLLECTION].values())
    
    # Join crop and farmer data
    for order in orders:
        crop = store[_CROPS_COLLECTION].get(order["crop_id"])
        if crop:
            order["crop_type"] = crop["crop_type"]
            farmer = store[_FARMERS_COLLECTION].get(crop["farmer_id"])
            if farmer:
                order["farmer_name"] = farmer["name"]
    
    # Search by order number
    if search:
        search_lower = search.lower()
        orders = [o for o in orders if search_lower in o.get("order_number", "").lower()]
    
    # Filter by status
    if status:
        orders = [o for o in orders if o.get("status") == status]
    
    # Filter by farmer (through crop lookup)
    if farmer_id:
        orders = [o for o in orders if o.get("farmer_id") == farmer_id]
    
    # Filter by crop
    if crop_id:
        orders = [o for o in orders if o.get("crop_id") == crop_id]
    
    # Sort by created_at desc
    orders.sort(key=lambda o: o.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(orders)
    start = (page - 1) * page_size
    paginated = orders[start:start + page_size]
    
    # Build next/previous URLs
    next_url = None
    previous_url = None
    if start + page_size < total:
        next_url = f"/api/v1/procurement-orders?page={page + 1}&page_size={page_size}"
    if page > 1:
        previous_url = f"/api/v1/procurement-orders?page={page - 1}&page_size={page_size}"
    
    return {
        "count": total,
        "next": next_url,
        "previous": previous_url,
        "results": paginated
    }

def update_procurement_order(store: dict[str, Any], order_id: str, data: ProcurementOrderRequest) -> Optional[dict]:
    order = store[_PROCUREMENT_ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Validate crop exists (crop_id and order_number are immutable)
    if order["crop_id"] != data.crop_id:
        return {"error": "Cannot change crop_id after creation"}
    
    crop = store[_CROPS_COLLECTION].get(data.crop_id)
    if not crop:
        return {"error": "Crop not found"}
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["crop_id"]:  # Skip immutable fields
            order[field] = value
    
    # Recalculate total amount
    order["total_amount"] = order["quantity_requested"] * order["offered_price_per_kg"]
    order["updated_at"] = datetime.utcnow()
    return order

def delete_procurement_order(store: dict[str, Any], order_id: str) -> bool:
    order = store[_PROCUREMENT_ORDERS_COLLECTION].get(order_id)
    if not order:
        return False
    
    # Only allow deletion if status is pending
    if order.get("status") != "pending":
        return False
    
    del store[_PROCUREMENT_ORDERS_COLLECTION][order_id]
    return True

def accept_procurement_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store[_PROCUREMENT_ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Validate current status is pending
    if order.get("status") != "pending":
        return {"error": "Can only accept orders with pending status"}
    
    order["status"] = "accepted"
    order["updated_at"] = datetime.utcnow()
    return order

def reject_procurement_order(store: dict[str, Any], order_id: str, reason: str) -> Optional[dict]:
    order = store[_PROCUREMENT_ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Validate current status is pending
    if order.get("status") != "pending":
        return {"error": "Can only reject orders with pending status"}
    
    order["status"] = "rejected"
    order["rejection_reason"] = reason
    order["updated_at"] = datetime.utcnow()
    return order

def generate_receipt(store: dict[str, Any], order_id: str) -> Optional[str]:
    order = store[_PROCUREMENT_ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Generate a simple text receipt (in production, this would be a proper PDF)
    crop = store[_CROPS_COLLECTION].get(order["crop_id"])
    farmer = store[_FARMERS_COLLECTION].get(order.get("farmer_id")) if order.get("farmer_id") else None
    
    receipt = f"""
AGRICULTURAL MARKETPLACE - PROCUREMENT RECEIPT

Order Number: {order.get('order_number')}
Date: {order.get('created_at', '').split('T')[0] if order.get('created_at') else 'N/A'}
Status: {order.get('status', 'Unknown').upper()}

FARMER DETAILS:
Name: {farmer.get('name', 'Unknown') if farmer else 'Unknown'}
Phone: {farmer.get('phone', 'Unknown') if farmer else 'Unknown'}
Location: {farmer.get('location', 'Unknown') if farmer else 'Unknown'}

CROP DETAILS:
Type: {crop.get('crop_type', 'Unknown').title() if crop else 'Unknown'}
Variety: {crop.get('variety', 'Unknown') if crop else 'Unknown'}
Quality Grade: {crop.get('quality_grade', 'Unknown') if crop else 'Unknown'}

ORDER DETAILS:
Quantity Requested: {order.get('quantity_requested', 0)} kg
Price per kg: ₹{order.get('offered_price_per_kg', 0):.2f}
Total Amount: ₹{order.get('total_amount', 0):.2f}

Payment Status: {order.get('payment_status', 'pending').upper()}

Thank you for using Agricultural Marketplace!
"""
    return receipt

# OTP helper function
def _send_otp(phone: str) -> None:
    """Simulate sending OTP via SMS"""
    # In production, this would integrate with SMS service
    print(f"OTP sent to {phone}: 123456")

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Only seed if farmers collection is empty
    if store[_FARMERS_COLLECTION]:
        return
    
    today = date.today()
    
    # Create sample farmers
    farmers_data = [
        {
            "name": "Rajesh Kumar",
            "phone": "+919876543210",
            "location": "Haryana, India",
            "preferred_language": "hi",
            "bank_account_number": "1234567890123456",
            "bank_ifsc_code": "SBIN0001234",
            "bank_name": "State Bank of India"
        },
        {
            "name": "Priya Patel",
            "phone": "+919876543211",
            "location": "Gujarat, India", 
            "preferred_language": "hi",
            "bank_account_number": "2345678901234567",
            "bank_ifsc_code": "HDFC0002345",
            "bank_name": "HDFC Bank"
        },
        {
            "name": "Murugan S",
            "phone": "+919876543212",
            "location": "Tamil Nadu, India",
            "preferred_language": "ta",
            "bank_account_number": "3456789012345678",
            "bank_ifsc_code": "ICIC0003456",
            "bank_name": "ICICI Bank"
        },
        {
            "name": "Lakshmi Devi",
            "phone": "+919876543213",
            "location": "Andhra Pradesh, India",
            "preferred_language": "te", 
            "bank_account_number": "4567890123456789",
            "bank_ifsc_code": "AXIS0004567",
            "bank_name": "Axis Bank"
        }
    ]
    
    farmer_ids = []
    for farmer_data in farmers_data:
        farmer = create_farmer(store, FarmerRequest(**farmer_data))
        # Verify some farmers
        if farmer["name"] in ["Rajesh Kumar", "Priya Patel"]:
            verify_farmer(store, farmer["id"], "123456")
        farmer_ids.append(farmer["id"])
    
    # Create sample crops
    crops_data = [
        {
            "farmer_id": farmer_ids[0],
            "crop_type": "wheat",
            "variety": "HD 2967",
            "quantity_kg": 5000.0,
            "price_per_kg": 2150.0,
            "harvest_date": today - timedelta(days=10),
            "quality_grade": "A",
            "description": "Premium quality wheat from organic farming",
            "certification_documents": ["https://example.com/organic-cert.pdf"]
        },
        {
            "farmer_id": farmer_ids[1],
            "crop_type": "rice",
            "variety": "Basmati 1121",
            "quantity_kg": 3000.0,
            "price_per_kg": 2300.0,
            "harvest_date": today - timedelta(days=5),
            "quality_grade": "A",
            "description": "Aromatic basmati rice",
            "certification_documents": []
        },
        {
            "farmer_id": farmer_ids[2],
            "crop_type": "cotton",
            "variety": "Shankar-6",
            "quantity_kg": 2000.0,
            "price_per_kg": 6100.0,
            "harvest_date": today - timedelta(days=15),
            "quality_grade": "B",
            "description": "High quality cotton fiber",
            "certification_documents": ["https://example.com/quality-cert.pdf"]
        },
        {
            "farmer_id": farmer_ids[3],
            "crop_type": "sugarcane",
            "variety": "Co 86032",
            "quantity_kg": 10000.0,
            "price_per_kg": 295.0,
            "harvest_date": today - timedelta(days=3),
            "quality_grade": "A",
            "description": "Sweet sugarcane with high sugar content",
            "certification_documents": []
        }
    ]
    
    crop_ids = []
    for crop_data in crops_data:
        crop = create_crop(store, CropRequest(**crop_data))
        crop_ids.append(crop["id"])
    
    # Create sample procurement orders
    orders_data = [
        {
            "crop_id": crop_ids[0],
            "quantity_requested": 2000.0,
            "offered_price_per_kg": 2125.0,
            "delivery_location": "Delhi Grain Market",
            "delivery_date": today + timedelta(days=7),
            "notes": "Urgent requirement for government distribution"
        },
        {
            "crop_id": crop_ids[1],
            "quantity_requested": 1500.0,
            "offered_price_per_kg": 2200.0,
            "delivery_location": "Mumbai Port",
            "delivery_date": today + timedelta(days=10),
            "notes": "Export quality required"
        },
        {
            "crop_id": crop_ids[2],
            "quantity_requested": 1000.0,
            "offered_price_per_kg": 6080.0,
            "delivery_location": "Ahmedabad Textile Hub",
            "delivery_date": today + timedelta(days=14),
            "notes": "Premium cotton for textile industry"
        }
    ]
    
    for order_data in orders_data:
        order = create_procurement_order(store, ProcurementOrderRequest(**order_data))
        # Accept first order as sample
        if order["crop_id"] == crop_ids[0]:
            accept_procurement_order(store, order["id"])