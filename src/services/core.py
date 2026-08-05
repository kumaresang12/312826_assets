import uuid
from datetime import datetime
from typing import Any, Optional, Dict
from src.schemas import (
    ConvertCurrencyRequest, ConversionResult, ExchangeRates,
    RateProvider, RateProviderUpdate, ConversionRecord, 
    ConversionRecordCreate, ConversionHistoryResponse
)
from src.database import get_store

_CONVERSION_RECORDS_COLLECTION = "conversion_records"
_RATE_PROVIDERS_COLLECTION = "rate_providers"

# Mock exchange rates - in production, these would come from external APIs
_MOCK_RATES = {
    "USD": 1.0,
    "EUR": 0.85,
    "GBP": 0.73,
    "JPY": 110.0,
    "CHF": 0.92,
    "CAD": 1.25,
    "AUD": 1.35,
    "NZD": 1.42,
    "CNY": 6.45,
    "INR": 74.5
}

def convert_currency(store: dict[str, Any], amount: float, from_currency: str, to_currency: str) -> ConversionResult:
    """Convert currency using active rate provider."""
    # Get active provider
    providers = list(store[_RATE_PROVIDERS_COLLECTION].values())
    active_provider = next((p for p in providers if p["is_active"]), None)
    
    if not active_provider:
        # Fallback to default provider
        active_provider = {"id": "default", "name": "Default Provider"}
    
    # Calculate conversion rate
    if from_currency == to_currency:
        rate = 1.0
        converted_amount = amount
    else:
        # Convert through USD as base
        from_usd_rate = _MOCK_RATES.get(from_currency, 1.0)
        to_usd_rate = _MOCK_RATES.get(to_currency, 1.0)
        rate = to_usd_rate / from_usd_rate
        converted_amount = amount * rate
    
    # Round based on currency precision
    if to_currency == "JPY":
        converted_amount = round(converted_amount, 0)
    else:
        converted_amount = round(converted_amount, 2)
    
    # Create conversion record
    record_data = ConversionRecordCreate(
        amount=amount,
        from_currency=from_currency,
        to_currency=to_currency,
        rate=rate,
        converted_amount=converted_amount
    )
    create_conversion_record(store, record_data)
    
    return ConversionResult(
        amount=amount,
        from_currency=from_currency,
        to_currency=to_currency,
        rate=rate,
        converted_amount=converted_amount,
        timestamp=datetime.utcnow(),
        provider=active_provider["name"]
    )

def get_exchange_rates(store: dict[str, Any], base_currency: str = "USD") -> ExchangeRates:
    """Get current exchange rates for base currency."""
    # Get active provider
    providers = list(store[_RATE_PROVIDERS_COLLECTION].values())
    active_provider = next((p for p in providers if p["is_active"]), None)
    
    if not active_provider:
        active_provider = {"name": "Default Provider"}
    
    # Calculate rates relative to base currency
    base_rate = _MOCK_RATES.get(base_currency, 1.0)
    rates = {}
    
    for currency, usd_rate in _MOCK_RATES.items():
        if currency != base_currency:
            rates[currency] = round(usd_rate / base_rate, 8)
    
    return ExchangeRates(
        base_currency=base_currency,
        rates=rates,
        timestamp=datetime.utcnow(),
        provider=active_provider["name"]
    )

def get_rate_providers(store: dict[str, Any]) -> list[dict]:
    """Get all rate providers."""
    return list(store[_RATE_PROVIDERS_COLLECTION].values())

def get_rate_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    """Get specific rate provider."""
    return store[_RATE_PROVIDERS_COLLECTION].get(provider_id)

def update_rate_provider(store: dict[str, Any], provider_id: str, data: RateProviderUpdate) -> Optional[dict]:
    """Update rate provider configuration."""
    provider = store[_RATE_PROVIDERS_COLLECTION].get(provider_id)
    if not provider:
        return None
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        provider[field] = value
    
    provider["last_updated"] = datetime.utcnow()
    return provider

def get_conversion_history(
    store: dict[str, Any],
    from_currency: Optional[str] = None,
    to_currency: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> ConversionHistoryResponse:
    """Get paginated conversion history with optional filters."""
    items = list(store[_CONVERSION_RECORDS_COLLECTION].values())
    
    # Apply filters
    if from_currency:
        items = [i for i in items if i.get("from_currency") == from_currency]
    
    if to_currency:
        items = [i for i in items if i.get("to_currency") == to_currency]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return ConversionHistoryResponse(
        items=paginated,
        total=total,
        page=page,
        page_size=page_size
    )

def create_conversion_record(store: dict[str, Any], data: ConversionRecordCreate) -> dict:
    """Create new conversion record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    
    store[_CONVERSION_RECORDS_COLLECTION][record_id] = record
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed rate providers
    if not store[_RATE_PROVIDERS_COLLECTION]:
        providers = [
            {
                "id": "static-rates",
                "name": "Static Rate Provider",
                "type": "static",
                "is_active": True,
                "status": "healthy",
                "config": {"update_interval": 3600},
                "last_updated": datetime.utcnow(),
                "error_message": None
            },
            {
                "id": "live-rates",
                "name": "Live Rate Provider",
                "type": "live",
                "is_active": False,
                "status": "healthy",
                "config": {"api_key": "demo_key", "endpoint": "https://api.example.com/rates"},
                "last_updated": datetime.utcnow(),
                "error_message": None
            },
            {
                "id": "periodic-rates",
                "name": "Periodic Rate Provider",
                "type": "periodic",
                "is_active": False,
                "status": "degraded",
                "config": {"update_frequency": "hourly"},
                "last_updated": datetime.utcnow(),
                "error_message": "Connection timeout"
            }
        ]
        
        for provider in providers:
            store[_RATE_PROVIDERS_COLLECTION][provider["id"]] = provider
    
    # Seed some conversion records
    if not store[_CONVERSION_RECORDS_COLLECTION]:
        sample_conversions = [
            ConversionRecordCreate(
                amount=100.0,
                from_currency="USD",
                to_currency="EUR",
                rate=0.85,
                converted_amount=85.0
            ),
            ConversionRecordCreate(
                amount=50.0,
                from_currency="EUR",
                to_currency="GBP",
                rate=0.86,
                converted_amount=43.0
            ),
            ConversionRecordCreate(
                amount=1000.0,
                from_currency="USD",
                to_currency="JPY",
                rate=110.0,
                converted_amount=110000.0
            )
        ]
        
        for conversion in sample_conversions:
            create_conversion_record(store, conversion)