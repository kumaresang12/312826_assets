import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    TransactionRequest, CustomerRequest, GstReturnRequest,
    TransactionUpdate, CustomerUpdate, GstReturnUpdate
)

# Shop state for interstate calculation
SHOP_STATE = "Maharashtra"

# CRUD for Transactions
def create_transaction(store: dict[str, Any], data: TransactionRequest) -> dict:
    # Validate customer exists
    customer = store["customers"].get(data.customer_id)
    if not customer:
        raise ValueError("Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate GST amount and total
    gst_amount = Decimal(str(data.amount)) * Decimal(str(data.gst_rate)) / Decimal("100")
    total_amount = Decimal(str(data.amount)) + gst_amount
    
    # Determine if interstate
    is_interstate = customer["state"] != SHOP_STATE
    
    record = {
        "id": record_id,
        "invoice_number": data.invoice_number,
        "transaction_date": data.transaction_date,
        "customer_id": data.customer_id,
        "customer_name": customer["name"],
        "transaction_type": data.transaction_type,
        "amount": data.amount,
        "gst_rate": data.gst_rate,
        "gst_amount": gst_amount,
        "total_amount": total_amount,
        "hsn_code": data.hsn_code,
        "description": data.description,
        "place_of_supply": data.place_of_supply,
        "is_interstate": is_interstate,
        "created_at": now,
        "updated_at": now,
    }
    store["transactions"][record_id] = record
    
    # Update customer aggregates
    _update_customer_aggregates(store, data.customer_id)
    
    return record

def get_transaction(store: dict[str, Any], transaction_id: str) -> Optional[dict]:
    transaction = store["transactions"].get(transaction_id)
    if not transaction:
        return None
    
    # Ensure customer_name is populated
    customer = store["customers"].get(transaction["customer_id"])
    if customer:
        transaction["customer_name"] = customer["name"]
    
    return transaction

def get_transactions(store: dict[str, Any], search: str = None, transaction_type: str = None,
                    gst_rate: float = None, date_from: date = None, date_to: date = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["transactions"].values())
    
    # Add customer names
    for item in items:
        customer = store["customers"].get(item["customer_id"])
        if customer:
            item["customer_name"] = customer["name"]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("invoice_number", "")).lower() 
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Type filter
    if transaction_type:
        items = [i for i in items if i.get("transaction_type") == transaction_type]
    
    # GST rate filter
    if gst_rate is not None:
        items = [i for i in items if i.get("gst_rate") == gst_rate]
    
    # Date range filters
    if date_from:
        items = [i for i in items if i.get("transaction_date") >= date_from]
    if date_to:
        items = [i for i in items if i.get("transaction_date") <= date_to]
    
    # Sort by transaction_date desc
    items.sort(key=lambda i: i.get("transaction_date") or date.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_transaction(store: dict[str, Any], transaction_id: str, data: TransactionRequest) -> Optional[dict]:
    record = store["transactions"].get(transaction_id)
    if not record:
        return None
    
    # Validate customer exists
    customer = store["customers"].get(data.customer_id)
    if not customer:
        raise ValueError("Customer not found")
    
    old_customer_id = record["customer_id"]
    
    # Update record
    gst_amount = Decimal(str(data.amount)) * Decimal(str(data.gst_rate)) / Decimal("100")
    total_amount = Decimal(str(data.amount)) + gst_amount
    is_interstate = customer["state"] != SHOP_STATE
    
    record.update({
        "invoice_number": data.invoice_number,
        "transaction_date": data.transaction_date,
        "customer_id": data.customer_id,
        "customer_name": customer["name"],
        "transaction_type": data.transaction_type,
        "amount": data.amount,
        "gst_rate": data.gst_rate,
        "gst_amount": gst_amount,
        "total_amount": total_amount,
        "hsn_code": data.hsn_code,
        "description": data.description,
        "place_of_supply": data.place_of_supply,
        "is_interstate": is_interstate,
        "updated_at": datetime.utcnow(),
    })
    
    # Update customer aggregates for both old and new customer
    _update_customer_aggregates(store, old_customer_id)
    if old_customer_id != data.customer_id:
        _update_customer_aggregates(store, data.customer_id)
    
    return record

def delete_transaction(store: dict[str, Any], transaction_id: str) -> bool:
    if transaction_id not in store["transactions"]:
        return False
    
    transaction = store["transactions"][transaction_id]
    customer_id = transaction["customer_id"]
    
    del store["transactions"][transaction_id]
    
    # Update customer aggregates
    _update_customer_aggregates(store, customer_id)
    
    return True

# CRUD for Customers
def create_customer(store: dict[str, Any], data: CustomerRequest) -> dict:
    # Validate GSTIN uniqueness
    if data.gstin:
        existing = next((c for c in store["customers"].values() if c.get("gstin") == data.gstin), None)
        if existing:
            raise ValueError("GSTIN already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "total_transactions": 0,
        "total_amount": Decimal("0"),
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    
    return record

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store["customers"].get(customer_id)
    if not customer:
        return None
    
    # Ensure aggregates are up to date
    _update_customer_aggregates(store, customer_id)
    return store["customers"][customer_id]

def get_customers(store: dict[str, Any], search: str = None, customer_type: str = None,
                 state: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["customers"].values())
    
    # Update aggregates for all customers
    for customer in items:
        _update_customer_aggregates(store, customer["id"])
    items = list(store["customers"].values())  # Refresh after updates
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Type filter
    if customer_type:
        items = [i for i in items if i.get("customer_type") == customer_type]
    
    # State filter
    if state:
        items = [i for i in items if i.get("state") == state]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name") or "", reverse=False)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerRequest) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    
    # Validate GSTIN uniqueness
    if data.gstin and data.gstin != record.get("gstin"):
        existing = next((c for c in store["customers"].values() if c.get("gstin") == data.gstin), None)
        if existing:
            raise ValueError("GSTIN already exists")
    
    old_state = record["state"]
    
    # Update record
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # If state changed, update is_interstate for all transactions
    if old_state != data.state:
        for transaction in store["transactions"].values():
            if transaction["customer_id"] == customer_id:
                transaction["is_interstate"] = data.state != SHOP_STATE
                transaction["updated_at"] = datetime.utcnow()
    
    # Update aggregates
    _update_customer_aggregates(store, customer_id)
    
    return record

def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    if customer_id not in store["customers"]:
        return False
    
    # Check for existing transactions
    has_transactions = any(t["customer_id"] == customer_id for t in store["transactions"].values())
    if has_transactions:
        raise ValueError("Cannot delete customer with existing transactions")
    
    del store["customers"][customer_id]
    return True

# CRUD for GST Returns
def create_gst_return(store: dict[str, Any], data: GstReturnRequest) -> dict:
    # Validate unique return_type + filing_period
    existing = next((
        r for r in store["gst_returns"].values()
        if r["return_type"] == data.return_type and r["filing_period"] == data.filing_period
    ), None)
    if existing:
        raise ValueError("GST return already exists for this period and type")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate due date
    due_date = _calculate_due_date(data.return_type, data.filing_period)
    
    record = {
        "id": record_id,
        "return_type": data.return_type,
        "filing_period": data.filing_period,
        "status": "draft",
        "due_date": due_date,
        "filed_date": None,
        "total_transactions": 0,
        "total_tax_amount": Decimal("0"),
        "is_overdue": False,
        "days_until_due": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["gst_returns"][record_id] = record
    
    # Update computed fields
    _update_gst_return_computed_fields(store, record_id)
    
    return record

def get_gst_return(store: dict[str, Any], return_id: str) -> Optional[dict]:
    gst_return = store["gst_returns"].get(return_id)
    if not gst_return:
        return None
    
    # Update computed fields
    _update_gst_return_computed_fields(store, return_id)
    return store["gst_returns"][return_id]

def get_gst_returns(store: dict[str, Any], return_type: str = None, status: str = None,
                   period_from: str = None, period_to: str = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["gst_returns"].values())
    
    # Update computed fields for all returns
    for gst_return in items:
        _update_gst_return_computed_fields(store, gst_return["id"])
    items = list(store["gst_returns"].values())  # Refresh after updates
    
    # Type filter
    if return_type:
        items = [i for i in items if i.get("return_type") == return_type]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Period range filters
    if period_from:
        items = [i for i in items if i.get("filing_period") >= period_from]
    if period_to:
        items = [i for i in items if i.get("filing_period") <= period_to]
    
    # Sort by filing_period desc
    items.sort(key=lambda i: i.get("filing_period") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_gst_return(store: dict[str, Any], return_id: str, data: GstReturnRequest) -> Optional[dict]:
    record = store["gst_returns"].get(return_id)
    if not record:
        return None
    
    # return_type and filing_period are immutable after creation
    if record["return_type"] != data.return_type or record["filing_period"] != data.filing_period:
        raise ValueError("Cannot change return_type or filing_period after creation")
    
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    _update_gst_return_computed_fields(store, return_id)
    
    return record

def delete_gst_return(store: dict[str, Any], return_id: str) -> bool:
    if return_id not in store["gst_returns"]:
        return False
    
    gst_return = store["gst_returns"][return_id]
    if gst_return["status"] != "draft":
        raise ValueError("Can only delete draft returns")
    
    del store["gst_returns"][return_id]
    return True

def file_gst_return(store: dict[str, Any], return_id: str) -> Optional[dict]:
    record = store["gst_returns"].get(return_id)
    if not record:
        return None
    
    if record["status"] == "filed":
        raise ValueError("Return already filed")
    
    # File the return
    record["status"] = "filed"
    record["filed_date"] = date.today()
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    _update_gst_return_computed_fields(store, return_id)
    
    return record

# Dashboard functions
def get_compliance_dashboard(store: dict[str, Any]) -> dict:
    returns = list(store["gst_returns"].values())
    
    # Update computed fields for all returns
    for gst_return in returns:
        _update_gst_return_computed_fields(store, gst_return["id"])
    returns = list(store["gst_returns"].values())  # Refresh
    
    total_returns = len(returns)
    filed_returns = sum(1 for r in returns if r["status"] == "filed")
    pending_returns = sum(1 for r in returns if r["status"] == "draft")
    overdue_returns = sum(1 for r in returns if r["status"] == "overdue")
    
    # Calculate compliance score
    compliance_score = int((filed_returns / total_returns * 100) if total_returns > 0 else 100)
    
    # Calculate total tax liability
    total_tax_liability = sum(Decimal(str(r["total_tax_amount"])) for r in returns)
    
    # Upcoming deadlines
    upcoming_deadlines = []
    today = date.today()
    for r in returns:
        if r["status"] != "filed":
            days_remaining = r["days_until_due"]
            if days_remaining >= 0:  # Only future deadlines
                if days_remaining <= 3:
                    status = "critical"
                elif days_remaining <= 7:
                    status = "warning"
                else:
                    status = "safe"
                
                upcoming_deadlines.append({
                    "return_type": r["return_type"],
                    "due_date": r["due_date"],
                    "days_remaining": days_remaining,
                    "status": status
                })
    
    upcoming_deadlines.sort(key=lambda x: x["days_remaining"])
    
    return {
        "compliance_score": compliance_score,
        "pending_returns": pending_returns,
        "overdue_returns": overdue_returns,
        "total_tax_liability": total_tax_liability,
        "upcoming_deadlines": upcoming_deadlines
    }

def get_analytics_dashboard(store: dict[str, Any], period: str = "monthly", months: int = 6) -> dict:
    transactions = list(store["transactions"].values())
    customers = list(store["customers"].values())
    
    # Calculate totals
    total_revenue = sum(Decimal(str(t["amount"])) for t in transactions)
    total_tax_collected = sum(Decimal(str(t["gst_amount"])) for t in transactions)
    
    # Monthly trends
    from collections import defaultdict
    monthly_data = defaultdict(lambda: {"revenue": Decimal("0"), "tax_amount": Decimal("0"), "count": 0})
    
    for transaction in transactions:
        month_key = transaction["transaction_date"].strftime("%Y-%m")
        monthly_data[month_key]["revenue"] += Decimal(str(transaction["amount"]))
        monthly_data[month_key]["tax_amount"] += Decimal(str(transaction["gst_amount"]))
        monthly_data[month_key]["count"] += 1
    
    monthly_trends = []
    for month, data in sorted(monthly_data.items()):
        monthly_trends.append({
            "month": month,
            "revenue": data["revenue"],
            "tax_amount": data["tax_amount"],
            "transaction_count": data["count"]
        })
    
    # GST rate breakdown
    rate_data = defaultdict(Decimal)
    for transaction in transactions:
        rate_data[transaction["gst_rate"]] += Decimal(str(transaction["amount"]))
    
    gst_rate_breakdown = []
    for rate, amount in rate_data.items():
        percentage = (amount / total_revenue * 100) if total_revenue > 0 else Decimal("0")
        gst_rate_breakdown.append({
            "gst_rate": float(rate),
            "amount": amount,
            "percentage": percentage
        })
    
    # Top customers
    customer_data = defaultdict(lambda: {"amount": Decimal("0"), "count": 0})
    for transaction in transactions:
        customer_id = transaction["customer_id"]
        customer_data[customer_id]["amount"] += Decimal(str(transaction["total_amount"]))
        customer_data[customer_id]["count"] += 1
    
    top_customers = []
    for customer_id, data in customer_data.items():
        customer = next((c for c in customers if c["id"] == customer_id), None)
        if customer:
            top_customers.append({
                "customer_name": customer["name"],
                "total_amount": data["amount"],
                "transaction_count": data["count"]
            })
    
    top_customers.sort(key=lambda x: x["total_amount"], reverse=True)
    top_customers = top_customers[:10]  # Top 10 customers
    
    return {
        "total_revenue": total_revenue,
        "total_tax_collected": total_tax_collected,
        "monthly_trends": monthly_trends[-months:],  # Last N months
        "gst_rate_breakdown": gst_rate_breakdown,
        "top_customers": top_customers
    }

# Helper functions
def _update_customer_aggregates(store: dict[str, Any], customer_id: str) -> None:
    """Update computed fields for a customer based on their transactions."""
    customer = store["customers"].get(customer_id)
    if not customer:
        return
    
    customer_transactions = [t for t in store["transactions"].values() if t["customer_id"] == customer_id]
    
    customer["total_transactions"] = len(customer_transactions)
    customer["total_amount"] = sum(Decimal(str(t["total_amount"])) for t in customer_transactions)
    customer["updated_at"] = datetime.utcnow()

def _calculate_due_date(return_type: str, filing_period: str) -> date:
    """Calculate due date based on return type and filing period."""
    year, month = filing_period.split("-")
    year, month = int(year), int(month)
    
    if return_type == "GSTR1":
        # Due on 11th of next month
        if month == 12:
            return date(year + 1, 1, 11)
        else:
            return date(year, month + 1, 11)
    elif return_type == "GSTR3B":
        # Due on 20th of next month
        if month == 12:
            return date(year + 1, 1, 20)
        else:
            return date(year, month + 1, 20)
    elif return_type == "GSTR9":
        # Due on 31st December of next financial year
        return date(year + 1, 12, 31)
    
    # Default fallback
    return date(year, month, 28)

def _update_gst_return_computed_fields(store: dict[str, Any], return_id: str) -> None:
    """Update computed fields for a GST return."""
    gst_return = store["gst_returns"].get(return_id)
    if not gst_return:
        return
    
    filing_period = gst_return["filing_period"]
    year, month = filing_period.split("-")
    
    # Find transactions in this period
    period_transactions = [
        t for t in store["transactions"].values()
        if t["transaction_date"].strftime("%Y-%m") == filing_period
    ]
    
    gst_return["total_transactions"] = len(period_transactions)
    gst_return["total_tax_amount"] = sum(Decimal(str(t["gst_amount"])) for t in period_transactions)
    
    # Update status and overdue flags
    today = date.today()
    due_date = gst_return["due_date"]
    
    if gst_return["filed_date"]:
        gst_return["status"] = "filed"
        gst_return["is_overdue"] = False
    elif today > due_date:
        gst_return["status"] = "overdue"
        gst_return["is_overdue"] = True
    else:
        gst_return["status"] = "draft"
        gst_return["is_overdue"] = False
    
    # Calculate days until due
    gst_return["days_until_due"] = (due_date - today).days
    gst_return["updated_at"] = datetime.utcnow()

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["customers"]:
        return  # Already seeded
    
    # Create sample customers
    customer_data = [
        {
            "name": "Rajesh Enterprises",
            "customer_type": "b2b",
            "gstin": "27ABCDE1234F1Z5",
            "email": "rajesh@enterprises.com",
            "phone": "9876543210",
            "address": "123 Business Street",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400001"
        },
        {
            "name": "Priya Textiles",
            "customer_type": "b2b",
            "gstin": "29FGHIJ5678K2A1",
            "email": "priya@textiles.com",
            "phone": "9876543211",
            "address": "456 Textile Lane",
            "city": "Bangalore",
            "state": "Karnataka",
            "pincode": "560001"
        },
        {
            "name": "Amit Kumar",
            "customer_type": "b2c",
            "email": "amit@gmail.com",
            "phone": "9876543212",
            "address": "789 Residential Colony",
            "city": "Delhi",
            "state": "Delhi",
            "pincode": "110001"
        },
        {
            "name": "Sunita Stores",
            "customer_type": "b2b",
            "gstin": "24LMNOP9012Q3R4",
            "email": "sunita@stores.com",
            "phone": "9876543213",
            "address": "321 Market Road",
            "city": "Ahmedabad",
            "state": "Gujarat",
            "pincode": "380001"
        }
    ]
    
    customers = []
    for data in customer_data:
        from src.schemas import CustomerRequest
        customer = create_customer(store, CustomerRequest(**data))
        customers.append(customer)
    
    # Create sample transactions
    today = date.today()
    transaction_data = [
        {
            "invoice_number": "INV-2024-001",
            "transaction_date": today - timedelta(days=10),
            "customer_id": customers[0]["id"],
            "transaction_type": "sale",
            "amount": Decimal("10000"),
            "gst_rate": 18,
            "hsn_code": "8471",
            "description": "Computer Hardware",
            "place_of_supply": "Maharashtra"
        },
        {
            "invoice_number": "INV-2024-002",
            "transaction_date": today - timedelta(days=8),
            "customer_id": customers[1]["id"],
            "transaction_type": "sale",
            "amount": Decimal("15000"),
            "gst_rate": 12,
            "hsn_code": "5208",
            "description": "Cotton Fabric",
            "place_of_supply": "Karnataka"
        },
        {
            "invoice_number": "INV-2024-003",
            "transaction_date": today - timedelta(days=5),
            "customer_id": customers[2]["id"],
            "transaction_type": "sale",
            "amount": Decimal("5000"),
            "gst_rate": 5,
            "hsn_code": "1006",
            "description": "Rice",
            "place_of_supply": "Delhi"
        },
        {
            "invoice_number": "INV-2024-004",
            "transaction_date": today - timedelta(days=3),
            "customer_id": customers[3]["id"],
            "transaction_type": "sale",
            "amount": Decimal("25000"),
            "gst_rate": 28,
            "hsn_code": "8703",
            "description": "Motor Vehicle Parts",
            "place_of_supply": "Gujarat"
        }
    ]
    
    for data in transaction_data:
        from src.schemas import TransactionRequest
        create_transaction(store, TransactionRequest(**data))
    
    # Create sample GST returns
    gst_return_data = [
        {
            "return_type": "GSTR1",
            "filing_period": "2024-01"
        },
        {
            "return_type": "GSTR3B",
            "filing_period": "2024-01"
        },
        {
            "return_type": "GSTR1",
            "filing_period": "2024-02"
        },
        {
            "return_type": "GSTR9",
            "filing_period": "2024-03"
        }
    ]
    
    for data in gst_return_data:
        from src.schemas import GstReturnRequest
        create_gst_return(store, GstReturnRequest(**data))