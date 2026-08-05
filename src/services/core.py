import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import ConversionRequest
from src.database import get_store

_CURRENCIES_COLLECTION = "currencies"
_CONVERSIONS_COLLECTION = "conversions"
_EXCHANGE_RATES_COLLECTION = "exchange_rates"

# Mock exchange rates - in a real app, this would come from an external API
_MOCK_RATES = {
    ("USD", "EUR"): 0.85,
    ("USD", "GBP"): 0.73,
    ("USD", "JPY"): 110.0,
    ("USD", "CAD"): 1.25,
    ("USD", "AUD"): 1.35,
    ("USD", "CHF"): 0.92,
    ("USD", "CNY"): 6.45,
    ("USD", "INR"): 74.5,
    ("EUR", "USD"): 1.18,
    ("EUR", "GBP"): 0.86,
    ("EUR", "JPY"): 129.4,
    ("GBP", "USD"): 1.37,
    ("GBP", "EUR"): 1.16,
    ("JPY", "USD"): 0.0091,
    ("CAD", "USD"): 0.80,
    ("AUD", "USD"): 0.74,
    ("CHF", "USD"): 1.09,
    ("CNY", "USD"): 0.155,
    ("INR", "USD"): 0.0134
}

def get_currencies(store: dict[str, Any], search: Optional[str] = None) -> List[dict]:
    """Get list of supported currencies with optional search."""
    currencies = list(store[_CURRENCIES_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        currencies = [
            c for c in currencies 
            if search_lower in c.get("code", "").lower() or search_lower in c.get("name", "").lower()
        ]
    
    return currencies

def convert_currency(store: dict[str, Any], data: ConversionRequest) -> dict:
    """Convert amount between currencies and save to history."""
    # Validate currencies exist
    if data.from_currency not in store[_CURRENCIES_COLLECTION]:
        raise HTTPException(status_code=400, detail=f"Currency {data.from_currency} not supported")
    if data.to_currency not in store[_CURRENCIES_COLLECTION]:
        raise HTTPException(status_code=400, detail=f"Currency {data.to_currency} not supported")
    
    # Check if same currency
    if data.from_currency == data.to_currency:
        raise HTTPException(status_code=400, detail="Cannot convert between the same currency")
    
    # Get exchange rate
    exchange_rate = _get_exchange_rate(store, data.from_currency, data.to_currency)
    converted_amount = round(data.amount * exchange_rate, 2)
    
    # Create conversion record
    conversion_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    conversion = {
        "id": conversion_id,
        "amount": data.amount,
        "from_currency": data.from_currency,
        "to_currency": data.to_currency,
        "converted_amount": converted_amount,
        "exchange_rate": exchange_rate,
        "created_at": now
    }
    
    store[_CONVERSIONS_COLLECTION][conversion_id] = conversion
    
    # Limit history to last 1000 records
    if len(store[_CONVERSIONS_COLLECTION]) > 1000:
        # Sort by created_at and keep only the latest 1000
        all_conversions = list(store[_CONVERSIONS_COLLECTION].values())
        all_conversions.sort(key=lambda x: x["created_at"], reverse=True)
        
        # Keep only the latest 1000
        to_keep = all_conversions[:1000]
        store[_CONVERSIONS_COLLECTION] = {c["id"]: c for c in to_keep}
    
    return conversion

def get_conversions(store: dict[str, Any], from_currency: Optional[str] = None, 
                   to_currency: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get paginated conversion history with optional filtering."""
    conversions = list(store[_CONVERSIONS_COLLECTION].values())
    
    # Filter by from_currency
    if from_currency:
        conversions = [c for c in conversions if c.get("from_currency") == from_currency]
    
    # Filter by to_currency
    if to_currency:
        conversions = [c for c in conversions if c.get("to_currency") == to_currency]
    
    # Sort by created_at descending
    conversions.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(conversions)
    start = (page - 1) * page_size
    paginated = conversions[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_conversion(store: dict[str, Any], conversion_id: str) -> Optional[dict]:
    """Get conversion by ID."""
    return store[_CONVERSIONS_COLLECTION].get(conversion_id)

def delete_conversion(store: dict[str, Any], conversion_id: str) -> bool:
    """Delete conversion from history."""
    if conversion_id not in store[_CONVERSIONS_COLLECTION]:
        return False
    del store[_CONVERSIONS_COLLECTION][conversion_id]
    return True

def get_exchange_rates(store: dict[str, Any], base_currency: str = "USD", 
                      target_currencies: Optional[List[str]] = None) -> dict:
    """Get current exchange rates for currency pairs."""
    # Validate base currency exists
    if base_currency not in store[_CURRENCIES_COLLECTION]:
        raise HTTPException(status_code=400, detail=f"Base currency {base_currency} not supported")
    
    # If no target currencies specified, get rates for all currencies
    if not target_currencies:
        target_currencies = [code for code in store[_CURRENCIES_COLLECTION].keys() if code != base_currency]
    
    # Validate all target currencies exist
    for target in target_currencies:
        if target not in store[_CURRENCIES_COLLECTION]:
            raise HTTPException(status_code=400, detail=f"Target currency {target} not supported")
    
    # Get rates
    rates = []
    now = datetime.utcnow()
    
    for target in target_currencies:
        if target == base_currency:
            continue
            
        rate = _get_exchange_rate(store, base_currency, target)
        rates.append({
            "from_currency": base_currency,
            "to_currency": target,
            "rate": rate,
            "updated_at": now
        })
    
    return {
        "base_currency": base_currency,
        "rates": rates,
        "updated_at": now
    }

def _get_exchange_rate(store: dict[str, Any], from_currency: str, to_currency: str) -> float:
    """Get exchange rate between two currencies."""
    # Check cache first
    rate_key = f"{from_currency}_{to_currency}"
    cached_rate = store[_EXCHANGE_RATES_COLLECTION].get(rate_key)
    
    if cached_rate:
        # Check if rate is still fresh (1 hour)
        updated_at = cached_rate.get("updated_at")
        if updated_at and datetime.utcnow() - updated_at < timedelta(hours=1):
            return cached_rate["rate"]
    
    # Get rate from mock data (in real app, this would be an external API)
    rate = _MOCK_RATES.get((from_currency, to_currency))
    
    if rate is None:
        # Try reverse rate
        reverse_rate = _MOCK_RATES.get((to_currency, from_currency))
        if reverse_rate:
            rate = 1.0 / reverse_rate
        else:
            # Default to 1.0 if no rate found
            rate = 1.0
    
    # Cache the rate
    store[_EXCHANGE_RATES_COLLECTION][rate_key] = {
        "from_currency": from_currency,
        "to_currency": to_currency,
        "rate": rate,
        "updated_at": datetime.utcnow()
    }
    
    return rate

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed currencies
    if not store[_CURRENCIES_COLLECTION]:
        currencies_data = [
            {"code": "USD", "name": "US Dollar", "symbol": "$", "flag_url": "https://flagcdn.com/us.svg"},
            {"code": "EUR", "name": "Euro", "symbol": "€", "flag_url": "https://flagcdn.com/eu.svg"},
            {"code": "GBP", "name": "British Pound", "symbol": "£", "flag_url": "https://flagcdn.com/gb.svg"},
            {"code": "JPY", "name": "Japanese Yen", "symbol": "¥", "flag_url": "https://flagcdn.com/jp.svg"},
            {"code": "CAD", "name": "Canadian Dollar", "symbol": "C$", "flag_url": "https://flagcdn.com/ca.svg"},
            {"code": "AUD", "name": "Australian Dollar", "symbol": "A$", "flag_url": "https://flagcdn.com/au.svg"},
            {"code": "CHF", "name": "Swiss Franc", "symbol": "CHF", "flag_url": "https://flagcdn.com/ch.svg"},
            {"code": "CNY", "name": "Chinese Yuan", "symbol": "¥", "flag_url": "https://flagcdn.com/cn.svg"},
            {"code": "INR", "name": "Indian Rupee", "symbol": "₹", "flag_url": "https://flagcdn.com/in.svg"}
        ]
        
        for currency_data in currencies_data:
            store[_CURRENCIES_COLLECTION][currency_data["code"]] = currency_data
    
    # Seed some sample conversions
    if not store[_CONVERSIONS_COLLECTION]:
        sample_conversions = [
            {
                "id": str(uuid.uuid4()),
                "amount": 100.0,
                "from_currency": "USD",
                "to_currency": "EUR",
                "converted_amount": 85.0,
                "exchange_rate": 0.85,
                "created_at": datetime.utcnow() - timedelta(days=1)
            },
            {
                "id": str(uuid.uuid4()),
                "amount": 50.0,
                "from_currency": "EUR",
                "to_currency": "GBP",
                "converted_amount": 43.0,
                "exchange_rate": 0.86,
                "created_at": datetime.utcnow() - timedelta(hours=12)
            },
            {
                "id": str(uuid.uuid4()),
                "amount": 200.0,
                "from_currency": "USD",
                "to_currency": "JPY",
                "converted_amount": 22000.0,
                "exchange_rate": 110.0,
                "created_at": datetime.utcnow() - timedelta(hours=6)
            },
            {
                "id": str(uuid.uuid4()),
                "amount": 75.0,
                "from_currency": "GBP",
                "to_currency": "USD",
                "converted_amount": 102.75,
                "exchange_rate": 1.37,
                "created_at": datetime.utcnow() - timedelta(hours=2)
            }
        ]
        
        for conversion in sample_conversions:
            store[_CONVERSIONS_COLLECTION][conversion["id"]] = conversion