import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
import os
from fastapi import HTTPException, UploadFile

from src.schemas import (
    CreateRequestRequest, UpdateRequestRequest,
    CreateQuoteRequest, UpdateQuoteRequest
)
from src.database import get_store

# Collection names
VEHICLES_COLLECTION = "vehicles"
PARTS_COLLECTION = "parts"
REQUESTS_COLLECTION = "requests"
QUOTES_COLLECTION = "quotes"
IMAGES_COLLECTION = "images"

# Request counter for sequential numbering
_request_counter = 0
_quote_counter = 0

def _next_request_number(store: dict[str, Any]) -> str:
    global _request_counter
    _request_counter = max(_request_counter, len(store[REQUESTS_COLLECTION]))
    _request_counter += 1
    return f"REQ-{_request_counter:04d}"

def _next_quote_number(store: dict[str, Any]) -> str:
    global _quote_counter
    _quote_counter = max(_quote_counter, len(store[QUOTES_COLLECTION]))
    _quote_counter += 1
    return f"QUO-{_quote_counter:04d}"

# Vehicle functions
def get_vehicles(store: dict[str, Any], make: str = None, model: str = None, year: int = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[VEHICLES_COLLECTION].values())
    
    # Filter by make
    if make:
        items = [i for i in items if i.get("make", "").lower() == make.lower()]
    
    # Filter by model
    if model:
        items = [i for i in items if i.get("model", "").lower() == model.lower()]
    
    # Filter by year
    if year:
        items = [i for i in items if i.get("year") == year]
    
    # Sort by make, model, year
    items.sort(key=lambda i: (i.get("make", ""), i.get("model", ""), i.get("year", 0)))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

# Part functions
def search_parts(store: dict[str, Any], query: str, category: str = None, vehicle_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PARTS_COLLECTION].values())
    
    # Search in OEM number and part name
    query_lower = query.lower()
    items = [
        i for i in items 
        if query_lower in i.get("oem_number", "").lower() or 
           query_lower in i.get("part_name", "").lower()
    ]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Filter by vehicle compatibility
    if vehicle_id:
        vehicle = store[VEHICLES_COLLECTION].get(vehicle_id)
        if vehicle:
            vehicle_key = f"{vehicle['make']} {vehicle['model']} {vehicle['year']}"
            items = [i for i in items if vehicle_key in i.get("compatible_vehicles", [])]
    
    # Sort by relevance (exact matches first)
    def sort_key(item):
        oem = item.get("oem_number", "").lower()
        name = item.get("part_name", "").lower()
        if query_lower == oem or query_lower == name:
            return 0  # Exact match
        elif oem.startswith(query_lower) or name.startswith(query_lower):
            return 1  # Starts with
        else:
            return 2  # Contains
    
    items.sort(key=sort_key)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

# Request functions
def create_request(store: dict[str, Any], data: CreateRequestRequest) -> dict:
    # Validate foreign keys
    if data.mechanic_id not in ["mech-1", "mech-2", "mech-3"]:  # Mock mechanic validation
        raise HTTPException(status_code=404, detail="Mechanic not found")
    
    if data.vehicle_id not in store[VEHICLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    if data.part_id not in store[PARTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Part not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "request_number": _next_request_number(store),
        "status": "pending",
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[REQUESTS_COLLECTION][record_id] = record
    return record

def get_requests(store: dict[str, Any], status: str = None, urgency: str = None, mechanic_id: str = None, company_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[REQUESTS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by urgency
    if urgency:
        items = [i for i in items if i.get("urgency") == urgency]
    
    # Filter by mechanic_id
    if mechanic_id:
        items = [i for i in items if i.get("mechanic_id") == mechanic_id]
    
    # Filter by company_id (through quotes)
    if company_id:
        request_ids_with_company = {
            quote["request_id"] for quote in store[QUOTES_COLLECTION].values()
            if quote.get("company_id") == company_id
        }
        items = [i for i in items if i["id"] in request_ids_with_company]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[REQUESTS_COLLECTION].get(request_id)

def update_request(store: dict[str, Any], request_id: str, data: UpdateRequestRequest) -> Optional[dict]:
    record = store[REQUESTS_COLLECTION].get(request_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate foreign keys if being updated
    if "vehicle_id" in update_data and update_data["vehicle_id"] not in store[VEHICLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    if "part_id" in update_data and update_data["part_id"] not in store[PARTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Part not found")
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Quote functions
def create_quote(store: dict[str, Any], data: CreateQuoteRequest) -> dict:
    # Validate request exists
    request = store[REQUESTS_COLLECTION].get(data.request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Validate company (mock validation)
    if data.company_id not in ["comp-1", "comp-2", "comp-3"]:
        raise HTTPException(status_code=404, detail="Company not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Default expires_at to 7 days if not provided
    expires_at = data.expires_at
    if not expires_at:
        expires_at = now + timedelta(days=7)
    
    # Calculate total price
    total_price = data.unit_price * request["quantity"]
    
    record = {
        "id": record_id,
        "quote_number": _next_quote_number(store),
        "total_price": total_price,
        "status": "draft",
        "expires_at": expires_at,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[QUOTES_COLLECTION][record_id] = record
    return record

def get_quotes(store: dict[str, Any], request_id: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[QUOTES_COLLECTION].values())
    
    # Filter by request_id
    if request_id:
        items = [i for i in items if i.get("request_id") == request_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_quote(store: dict[str, Any], quote_id: str) -> Optional[dict]:
    quote = store[QUOTES_COLLECTION].get(quote_id)
    if quote:
        # Recompute total_price in case request quantity changed
        request = store[REQUESTS_COLLECTION].get(quote["request_id"])
        if request:
            quote["total_price"] = quote["unit_price"] * request["quantity"]
    return quote

def update_quote(store: dict[str, Any], quote_id: str, data: UpdateQuoteRequest) -> Optional[dict]:
    record = store[QUOTES_COLLECTION].get(quote_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recompute total_price if unit_price changed
    if "unit_price" in update_data:
        request = store[REQUESTS_COLLECTION].get(record["request_id"])
        if request:
            record["total_price"] = record["unit_price"] * request["quantity"]
    
    record["updated_at"] = datetime.utcnow()
    return record

# Analytics functions
def get_dashboard_analytics(store: dict[str, Any], start_date: date = None, end_date: date = None, company_id: str = None) -> dict:
    requests = list(store[REQUESTS_COLLECTION].values())
    quotes = list(store[QUOTES_COLLECTION].values())
    
    # Filter by date range if provided
    if start_date or end_date:
        filtered_requests = []
        for req in requests:
            req_date = req["created_at"].date()
            if start_date and req_date < start_date:
                continue
            if end_date and req_date > end_date:
                continue
            filtered_requests.append(req)
        requests = filtered_requests
    
    # Filter by company if provided
    if company_id:
        company_request_ids = {
            quote["request_id"] for quote in quotes
            if quote.get("company_id") == company_id
        }
        requests = [req for req in requests if req["id"] in company_request_ids]
        quotes = [quote for quote in quotes if quote.get("company_id") == company_id]
    
    total_requests = len(requests)
    pending_requests = len([req for req in requests if req.get("status") == "pending"])
    urgent_requests = len([req for req in requests if req.get("urgency") in ["urgent", "critical"]])
    total_quotes = len(quotes)
    
    # Calculate conversion rate (quotes to approved requests)
    approved_requests = len([req for req in requests if req.get("status") == "approved"])
    conversion_rate = Decimal(approved_requests) / Decimal(total_requests) if total_requests > 0 else Decimal(0)
    
    # Calculate average response time (mock calculation)
    avg_response_time_hours = Decimal("24.5")  # Mock value
    
    # Generate request trends (last 7 days)
    today = date.today()
    request_trends = []
    for i in range(6, -1, -1):
        trend_date = today - timedelta(days=i)
        count = len([
            req for req in requests
            if req["created_at"].date() == trend_date
        ])
        request_trends.append({
            "date": trend_date.isoformat(),
            "count": count
        })
    
    return {
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "urgent_requests": urgent_requests,
        "total_quotes": total_quotes,
        "conversion_rate": conversion_rate,
        "avg_response_time_hours": avg_response_time_hours,
        "request_trends": request_trends
    }

# Image upload functions
def upload_image(store: dict[str, Any], file: UploadFile, request_id: str = None) -> dict:
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/gif"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=422, detail="Invalid file type. Only JPEG, PNG, and GIF are allowed.")
    
    # Validate file size (5MB max)
    if hasattr(file, 'size') and file.size > 5 * 1024 * 1024:
        raise HTTPException(status_code=422, detail="File too large. Maximum size is 5MB.")
    
    # Validate request_id if provided
    if request_id and request_id not in store[REQUESTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Request not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Mock S3 URL (in real implementation, upload to S3 and get actual URL)
    mock_url = f"https://autoparts-bucket.s3.amazonaws.com/images/{record_id}/{file.filename}"
    
    # Mock file size
    mock_size = 1024 * 100  # 100KB
    
    record = {
        "id": record_id,
        "url": mock_url,
        "filename": file.filename,
        "size": mock_size,
        "request_id": request_id,
        "created_at": now,
    }
    
    store[IMAGES_COLLECTION][record_id] = record
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed vehicles
    if not store[VEHICLES_COLLECTION]:
        vehicles_data = [
            {"make": "Toyota", "model": "Camry", "year": 2020, "engine_type": "2.5L 4-Cylinder"},
            {"make": "Honda", "model": "Civic", "year": 2019, "engine_type": "1.5L Turbo"},
            {"make": "Ford", "model": "F-150", "year": 2021, "engine_type": "3.5L V6"},
            {"make": "BMW", "model": "X3", "year": 2022, "engine_type": "2.0L Turbo"},
            {"make": "Mercedes-Benz", "model": "C-Class", "year": 2020, "engine_type": "2.0L Turbo"}
        ]
        
        for data in vehicles_data:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": record_id,
                **data,
                "created_at": now,
                "updated_at": now,
            }
            store[VEHICLES_COLLECTION][record_id] = record
    
    # Seed parts
    if not store[PARTS_COLLECTION]:
        parts_data = [
            {
                "oem_number": "90915-YZZD2",
                "part_name": "Oil Filter",
                "category": "engine",
                "description": "High-quality oil filter for Toyota vehicles",
                "compatible_vehicles": ["Toyota Camry 2020", "Toyota Corolla 2019"]
            },
            {
                "oem_number": "45022-SDA-A00",
                "part_name": "Brake Pad Set",
                "category": "brakes",
                "description": "Front brake pad set for Honda Civic",
                "compatible_vehicles": ["Honda Civic 2019", "Honda Accord 2020"]
            },
            {
                "oem_number": "FL820S",
                "part_name": "Oil Filter",
                "category": "engine",
                "description": "Motorcraft oil filter for Ford F-150",
                "compatible_vehicles": ["Ford F-150 2021", "Ford Explorer 2020"]
            },
            {
                "oem_number": "13717572649",
                "part_name": "Air Filter",
                "category": "engine",
                "description": "BMW air filter for X3 series",
                "compatible_vehicles": ["BMW X3 2022", "BMW X5 2021"]
            },
            {
                "oem_number": "0001802609",
                "part_name": "Alternator",
                "category": "electrical",
                "description": "Mercedes-Benz alternator for C-Class",
                "compatible_vehicles": ["Mercedes-Benz C-Class 2020"]
            }
        ]
        
        for data in parts_data:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": record_id,
                **data,
                "created_at": now,
                "updated_at": now,
            }
            store[PARTS_COLLECTION][record_id] = record
    
    # Seed requests
    if not store[REQUESTS_COLLECTION]:
        vehicle_ids = list(store[VEHICLES_COLLECTION].keys())
        part_ids = list(store[PARTS_COLLECTION].keys())
        
        requests_data = [
            {
                "mechanic_id": "mech-1",
                "vehicle_id": vehicle_ids[0],
                "part_id": part_ids[0],
                "quantity": 2,
                "urgency": "urgent",
                "description": "Customer needs oil filter replacement ASAP",
                "image_urls": []
            },
            {
                "mechanic_id": "mech-2",
                "vehicle_id": vehicle_ids[1],
                "part_id": part_ids[1],
                "quantity": 1,
                "urgency": "normal",
                "description": "Brake pad replacement for regular service",
                "image_urls": []
            },
            {
                "mechanic_id": "mech-3",
                "vehicle_id": vehicle_ids[2],
                "part_id": part_ids[2],
                "quantity": 1,
                "urgency": "critical",
                "description": "Emergency oil filter needed for commercial vehicle",
                "image_urls": []
            }
        ]
        
        for data in requests_data:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": record_id,
                "request_number": _next_request_number(store),
                "status": "pending",
                **data,
                "created_at": now,
                "updated_at": now,
            }
            store[REQUESTS_COLLECTION][record_id] = record
    
    # Seed quotes
    if not store[QUOTES_COLLECTION]:
        request_ids = list(store[REQUESTS_COLLECTION].keys())
        
        quotes_data = [
            {
                "request_id": request_ids[0],
                "company_id": "comp-1",
                "unit_price": Decimal("15.99"),
                "availability": "In stock",
                "delivery_time": "2-3 business days",
                "notes": "High-quality OEM replacement part"
            },
            {
                "request_id": request_ids[1],
                "company_id": "comp-2",
                "unit_price": Decimal("89.99"),
                "availability": "Limited stock",
                "delivery_time": "1-2 business days",
                "notes": "Premium brake pad set with warranty"
            },
            {
                "request_id": request_ids[2],
                "company_id": "comp-3",
                "unit_price": Decimal("12.50"),
                "availability": "In stock",
                "delivery_time": "Same day",
                "notes": "Emergency delivery available"
            }
        ]
        
        for data in quotes_data:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            request = store[REQUESTS_COLLECTION][data["request_id"]]
            total_price = data["unit_price"] * request["quantity"]
            
            record = {
                "id": record_id,
                "quote_number": _next_quote_number(store),
                "total_price": total_price,
                "status": "draft",
                "expires_at": now + timedelta(days=7),
                **data,
                "created_at": now,
                "updated_at": now,
            }
            store[QUOTES_COLLECTION][record_id] = record