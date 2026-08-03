import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from io import StringIO
import csv
from fastapi import HTTPException
from fastapi.responses import StreamingResponse
from src.schemas import CloudAccountRequest, CloudAccountUpdate, CostAlertRequest, CostAlertUpdate
from src.database import get_store

_CLOUD_ACCOUNTS = "cloud_accounts"
_COST_DATA = "cost_data"
_COST_ALERTS = "cost_alerts"

# Cloud Account functions
def create_cloud_account(store: dict[str, Any], data: CloudAccountRequest) -> dict:
    # Check for duplicate provider + external_account_id
    for account in store[_CLOUD_ACCOUNTS].values():
        if (account["cloud_provider"] == data.cloud_provider and 
            account["external_account_id"] == data.external_account_id):
            raise HTTPException(status_code=422, detail="Account with this provider and external ID already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "last_sync_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_CLOUD_ACCOUNTS][record_id] = record
    return record

def get_cloud_accounts(store: dict[str, Any], provider: Optional[str] = None, 
                      status: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CLOUD_ACCOUNTS].values())
    
    # Filter by provider
    if provider:
        items = [item for item in items if item.get("cloud_provider") == provider]
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by account_name
    items.sort(key=lambda x: x.get("account_name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "accounts": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_cloud_account(store: dict[str, Any], account_id: str) -> Optional[dict]:
    return store[_CLOUD_ACCOUNTS].get(account_id)

def update_cloud_account(store: dict[str, Any], account_id: str, data: CloudAccountRequest) -> Optional[dict]:
    record = store[_CLOUD_ACCOUNTS].get(account_id)
    if not record:
        return None
    
    # Cannot change cloud_provider or external_account_id once set
    update_data = data.model_dump()
    if "cloud_provider" in update_data:
        del update_data["cloud_provider"]
    if "external_account_id" in update_data:
        del update_data["external_account_id"]
    
    for field, value in update_data.items():
        record[field] = value
    
    # Update last_sync_at if credentials changed
    if "credentials" in update_data:
        record["last_sync_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_cloud_account(store: dict[str, Any], account_id: str) -> bool:
    if account_id not in store[_CLOUD_ACCOUNTS]:
        return False
    
    # Soft delete by setting is_active=false
    record = store[_CLOUD_ACCOUNTS][account_id]
    record["is_active"] = False
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    
    # Cascade delete to related cost data and alerts
    # Remove cost data for this account
    cost_data_to_remove = [
        cid for cid, cost_record in store[_COST_DATA].items()
        if cost_record.get("account_id") == account_id
    ]
    for cid in cost_data_to_remove:
        del store[_COST_DATA][cid]
    
    # Remove cost alerts for this account
    alerts_to_remove = [
        aid for aid, alert_record in store[_COST_ALERTS].items()
        if alert_record.get("account_id") == account_id
    ]
    for aid in alerts_to_remove:
        del store[_COST_ALERTS][aid]
    
    return True

# Cost Data functions
def create_cost_data(store: dict[str, Any], data: dict) -> dict:
    # Verify account_id exists
    if data.get("account_id") and data["account_id"] not in store[_CLOUD_ACCOUNTS]:
        raise HTTPException(status_code=404, detail="Account not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "ingestion_timestamp": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_COST_DATA][record_id] = record
    return record

def get_cost_data(store: dict[str, Any], account_id: Optional[str] = None,
                 provider: Optional[str] = None, date_from: Optional[str] = None,
                 date_to: Optional[str] = None, group_by: Optional[str] = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COST_DATA].values())
    
    # Filter by account_id
    if account_id:
        items = [item for item in items if item.get("account_id") == account_id]
    
    # Filter by provider
    if provider:
        items = [item for item in items if item.get("cloud_provider") == provider]
    
    # Filter by date range
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [item for item in items if item.get("date") and item["date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [item for item in items if item.get("date") and item["date"] <= to_date]
        except ValueError:
            pass
    
    # Sort by date desc
    items.sort(key=lambda x: x.get("date") or date.min, reverse=True)
    
    # Calculate summary
    total_cost = sum(Decimal(str(item.get("total_cost", 0))) for item in items)
    
    # Calculate avg daily cost
    unique_dates = set(item.get("date") for item in items if item.get("date"))
    avg_daily_cost = total_cost / len(unique_dates) if unique_dates else Decimal("0")
    
    # Cost by provider
    cost_by_provider = {}
    for item in items:
        provider_key = item.get("cloud_provider", "unknown")
        cost = Decimal(str(item.get("total_cost", 0)))
        cost_by_provider[provider_key] = cost_by_provider.get(provider_key, Decimal("0")) + cost
    
    summary = {
        "total_cost": total_cost,
        "avg_daily_cost": avg_daily_cost,
        "cost_by_provider": cost_by_provider
    }
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "cost_records": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "summary": summary
    }

def export_cost_data(store: dict[str, Any], account_id: Optional[str] = None,
                    provider: Optional[str] = None, date_from: Optional[str] = None,
                    date_to: Optional[str] = None, format: str = "csv") -> StreamingResponse:
    # Use same filtering logic as get_cost_data
    result = get_cost_data(store, account_id, provider, date_from, date_to, page=1, page_size=10000)
    items = result["cost_records"]
    
    if format == "csv":
        output = StringIO()
        writer = csv.DictWriter(output, fieldnames=[
            "id", "date", "cloud_provider", "account_id", "account_name",
            "total_cost", "currency", "validation_status", "data_source", "ingestion_timestamp"
        ])
        writer.writeheader()
        for item in items:
            writer.writerow(item)
        
        def iter_csv():
            output.seek(0)
            yield output.getvalue()
        
        return StreamingResponse(iter_csv(), media_type="text/csv", 
                               headers={"Content-Disposition": "attachment; filename=cost_data.csv"})
    
    # For Excel format, return CSV for simplicity
    return export_cost_data(store, account_id, provider, date_from, date_to, "csv")

# Cost Alert functions
def _calculate_severity(threshold_value: Decimal, alert_type: str) -> str:
    if threshold_value > 1000:
        return "high"
    elif threshold_value > 500:
        return "medium"
    else:
        return "low"

def create_cost_alert(store: dict[str, Any], data: CostAlertRequest) -> dict:
    # Verify account_id exists if provided
    if data.account_id and data.account_id not in store[_CLOUD_ACCOUNTS]:
        raise HTTPException(status_code=404, detail="Account not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    severity = _calculate_severity(data.threshold_value, data.alert_type)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "severity": severity,
        "last_triggered_at": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COST_ALERTS][record_id] = record
    return record

def get_cost_alerts(store: dict[str, Any], account_id: Optional[str] = None,
                   status: Optional[str] = None, severity: Optional[str] = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COST_ALERTS].values())
    
    # Filter by account_id
    if account_id:
        items = [item for item in items if item.get("account_id") == account_id]
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Filter by severity
    if severity:
        items = [item for item in items if item.get("severity") == severity]
    
    # Sort by last_triggered_at desc, then by created_at desc
    items.sort(key=lambda x: (x.get("last_triggered_at") or datetime.min, 
                             x.get("created_at") or datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "alerts": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_cost_alert(store: dict[str, Any], alert_id: str) -> Optional[dict]:
    return store[_COST_ALERTS].get(alert_id)

def update_cost_alert(store: dict[str, Any], alert_id: str, data: CostAlertRequest) -> Optional[dict]:
    record = store[_COST_ALERTS].get(alert_id)
    if not record:
        return None
    
    # Verify account_id exists if provided
    if data.account_id and data.account_id not in store[_CLOUD_ACCOUNTS]:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Cannot change alert_type once created
    update_data = data.model_dump()
    if "alert_type" in update_data:
        del update_data["alert_type"]
    
    # Reset last_triggered_at if threshold changes
    if ("threshold_value" in update_data and 
        update_data["threshold_value"] != record.get("threshold_value")):
        record["last_triggered_at"] = None
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate severity
    record["severity"] = _calculate_severity(
        Decimal(str(record["threshold_value"])), 
        record["alert_type"]
    )
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_cost_alert(store: dict[str, Any], alert_id: str) -> bool:
    if alert_id not in store[_COST_ALERTS]:
        return False
    del store[_COST_ALERTS][alert_id]
    return True

def resolve_cost_alert(store: dict[str, Any], alert_id: str, resolution_notes: Optional[str]) -> Optional[dict]:
    record = store[_COST_ALERTS].get(alert_id)
    if not record:
        return None
    
    record["status"] = "resolved"
    record["resolution_notes"] = resolution_notes
    record["updated_at"] = datetime.utcnow()
    return record

# Dashboard functions
def get_dashboard_summary(store: dict[str, Any], period: str = "current_month") -> dict:
    cost_items = list(store[_COST_DATA].values())
    alert_items = list(store[_COST_ALERTS].values())
    
    today = date.today()
    
    # Calculate date range based on period
    if period == "current_month":
        start_date = today.replace(day=1)
        end_date = today
    elif period == "last_month":
        if today.month == 1:
            start_date = today.replace(year=today.year - 1, month=12, day=1)
            end_date = today.replace(day=1) - timedelta(days=1)
        else:
            start_date = today.replace(month=today.month - 1, day=1)
            if today.month == 1:
                next_month = today.replace(year=today.year, month=2, day=1)
            else:
                next_month = today.replace(month=today.month, day=1)
            end_date = next_month - timedelta(days=1)
    elif period == "last_3_months":
        start_date = today - timedelta(days=90)
        end_date = today
    elif period == "last_12_months":
        start_date = today - timedelta(days=365)
        end_date = today
    else:
        start_date = today.replace(day=1)
        end_date = today
    
    # Filter cost data by date range
    filtered_costs = [
        item for item in cost_items
        if item.get("date") and start_date <= item["date"] <= end_date
    ]
    
    # Calculate total spend
    total_spend = sum(Decimal(str(item.get("total_cost", 0))) for item in filtered_costs)
    
    # Spend by provider
    spend_by_provider = {"aws": Decimal("0"), "azure": Decimal("0"), "gcp": Decimal("0")}
    for item in filtered_costs:
        provider = item.get("cloud_provider", "unknown")
        cost = Decimal(str(item.get("total_cost", 0)))
        if provider in spend_by_provider:
            spend_by_provider[provider] += cost
    
    # Month over month change (simplified calculation)
    prev_month_start = start_date - timedelta(days=30)
    prev_month_end = start_date - timedelta(days=1)
    prev_costs = [
        item for item in cost_items
        if item.get("date") and prev_month_start <= item["date"] <= prev_month_end
    ]
    prev_spend = sum(Decimal(str(item.get("total_cost", 0))) for item in prev_costs)
    
    if prev_spend > 0:
        month_over_month_change = ((total_spend - prev_spend) / prev_spend * 100)
    else:
        month_over_month_change = Decimal("0")
    
    # Active alerts count
    active_alerts = sum(1 for alert in alert_items if alert.get("status") == "active")
    
    # Top spending accounts
    account_costs = {}
    account_info = {}
    for item in filtered_costs:
        account_id = item.get("account_id")
        if account_id:
            cost = Decimal(str(item.get("total_cost", 0)))
            account_costs[account_id] = account_costs.get(account_id, Decimal("0")) + cost
            if account_id not in account_info:
                account = store[_CLOUD_ACCOUNTS].get(account_id, {})
                account_info[account_id] = {
                    "account_name": account.get("account_name", "Unknown"),
                    "provider": account.get("cloud_provider", "unknown")
                }
    
    top_spending = sorted(account_costs.items(), key=lambda x: x[1], reverse=True)[:5]
    top_spending_accounts = [
        {
            "account_name": account_info.get(account_id, {}).get("account_name", "Unknown"),
            "provider": account_info.get(account_id, {}).get("provider", "unknown"),
            "cost": cost
        }
        for account_id, cost in top_spending
    ]
    
    # Monthly trend (last 12 months)
    monthly_trend = []
    for i in range(12):
        month_date = today.replace(day=1) - timedelta(days=30 * i)
        month_start = month_date.replace(day=1)
        if month_date.month == 12:
            month_end = month_date.replace(year=month_date.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            month_end = month_date.replace(month=month_date.month + 1, day=1) - timedelta(days=1)
        
        month_costs = [
            item for item in cost_items
            if item.get("date") and month_start <= item["date"] <= month_end
        ]
        
        aws_cost = sum(Decimal(str(item.get("total_cost", 0))) 
                      for item in month_costs if item.get("cloud_provider") == "aws")
        azure_cost = sum(Decimal(str(item.get("total_cost", 0))) 
                        for item in month_costs if item.get("cloud_provider") == "azure")
        gcp_cost = sum(Decimal(str(item.get("total_cost", 0))) 
                      for item in month_costs if item.get("cloud_provider") == "gcp")
        
        monthly_trend.append({
            "month": month_start.isoformat(),
            "total_cost": aws_cost + azure_cost + gcp_cost,
            "aws_cost": aws_cost,
            "azure_cost": azure_cost,
            "gcp_cost": gcp_cost
        })
    
    monthly_trend.reverse()  # oldest first
    
    return {
        "total_spend": total_spend,
        "spend_by_provider": spend_by_provider,
        "month_over_month_change": month_over_month_change,
        "active_alerts": active_alerts,
        "top_spending_accounts": top_spending_accounts,
        "monthly_trend": monthly_trend
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_CLOUD_ACCOUNTS]:
        return  # Already seeded
    
    # Create sample cloud accounts
    from src.schemas import CloudAccountRequest, CostAlertRequest
    
    accounts_data = [
        CloudAccountRequest(
            account_name="Production AWS",
            cloud_provider="aws",
            external_account_id="123456789012",
            credentials={"access_key": "AKIA...", "secret_key": "***"},
            is_active=True
        ),
        CloudAccountRequest(
            account_name="Development Azure",
            cloud_provider="azure",
            external_account_id="sub-dev-001",
            credentials={"tenant_id": "tenant-123", "client_id": "client-456"},
            is_active=True
        ),
        CloudAccountRequest(
            account_name="Analytics GCP",
            cloud_provider="gcp",
            external_account_id="gcp-analytics-789",
            credentials={"project_id": "analytics-project", "service_account": "sa@project.iam"},
            is_active=True
        )
    ]
    
    created_accounts = []
    for account_data in accounts_data:
        account = create_cloud_account(store, account_data)
        created_accounts.append(account)
    
    # Create sample cost data
    today = date.today()
    for i, account in enumerate(created_accounts):
        for days_back in range(0, 30):
            cost_date = today - timedelta(days=days_back)
            base_cost = 1000 + (i * 500)  # Different cost levels per account
            daily_variation = (days_back % 7) * 50  # Weekly pattern
            
            cost_record = {
                "date": cost_date,
                "cloud_provider": account["cloud_provider"],
                "account_id": account["id"],
                "account_name": account["account_name"],
                "total_cost": Decimal(str(base_cost + daily_variation)),
                "currency": "USD",
                "validation_status": "validated",
                "data_source": f"{account['cloud_provider']}_billing_api"
            }
            create_cost_data(store, cost_record)
    
    # Create sample cost alerts
    alerts_data = [
        CostAlertRequest(
            name="High Monthly Spend Alert",
            description="Alert when monthly spend exceeds $5000",
            alert_type="threshold_breach",
            threshold_value=Decimal("5000"),
            threshold_type="absolute",
            account_id=created_accounts[0]["id"],
            is_enabled=True
        ),
        CostAlertRequest(
            name="Month over Month Increase",
            description="Alert on 20% month over month increase",
            alert_type="month_over_month",
            threshold_value=Decimal("20"),
            threshold_type="percentage",
            cloud_provider="aws",
            is_enabled=True
        ),
        CostAlertRequest(
            name="Cost Anomaly Detection",
            description="Alert on unusual spending patterns",
            alert_type="anomaly",
            threshold_value=Decimal("100"),
            threshold_type="absolute",
            is_enabled=True
        )
    ]
    
    for alert_data in alerts_data:
        create_cost_alert(store, alert_data)