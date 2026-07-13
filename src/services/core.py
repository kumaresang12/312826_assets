import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    GuestCreateRequest, GuestUpdateRequest,
    ReservationCreateRequest, CheckInRequest, CheckOutRequest,
    ChargeCreateRequest, InvoiceCreateRequest, SendInvoiceRequest,
    PaymentCreateRequest
)

# Guest functions
def create_guest(store: dict[str, Any], data: GuestCreateRequest) -> dict:
    # Check email uniqueness
    for guest in store["guests"].values():
        if guest["email"] == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["guests"][record_id] = record
    
    # Auto-create billing account for new guest
    billing_account = {
        "id": str(uuid.uuid4()),
        "guest_id": record_id,
        "account_type": "individual",
        "credit_limit": None,
        "current_balance": Decimal("0.00"),
        "payment_terms": "immediate",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["billing_accounts"][billing_account["id"]] = billing_account
    
    return record

def get_guest(store: dict[str, Any], guest_id: str) -> Optional[dict]:
    return store["guests"].get(guest_id)

def update_guest(store: dict[str, Any], guest_id: str, data: GuestUpdateRequest) -> Optional[dict]:
    record = store["guests"].get(guest_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for gid, guest in store["guests"].items():
            if gid != guest_id and guest["email"] == update_data["email"]:
                raise ValueError("Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def get_guests(store: dict[str, Any], search: Optional[str] = None, status: Optional[str] = None, 
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["guests"].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower() or
                search_lower in i.get("email", "").lower()]
    
    # Filter by status (based on current reservation status)
    if status:
        guest_ids_with_status = set()
        for reservation in store["reservations"].values():
            if reservation["status"] == status:
                guest_ids_with_status.add(reservation["guest_id"])
        items = [i for i in items if i["id"] in guest_ids_with_status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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

# Reservation functions
def create_reservation(store: dict[str, Any], data: ReservationCreateRequest) -> dict:
    # Validate guest exists
    if not store["guests"].get(data.guest_id):
        raise ValueError("Guest not found")
    
    # Validate dates
    if data.check_out_date <= data.check_in_date:
        raise ValueError("Check-out date must be after check-in date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate confirmation number
    today = datetime.utcnow().date()
    date_str = today.strftime("%Y%m%d")
    existing_today = [r for r in store["reservations"].values() 
                     if r["confirmation_number"].startswith(f"RES-{date_str}")]
    seq_num = len(existing_today) + 1
    confirmation_number = f"RES-{date_str}-{seq_num:04d}"
    
    record = {
        "id": record_id,
        "guest_id": data.guest_id,
        "check_in_date": data.check_in_date,
        "check_out_date": data.check_out_date,
        "room_type_id": data.room_type_id,
        "room_id": None,
        "confirmation_number": confirmation_number,
        "base_rate": data.base_rate,
        "total_reserved_amount": data.total_reserved_amount,
        "status": "reserved",
        "check_in_time": None,
        "check_out_time": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["reservations"][record_id] = record
    return record

def get_reservation(store: dict[str, Any], reservation_id: str) -> Optional[dict]:
    return store["reservations"].get(reservation_id)

def get_reservations(store: dict[str, Any], status: Optional[str] = None,
                    check_in_date: Optional[date] = None, check_out_date: Optional[date] = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reservations"].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date ranges
    if check_in_date:
        items = [i for i in items if i.get("check_in_date") >= check_in_date]
    if check_out_date:
        items = [i for i in items if i.get("check_out_date") <= check_out_date]
    
    # Sort by check_in_date desc
    items.sort(key=lambda i: i.get("check_in_date") or date.min, reverse=True)
    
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

def checkin_guest(store: dict[str, Any], guest_id: str, data: CheckInRequest) -> Optional[dict]:
    # Find active reservation for guest
    reservation = None
    for res in store["reservations"].values():
        if res["guest_id"] == guest_id and res["status"] == "reserved":
            reservation = res
            break
    
    if not reservation:
        return None
    
    # Update reservation
    now = datetime.utcnow()
    reservation["room_id"] = data.room_id
    reservation["status"] = "checked_in"
    reservation["check_in_time"] = now
    if data.notes:
        reservation["notes"] = data.notes
    reservation["updated_at"] = now
    
    return reservation

def checkout_guest(store: dict[str, Any], guest_id: str, data: CheckOutRequest) -> Optional[dict]:
    # Find checked-in reservation for guest
    reservation = None
    for res in store["reservations"].values():
        if res["guest_id"] == guest_id and res["status"] == "checked_in":
            reservation = res
            break
    
    if not reservation:
        return None
    
    now = datetime.utcnow()
    
    # Update reservation
    reservation["status"] = "checked_out"
    reservation["check_out_time"] = now
    if data.notes:
        reservation["notes"] = data.notes
    reservation["updated_at"] = now
    
    # Calculate final charges - add room charges for the stay
    billing_account = None
    for account in store["billing_accounts"].values():
        if account["guest_id"] == guest_id:
            billing_account = account
            break
    
    final_charges = []
    if billing_account:
        # Calculate room charges
        nights = (reservation["check_out_date"] - reservation["check_in_date"]).days
        room_charge_amount = reservation["base_rate"] * nights
        
        # Create room charge
        charge_id = str(uuid.uuid4())
        charge = {
            "id": charge_id,
            "billing_account_id": billing_account["id"],
            "charge_type": "room",
            "amount": room_charge_amount,
            "description": f"Room charges for {nights} nights",
            "reference": reservation["confirmation_number"],
            "applied_date": reservation["check_out_date"],
            "created_by": None,
            "created_at": now,
            "updated_at": now,
        }
        store["charges"][charge_id] = charge
        final_charges.append(charge)
        
        # Add tax (10% of room charges)
        tax_charge_id = str(uuid.uuid4())
        tax_charge = {
            "id": tax_charge_id,
            "billing_account_id": billing_account["id"],
            "charge_type": "tax",
            "amount": room_charge_amount * Decimal("0.10"),
            "description": "Room tax (10%)",
            "reference": reservation["confirmation_number"],
            "applied_date": reservation["check_out_date"],
            "created_by": None,
            "created_at": now,
            "updated_at": now,
        }
        store["charges"][tax_charge_id] = tax_charge
        final_charges.append(tax_charge)
        
        # Update billing account balance
        _update_billing_account_balance(store, billing_account["id"])
    
    total_amount = sum(charge["amount"] for charge in final_charges)
    
    return {
        "reservation": reservation,
        "final_charges": final_charges,
        "total_amount": total_amount,
        "invoice_id": None
    }

# Billing account functions
def get_billing_account(store: dict[str, Any], account_id: str) -> Optional[dict]:
    account = store["billing_accounts"].get(account_id)
    if account:
        # Update current balance
        _update_billing_account_balance(store, account_id)
    return account

def get_billing_accounts(store: dict[str, Any], guest_id: Optional[str] = None, 
                        status: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["billing_accounts"].values())
    
    # Filter by guest_id
    if guest_id:
        items = [i for i in items if i.get("guest_id") == guest_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Update balances and sort
    for item in items:
        _update_billing_account_balance(store, item["id"])
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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

def _update_billing_account_balance(store: dict[str, Any], account_id: str) -> None:
    account = store["billing_accounts"].get(account_id)
    if not account:
        return
    
    # Calculate balance from charges and payments
    total_charges = sum(
        charge["amount"] for charge in store["charges"].values()
        if charge["billing_account_id"] == account_id
    )
    total_payments = sum(
        payment["amount"] for payment in store["payments"].values()
        if payment["billing_account_id"] == account_id and payment["status"] == "completed"
    )
    
    account["current_balance"] = total_charges - total_payments

# Charge functions
def create_charge(store: dict[str, Any], account_id: str, data: ChargeCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "billing_account_id": account_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["charges"][record_id] = record
    
    # Update billing account balance
    _update_billing_account_balance(store, account_id)
    
    return record

def get_charges(store: dict[str, Any], account_id: str, charge_type: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = [charge for charge in store["charges"].values() 
             if charge["billing_account_id"] == account_id]
    
    # Filter by charge type
    if charge_type:
        items = [i for i in items if i.get("charge_type") == charge_type]
    
    # Sort by applied_date desc
    items.sort(key=lambda i: i.get("applied_date") or date.min, reverse=True)
    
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

# Invoice functions
def create_invoice(store: dict[str, Any], data: InvoiceCreateRequest) -> dict:
    # Validate billing account exists
    if not store["billing_accounts"].get(data.billing_account_id):
        raise ValueError("Billing account not found")
    
    # Validate charges exist and belong to the account
    total_amount = Decimal("0.00")
    for charge_id in data.charge_ids:
        charge = store["charges"].get(charge_id)
        if not charge:
            raise ValueError(f"Charge {charge_id} not found")
        if charge["billing_account_id"] != data.billing_account_id:
            raise ValueError(f"Charge {charge_id} belongs to different account")
        total_amount += charge["amount"]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate invoice number
    today = datetime.utcnow().date()
    date_str = today.strftime("%Y%m%d")
    existing_today = [i for i in store["invoices"].values() 
                     if i["invoice_number"].startswith(f"INV-{date_str}")]
    seq_num = len(existing_today) + 1
    invoice_number = f"INV-{date_str}-{seq_num:04d}"
    
    record = {
        "id": record_id,
        "billing_account_id": data.billing_account_id,
        "invoice_number": invoice_number,
        "invoice_date": data.invoice_date,
        "due_date": data.due_date,
        "total_amount": total_amount,
        "paid_amount": Decimal("0.00"),
        "status": "draft",
        "charge_ids": data.charge_ids,
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record
    return record

def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if invoice:
        # Update paid amount
        _update_invoice_paid_amount(store, invoice_id)
    return invoice

def get_invoices(store: dict[str, Any], billing_account_id: Optional[str] = None,
                status: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["invoices"].values())
    
    # Filter by billing account
    if billing_account_id:
        items = [i for i in items if i.get("billing_account_id") == billing_account_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Update paid amounts and sort
    for item in items:
        _update_invoice_paid_amount(store, item["id"])
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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

def send_invoice(store: dict[str, Any], invoice_id: str, data: SendInvoiceRequest) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None
    
    now = datetime.utcnow()
    invoice["status"] = "sent"
    invoice["updated_at"] = now
    
    # Simulate sending
    delivery_method = data.delivery_method
    if delivery_method == "both":
        delivery_method = "email"  # Primary method for response
    
    return {
        "success": True,
        "delivery_method": delivery_method,
        "sent_at": now
    }

def _update_invoice_paid_amount(store: dict[str, Any], invoice_id: str) -> None:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return
    
    # Calculate paid amount from payments that reference this invoice
    paid_amount = Decimal("0.00")
    for payment in store["payments"].values():
        if (payment["status"] == "completed" and 
            payment.get("invoice_ids") and 
            invoice_id in payment["invoice_ids"]):
            # Proportional allocation if payment covers multiple invoices
            invoice_count = len(payment["invoice_ids"])
            paid_amount += payment["amount"] / invoice_count
    
    invoice["paid_amount"] = paid_amount
    
    # Update status based on payment
    if paid_amount >= invoice["total_amount"]:
        invoice["status"] = "paid"
    elif (invoice["due_date"] and 
          date.today() > invoice["due_date"] and 
          invoice["status"] not in ["paid", "cancelled"]):
        invoice["status"] = "overdue"

# Payment functions
def create_payment(store: dict[str, Any], data: PaymentCreateRequest) -> dict:
    # Validate billing account exists
    if not store["billing_accounts"].get(data.billing_account_id):
        raise ValueError("Billing account not found")
    
    # Validate invoice_ids if provided
    if data.invoice_ids:
        for invoice_id in data.invoice_ids:
            invoice = store["invoices"].get(invoice_id)
            if not invoice:
                raise ValueError(f"Invoice {invoice_id} not found")
            if invoice["billing_account_id"] != data.billing_account_id:
                raise ValueError(f"Invoice {invoice_id} belongs to different account")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate payment processing
    status = "completed"  # Simplified - always successful
    processed_at = now
    transaction_id = f"txn_{uuid.uuid4().hex[:12]}" if data.payment_method == "card" else None
    
    record = {
        "id": record_id,
        "billing_account_id": data.billing_account_id,
        "invoice_ids": data.invoice_ids,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "payment_gateway": data.payment_gateway,
        "transaction_id": transaction_id,
        "status": status,
        "failure_reason": None,
        "processed_at": processed_at,
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    
    # Update billing account balance
    _update_billing_account_balance(store, data.billing_account_id)
    
    # Update invoice paid amounts
    if data.invoice_ids:
        for invoice_id in data.invoice_ids:
            _update_invoice_paid_amount(store, invoice_id)
    
    return record

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store["payments"].get(payment_id)

def get_payments(store: dict[str, Any], billing_account_id: Optional[str] = None,
                status: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["payments"].values())
    
    # Filter by billing account
    if billing_account_id:
        items = [i for i in items if i.get("billing_account_id") == billing_account_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["guests"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create room types and rooms
    room_type_1 = str(uuid.uuid4())
    room_type_2 = str(uuid.uuid4())
    store["room_types"] = {
        room_type_1: {
            "id": room_type_1,
            "name": "Standard Queen",
            "description": "Standard room with queen bed",
            "base_rate": Decimal("150.00")
        },
        room_type_2: {
            "id": room_type_2,
            "name": "Deluxe Suite",
            "description": "Deluxe suite with king bed and sitting area",
            "base_rate": Decimal("250.00")
        }
    }
    
    room_1 = str(uuid.uuid4())
    room_2 = str(uuid.uuid4())
    room_3 = str(uuid.uuid4())
    store["rooms"] = {
        room_1: {"id": room_1, "number": "101", "room_type_id": room_type_1, "status": "available"},
        room_2: {"id": room_2, "number": "102", "room_type_id": room_type_1, "status": "occupied"},
        room_3: {"id": room_3, "number": "201", "room_type_id": room_type_2, "status": "available"}
    }
    
    # Create sample guests
    guest_1 = str(uuid.uuid4())
    guest_2 = str(uuid.uuid4())
    guest_3 = str(uuid.uuid4())
    
    store["guests"][guest_1] = {
        "id": guest_1,
        "email": "john.smith@email.com",
        "phone": "+1-555-0123",
        "first_name": "John",
        "last_name": "Smith",
        "date_of_birth": date(1985, 6, 15),
        "nationality": "United States",
        "id_type": "drivers_license",
        "id_number": "DL123456789",
        "emergency_contact_name": "Jane Smith",
        "emergency_contact_phone": "+1-555-0124",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    store["guests"][guest_2] = {
        "id": guest_2,
        "email": "maria.garcia@email.com",
        "phone": "+1-555-0125",
        "first_name": "Maria",
        "last_name": "Garcia",
        "date_of_birth": date(1990, 3, 22),
        "nationality": "Mexico",
        "id_type": "passport",
        "id_number": "P987654321",
        "emergency_contact_name": None,
        "emergency_contact_phone": None,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    
    store["guests"][guest_3] = {
        "id": guest_3,
        "email": "david.wilson@email.com",
        "phone": "+1-555-0126",
        "first_name": "David",
        "last_name": "Wilson",
        "date_of_birth": date(1978, 11, 8),
        "nationality": "Canada",
        "id_type": "passport",
        "id_number": "C456789123",
        "emergency_contact_name": "Sarah Wilson",
        "emergency_contact_phone": "+1-555-0127",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create billing accounts
    for guest_id in [guest_1, guest_2, guest_3]:
        account_id = str(uuid.uuid4())
        store["billing_accounts"][account_id] = {
            "id": account_id,
            "guest_id": guest_id,
            "account_type": "individual",
            "credit_limit": None,
            "current_balance": Decimal("0.00"),
            "payment_terms": "immediate",
            "status": "active",
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=20),
        }
    
    # Create sample reservations
    reservation_1 = str(uuid.uuid4())
    store["reservations"][reservation_1] = {
        "id": reservation_1,
        "guest_id": guest_1,
        "check_in_date": today - timedelta(days=3),
        "check_out_date": today + timedelta(days=2),
        "room_type_id": room_type_1,
        "room_id": room_2,
        "confirmation_number": f"RES-{(today - timedelta(days=7)).strftime('%Y%m%d')}-0001",
        "base_rate": Decimal("150.00"),
        "total_reserved_amount": Decimal("750.00"),  # 5 nights
        "status": "checked_in",
        "check_in_time": datetime.combine(today - timedelta(days=3), datetime.min.time().replace(hour=15)),
        "check_out_time": None,
        "notes": "Late arrival requested",
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=3),
    }
    
    reservation_2 = str(uuid.uuid4())
    store["reservations"][reservation_2] = {
        "id": reservation_2,
        "guest_id": guest_2,
        "check_in_date": today + timedelta(days=7),
        "check_out_date": today + timedelta(days=10),
        "room_type_id": room_type_2,
        "room_id": None,
        "confirmation_number": f"RES-{today.strftime('%Y%m%d')}-0002",
        "base_rate": Decimal("250.00"),
        "total_reserved_amount": Decimal("750.00"),  # 3 nights
        "status": "reserved",
        "check_in_time": None,
        "check_out_time": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    reservation_3 = str(uuid.uuid4())
    store["reservations"][reservation_3] = {
        "id": reservation_3,
        "guest_id": guest_3,
        "check_in_date": today - timedelta(days=10),
        "check_out_date": today - timedelta(days=8),
        "room_type_id": room_type_1,
        "room_id": room_1,
        "confirmation_number": f"RES-{(today - timedelta(days=15)).strftime('%Y%m%d')}-0001",
        "base_rate": Decimal("150.00"),
        "total_reserved_amount": Decimal("300.00"),  # 2 nights
        "status": "checked_out",
        "check_in_time": datetime.combine(today - timedelta(days=10), datetime.min.time().replace(hour=15)),
        "check_out_time": datetime.combine(today - timedelta(days=8), datetime.min.time().replace(hour=11)),
        "notes": "Early checkout",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=8),
    }
    
    # Get billing account for guest_3 to add charges
    guest_3_billing = None
    for account in store["billing_accounts"].values():
        if account["guest_id"] == guest_3:
            guest_3_billing = account
            break
    
    # Create sample charges for checked-out guest
    if guest_3_billing:
        charge_1 = str(uuid.uuid4())
        store["charges"][charge_1] = {
            "id": charge_1,
            "billing_account_id": guest_3_billing["id"],
            "charge_type": "room",
            "amount": Decimal("300.00"),
            "description": "Room charges for 2 nights",
            "reference": store["reservations"][reservation_3]["confirmation_number"],
            "applied_date": today - timedelta(days=8),
            "created_by": None,
            "created_at": now - timedelta(days=8),
            "updated_at": now - timedelta(days=8),
        }
        
        charge_2 = str(uuid.uuid4())
        store["charges"][charge_2] = {
            "id": charge_2,
            "billing_account_id": guest_3_billing["id"],
            "charge_type": "tax",
            "amount": Decimal("30.00"),
            "description": "Room tax (10%)",
            "reference": store["reservations"][reservation_3]["confirmation_number"],
            "applied_date": today - timedelta(days=8),
            "created_by": None,
            "created_at": now - timedelta(days=8),
            "updated_at": now - timedelta(days=8),
        }
        
        # Create sample invoice
        invoice_1 = str(uuid.uuid4())
        store["invoices"][invoice_1] = {
            "id": invoice_1,
            "billing_account_id": guest_3_billing["id"],
            "invoice_number": f"INV-{(today - timedelta(days=7)).strftime('%Y%m%d')}-0001",
            "invoice_date": today - timedelta(days=7),
            "due_date": today + timedelta(days=23),
            "total_amount": Decimal("330.00"),
            "paid_amount": Decimal("330.00"),
            "status": "paid",
            "charge_ids": [charge_1, charge_2],
            "created_at": now - timedelta(days=7),
            "updated_at": now - timedelta(days=6),
        }
        
        # Create sample payment
        payment_1 = str(uuid.uuid4())
        store["payments"][payment_1] = {
            "id": payment_1,
            "billing_account_id": guest_3_billing["id"],
            "invoice_ids": [invoice_1],
            "amount": Decimal("330.00"),
            "payment_method": "card",
            "payment_gateway": "stripe",
            "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
            "status": "completed",
            "failure_reason": None,
            "processed_at": now - timedelta(days=6),
            "created_at": now - timedelta(days=6),
            "updated_at": now - timedelta(days=6),
        }
        
        # Update billing account balance
        guest_3_billing["current_balance"] = Decimal("0.00")  # Paid in full