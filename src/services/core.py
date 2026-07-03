import uuid
from datetime import datetime, date
from decimal import Decimal
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import CustomerCreate, CustomerUpdate, OrderRequest, OrderUpdateRequest, PaymentRequest
from src.database import get_store

# Collection names
CUSTOMERS_COLLECTION = "customers"
ORDERS_COLLECTION = "orders"
PAYMENTS_COLLECTION = "payments"

# Customer Functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    # Check for unique email
    for customer in store[CUSTOMERS_COLLECTION].values():
        if customer["email"].lower() == data.email.lower():
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "ACTIVE",
        "total_orders": 0,
        "total_spent": Decimal("0.00"),
        "created_at": now,
        "updated_at": now,
    }
    store[CUSTOMERS_COLLECTION][record_id] = record
    return record

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[CUSTOMERS_COLLECTION].get(customer_id)
    if customer:
        # Calculate computed fields
        customer = dict(customer)
        orders = [o for o in store[ORDERS_COLLECTION].values() 
                 if o["customer_id"] == customer_id and o["status"] != "CANCELLED"]
        customer["total_orders"] = len(orders)
        customer["total_spent"] = sum(Decimal(str(o["total_amount"])) for o in orders 
                                    if o["status"] == "DELIVERED")
    return customer

def get_customers(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = []
    for customer in store[CUSTOMERS_COLLECTION].values():
        # Calculate computed fields for each customer
        customer = dict(customer)
        orders = [o for o in store[ORDERS_COLLECTION].values() 
                 if o["customer_id"] == customer["id"] and o["status"] != "CANCELLED"]
        customer["total_orders"] = len(orders)
        customer["total_spent"] = sum(Decimal(str(o["total_amount"])) for o in orders 
                                    if o["status"] == "DELIVERED")
        items.append(customer)

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or 
                search_lower in str(i.get("email", "")).lower()]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    customer = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        customer[field] = value
    customer["updated_at"] = datetime.utcnow()
    
    # Recalculate computed fields
    orders = [o for o in store[ORDERS_COLLECTION].values() 
             if o["customer_id"] == customer_id and o["status"] != "CANCELLED"]
    customer["total_orders"] = len(orders)
    customer["total_spent"] = sum(Decimal(str(o["total_amount"])) for o in orders 
                                if o["status"] == "DELIVERED")
    return customer

def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    if customer_id not in store[CUSTOMERS_COLLECTION]:
        return False
    
    # Check for non-cancelled orders
    has_orders = any(o["customer_id"] == customer_id and o["status"] != "CANCELLED" 
                    for o in store[ORDERS_COLLECTION].values())
    if has_orders:
        raise HTTPException(status_code=422, detail="Cannot delete customer with active orders")
    
    del store[CUSTOMERS_COLLECTION][customer_id]
    return True

# Order Functions
def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store[ORDERS_COLLECTION])
    return f"ORD-{count + 1:04d}"

def _calculate_order_totals(items: List[dict]) -> tuple:
    subtotal = sum(Decimal(str(item["quantity"])) * Decimal(str(item["unit_price"])) for item in items)
    tax_amount = subtotal * Decimal("0.10")
    total_amount = subtotal + tax_amount
    return subtotal, tax_amount, total_amount

def create_order(store: dict[str, Any], data: OrderRequest) -> dict:
    # Verify customer exists
    if data.customer_id not in store[CUSTOMERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    customer = store[CUSTOMERS_COLLECTION][data.customer_id]
    
    # Calculate totals
    items = [item.model_dump() for item in data.items]
    subtotal, tax_amount, total_amount = _calculate_order_totals(items)
    
    # Add total_price to each item
    for item in items:
        item["total_price"] = Decimal(str(item["quantity"])) * Decimal(str(item["unit_price"]))
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer["name"],
        "status": "DRAFT",
        "items": items,
        "subtotal": subtotal,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[ORDERS_COLLECTION][record_id] = record
    return record

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store[ORDERS_COLLECTION].get(order_id)
    if order:
        order = dict(order)
        # Ensure customer_name is current
        customer = store[CUSTOMERS_COLLECTION].get(order["customer_id"])
        if customer:
            order["customer_name"] = customer["name"]
    return order

def get_orders(store: dict[str, Any], status: str = None, customer_id: str = None,
              start_date: date = None, end_date: date = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = []
    for order_data in store[ORDERS_COLLECTION].values():
        order_data = dict(order_data)
        # Ensure customer_name is current
        customer = store[CUSTOMERS_COLLECTION].get(order_data["customer_id"])
        if customer:
            order_data["customer_name"] = customer["name"]
        items.append(order_data)

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Customer filter
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]

    # Date range filter
    if start_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= start_date]
    if end_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= end_date]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "orders": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_order(store: dict[str, Any], order_id: str, data: OrderUpdateRequest) -> Optional[dict]:
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Check if order can be edited
    if order["status"] not in ["DRAFT"]:
        raise HTTPException(status_code=422, detail="Order cannot be edited in current status")
    
    update_data = data.model_dump(exclude_unset=True)
    
    # If items are updated, recalculate totals
    if "items" in update_data:
        items = [item.model_dump() if hasattr(item, 'model_dump') else item for item in update_data["items"]]
        subtotal, tax_amount, total_amount = _calculate_order_totals(items)
        
        # Add total_price to each item
        for item in items:
            item["total_price"] = Decimal(str(item["quantity"])) * Decimal(str(item["unit_price"]))
        
        order["items"] = items
        order["subtotal"] = subtotal
        order["tax_amount"] = tax_amount
        order["total_amount"] = total_amount
    
    if "notes" in update_data:
        order["notes"] = update_data["notes"]
    
    order["updated_at"] = datetime.utcnow()
    return order

def delete_order(store: dict[str, Any], order_id: str) -> bool:
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return False
    
    # Only allow deletion of DRAFT orders
    if order["status"] != "DRAFT":
        raise HTTPException(status_code=422, detail="Only draft orders can be deleted")
    
    # Delete related payments
    payments_to_delete = [p_id for p_id, p in store[PAYMENTS_COLLECTION].items() 
                         if p["order_id"] == order_id]
    for p_id in payments_to_delete:
        del store[PAYMENTS_COLLECTION][p_id]
    
    del store[ORDERS_COLLECTION][order_id]
    return True

def update_order_status(store: dict[str, Any], order_id: str, new_status: str) -> Optional[dict]:
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    current_status = order["status"]
    
    # Validate status transitions
    valid_transitions = {
        "DRAFT": ["PENDING_PAYMENT", "CANCELLED"],
        "PENDING_PAYMENT": ["PAYMENT_CONFIRMED", "CANCELLED"],
        "PAYMENT_CONFIRMED": ["SHIPPED", "CANCELLED"],
        "SHIPPED": ["DELIVERED", "CANCELLED"],
        "DELIVERED": [],  # Final state
        "CANCELLED": []   # Final state
    }
    
    if new_status not in valid_transitions.get(current_status, []):
        raise HTTPException(status_code=422, 
                          detail=f"Invalid status transition from {current_status} to {new_status}")
    
    order["status"] = new_status
    order["updated_at"] = datetime.utcnow()
    return order

# Payment Functions
def _next_transaction_id(store: dict[str, Any]) -> str:
    timestamp = int(datetime.utcnow().timestamp())
    random_part = str(uuid.uuid4())[:8]
    return f"TXN-{timestamp}-{random_part}"

def create_payment(store: dict[str, Any], data: PaymentRequest) -> dict:
    # Verify order exists and is in correct status
    order = store[ORDERS_COLLECTION].get(data.order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order["status"] != "PENDING_PAYMENT":
        raise HTTPException(status_code=422, 
                          detail="Payments can only be created for orders in PENDING_PAYMENT status")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate payment processing
    gateway_response = {
        "gateway_id": str(uuid.uuid4()),
        "response_code": "SUCCESS",
        "message": "Payment processed successfully"
    }
    
    record = {
        "id": record_id,
        "transaction_id": _next_transaction_id(store),
        "order_id": data.order_id,
        "order_number": order["order_number"],
        "amount": data.amount,
        "payment_method": data.payment_method,
        "status": "COMPLETED",  # Simplified - assume all payments succeed
        "gateway_response": gateway_response,
        "processed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS_COLLECTION][record_id] = record
    return record

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[PAYMENTS_COLLECTION].get(payment_id)
    if payment:
        payment = dict(payment)
        # Ensure order_number is current
        order = store[ORDERS_COLLECTION].get(payment["order_id"])
        if order:
            payment["order_number"] = order["order_number"]
    return payment

def get_payments(store: dict[str, Any], order_id: str = None, status: str = None,
                payment_method: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = []
    for payment in store[PAYMENTS_COLLECTION].values():
        payment = dict(payment)
        # Ensure order_number is current
        order_data = store[ORDERS_COLLECTION].get(payment["order_id"])
        if order_data:
            payment["order_number"] = order_data["order_number"]
        items.append(payment)

    # Order filter
    if order_id:
        items = [i for i in items if i.get("order_id") == order_id]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Payment method filter
    if payment_method:
        items = [i for i in items if i.get("payment_method") == payment_method]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "payments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def refund_payment(store: dict[str, Any], payment_id: str, amount: Decimal, reason: str = None) -> Optional[dict]:
    payment = store[PAYMENTS_COLLECTION].get(payment_id)
    if not payment:
        return None
    
    if payment["status"] != "COMPLETED":
        raise HTTPException(status_code=422, detail="Only completed payments can be refunded")
    
    if amount > Decimal(str(payment["amount"])):
        raise HTTPException(status_code=422, detail="Refund amount cannot exceed payment amount")
    
    # Simulate refund processing
    gateway_response = {
        "gateway_id": str(uuid.uuid4()),
        "response_code": "REFUND_SUCCESS",
        "message": "Refund processed successfully",
        "refund_amount": str(amount),
        "reason": reason
    }
    
    payment["status"] = "REFUNDED"
    payment["gateway_response"] = gateway_response
    payment["updated_at"] = datetime.utcnow()
    
    return payment

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers
    if not store[CUSTOMERS_COLLECTION]:
        customers_data = [
            {"name": "John Smith", "email": "john.smith@example.com", "phone": "+1-555-0101", "address": "123 Main St, New York, NY 10001"},
            {"name": "Sarah Johnson", "email": "sarah.johnson@example.com", "phone": "+1-555-0102", "address": "456 Oak Ave, Los Angeles, CA 90210"},
            {"name": "Michael Brown", "email": "michael.brown@example.com", "phone": "+1-555-0103", "address": "789 Pine Rd, Chicago, IL 60601"},
            {"name": "Emily Davis", "email": "emily.davis@example.com", "phone": "+1-555-0104", "address": "321 Elm St, Houston, TX 77001"},
        ]
        
        for data in customers_data:
            from src.schemas import CustomerCreate
            create_customer(store, CustomerCreate(**data))
    
    # Seed orders
    if not store[ORDERS_COLLECTION]:
        customer_ids = list(store[CUSTOMERS_COLLECTION].keys())
        orders_data = [
            {
                "customer_id": customer_ids[0],
                "items": [
                    {"product_name": "Laptop Computer", "quantity": 1, "unit_price": 999.99},
                    {"product_name": "Wireless Mouse", "quantity": 1, "unit_price": 29.99}
                ],
                "notes": "Urgent delivery required"
            },
            {
                "customer_id": customer_ids[1],
                "items": [
                    {"product_name": "Office Chair", "quantity": 2, "unit_price": 199.50}
                ],
                "notes": "Standard shipping"
            },
            {
                "customer_id": customer_ids[2],
                "items": [
                    {"product_name": "Monitor 27-inch", "quantity": 1, "unit_price": 299.99},
                    {"product_name": "Keyboard", "quantity": 1, "unit_price": 79.99},
                    {"product_name": "Mouse Pad", "quantity": 1, "unit_price": 12.99}
                ],
                "notes": "Gift wrapping requested"
            }
        ]
        
        for data in orders_data:
            from src.schemas import OrderRequest, OrderItem
            items = [OrderItem(**item) for item in data["items"]]
            order_request = OrderRequest(
                customer_id=data["customer_id"],
                items=items,
                notes=data["notes"]
            )
            create_order(store, order_request)
    
    # Seed payments
    if not store[PAYMENTS_COLLECTION]:
        order_ids = list(store[ORDERS_COLLECTION].keys())
        if order_ids:
            # Update first order to PENDING_PAYMENT and create payment
            first_order = store[ORDERS_COLLECTION][order_ids[0]]
            first_order["status"] = "PENDING_PAYMENT"
            
            from src.schemas import PaymentRequest
            payment_request = PaymentRequest(
                order_id=order_ids[0],
                amount=first_order["total_amount"],
                payment_method="CREDIT_CARD",
                payment_details={"card_last4": "1234", "card_type": "VISA"}
            )
            create_payment(store, payment_request)