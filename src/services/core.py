import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException

from src.database import get_store
from src.schemas import ConversionCreate, FavoritePairCreate

# In-memory exchange rate cache
_rate_cache = {}
_rate_cache_timestamp = None
_cache_ttl_hours = 1

# Mock exchange rates - in production this would call an external API
MOCK_RATES = {
    "USD": {"EUR": 0.85, "GBP": 0.73, "JPY": 110.0, "CAD": 1.25, "AUD": 1.35, "CHF": 0.92, "CNY": 6.45},
    "EUR": {"USD": 1.18, "GBP": 0.86, "JPY": 129.5, "CAD": 1.47, "AUD": 1.59, "CHF": 1.08, "CNY": 7.6},
    "GBP": {"USD": 1.37, "EUR": 1.16, "JPY": 150.8, "CAD": 1.71, "AUD": 1.85, "CHF": 1.26, "CNY": 8.84},
    "JPY": {"USD": 0.0091, "EUR": 0.0077, "GBP": 0.0066, "CAD": 0.0114, "AUD": 0.0123, "CHF": 0.0084, "CNY": 0.059},
    "CAD": {"USD": 0.80, "EUR": 0.68, "GBP": 0.58, "JPY": 88.0, "AUD": 1.08, "CHF": 0.74, "CNY": 5.16},
    "AUD": {"USD": 0.74, "EUR": 0.63, "GBP": 0.54, "JPY": 81.5, "CAD": 0.93, "CHF": 0.68, "CNY": 4.78},
    "CHF": {"USD": 1.09, "EUR": 0.93, "GBP": 0.79, "JPY": 119.6, "CAD": 1.36, "AUD": 1.47, "CNY": 7.03},
    "CNY": {"USD": 0.155, "EUR": 0.132, "GBP": 0.113, "JPY": 17.0, "CAD": 0.194, "AUD": 0.209, "CHF": 0.142},
}

def convert_currency(store: dict[str, Any], data: ConversionCreate) -> dict:
    """Convert amount between currencies and store the conversion record."""
    # Validate currencies exist
    currencies = get_currencies(store)
    currency_codes = [c["code"] for c in currencies]
    
    if data.from_currency not in currency_codes:
        raise HTTPException(status_code=400, detail=f"Unsupported currency: {data.from_currency}")
    if data.to_currency not in currency_codes:
        raise HTTPException(status_code=400, detail=f"Unsupported currency: {data.to_currency}")
    
    if data.from_currency == data.to_currency:
        raise HTTPException(status_code=400, detail="From and to currencies cannot be the same")
    
    # Get exchange rate
    rate_info = _get_exchange_rate(data.from_currency, data.to_currency)
    exchange_rate = rate_info["rate"]
    rate_timestamp = rate_info["timestamp"]
    
    # Calculate conversion
    converted_amount = round(data.amount * exchange_rate, 2)
    
    # Create record
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "amount": data.amount,
        "from_currency": data.from_currency,
        "to_currency": data.to_currency,
        "converted_amount": converted_amount,
        "exchange_rate": exchange_rate,
        "rate_timestamp": rate_timestamp,
        "created_at": now,
    }
    
    store["conversions"][record_id] = record
    return record

def get_conversions(store: dict[str, Any], from_currency: Optional[str] = None,
                   to_currency: Optional[str] = None, date_from: Optional[str] = None,
                   date_to: Optional[str] = None, sort_by: str = "created_at", 
                   order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    """Get conversion history with filtering, sorting, and pagination."""
    items = list(store["conversions"].values())
    
    # Filter by currencies
    if from_currency:
        items = [i for i in items if i.get("from_currency") == from_currency]
    if to_currency:
        items = [i for i in items if i.get("to_currency") == to_currency]
    
    # Filter by date range
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from + "T00:00:00")
            items = [i for i in items if i.get("created_at") >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to + "T23:59:59")
            items = [i for i in items if i.get("created_at") <= to_date]
        except ValueError:
            pass
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "amount":
        items.sort(key=lambda i: i.get("amount") or 0, reverse=reverse)
    elif sort_by == "converted_amount":
        items.sort(key=lambda i: i.get("converted_amount") or 0, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def delete_conversion(store: dict[str, Any], conversion_id: str) -> bool:
    """Delete a conversion record."""
    if conversion_id not in store["conversions"]:
        return False
    del store["conversions"][conversion_id]
    return True

def get_exchange_rates(store: dict[str, Any], base_currency: str = "USD") -> dict:
    """Get exchange rates for a base currency."""
    global _rate_cache, _rate_cache_timestamp
    
    now = datetime.utcnow()
    cache_key = base_currency
    
    # Check cache
    if (_rate_cache_timestamp and 
        now - _rate_cache_timestamp < timedelta(hours=_cache_ttl_hours) and
        cache_key in _rate_cache):
        return {
            "base_currency": base_currency,
            "rates": _rate_cache[cache_key],
            "timestamp": _rate_cache_timestamp,
            "source": "cached"
        }
    
    # Mock API call - get rates for base currency
    rates = MOCK_RATES.get(base_currency, {})
    if not rates:
        # If base currency not in our mock data, create inverse rates
        rates = {}
        for currency, currency_rates in MOCK_RATES.items():
            if base_currency in currency_rates:
                rates[currency] = round(1 / currency_rates[base_currency], 6)
    
    # Update cache
    _rate_cache[cache_key] = rates
    _rate_cache_timestamp = now
    
    return {
        "base_currency": base_currency,
        "rates": rates,
        "timestamp": now,
        "source": "live"
    }

def get_currencies(store: dict[str, Any]) -> List[dict]:
    """Get list of supported currencies."""
    return list(store["currencies"].values())

def create_favorite(store: dict[str, Any], data: FavoritePairCreate) -> dict:
    """Add a favorite currency pair."""
    # Validate currencies exist
    currencies = get_currencies(store)
    currency_codes = [c["code"] for c in currencies]
    
    if data.from_currency not in currency_codes:
        raise HTTPException(status_code=400, detail=f"Unsupported currency: {data.from_currency}")
    if data.to_currency not in currency_codes:
        raise HTTPException(status_code=400, detail=f"Unsupported currency: {data.to_currency}")
    
    if data.from_currency == data.to_currency:
        raise HTTPException(status_code=400, detail="From and to currencies cannot be the same")
    
    # Check for duplicates
    existing = [f for f in store["favorite_pairs"].values() 
               if f["from_currency"] == data.from_currency and f["to_currency"] == data.to_currency]
    if existing:
        raise HTTPException(status_code=400, detail="This currency pair is already in favorites")
    
    # Create favorite
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "from_currency": data.from_currency,
        "to_currency": data.to_currency,
        "label": data.label,
        "created_at": now,
    }
    
    store["favorite_pairs"][record_id] = record
    return record

def get_favorites(store: dict[str, Any]) -> List[dict]:
    """Get all favorite currency pairs."""
    items = list(store["favorite_pairs"].values())
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return items

def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Delete a favorite currency pair."""
    if favorite_id not in store["favorite_pairs"]:
        return False
    del store["favorite_pairs"][favorite_id]
    return True

def _get_exchange_rate(from_currency: str, to_currency: str) -> dict:
    """Get exchange rate between two currencies."""
    now = datetime.utcnow()
    
    # Check if we have direct rate
    if from_currency in MOCK_RATES and to_currency in MOCK_RATES[from_currency]:
        rate = MOCK_RATES[from_currency][to_currency]
    elif to_currency in MOCK_RATES and from_currency in MOCK_RATES[to_currency]:
        # Use inverse rate
        rate = 1 / MOCK_RATES[to_currency][from_currency]
    else:
        # Cross rate via USD
        if from_currency == "USD":
            rate = MOCK_RATES.get("USD", {}).get(to_currency, 1.0)
        elif to_currency == "USD":
            usd_rates = MOCK_RATES.get("USD", {})
            from_rate = next((1/v for k, v in usd_rates.items() if k == from_currency), None)
            rate = from_rate if from_rate else 1.0
        else:
            # Both non-USD, convert via USD
            usd_rates = MOCK_RATES.get("USD", {})
            from_to_usd = 1 / usd_rates.get(from_currency, 1.0) if from_currency in usd_rates else 1.0
            usd_to_target = usd_rates.get(to_currency, 1.0)
            rate = from_to_usd * usd_to_target
    
    return {
        "rate": round(rate, 6),
        "timestamp": now
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed currencies
    if not store["currencies"]:
        currencies_data = [
            {"code": "USD", "name": "US Dollar", "symbol": "$", "flag_emoji": "🇺🇸"},
            {"code": "EUR", "name": "Euro", "symbol": "€", "flag_emoji": "🇪🇺"},
            {"code": "GBP", "name": "British Pound", "symbol": "£", "flag_emoji": "🇬🇧"},
            {"code": "JPY", "name": "Japanese Yen", "symbol": "¥", "flag_emoji": "🇯🇵"},
            {"code": "CAD", "name": "Canadian Dollar", "symbol": "C$", "flag_emoji": "🇨🇦"},
            {"code": "AUD", "name": "Australian Dollar", "symbol": "A$", "flag_emoji": "🇦🇺"},
            {"code": "CHF", "name": "Swiss Franc", "symbol": "CHF", "flag_emoji": "🇨🇭"},
            {"code": "CNY", "name": "Chinese Yuan", "symbol": "¥", "flag_emoji": "🇨🇳"},
            {"code": "INR", "name": "Indian Rupee", "symbol": "₹", "flag_emoji": "🇮🇳"},
            {"code": "BRL", "name": "Brazilian Real", "symbol": "R$", "flag_emoji": "🇧🇷"},
            {"code": "KRW", "name": "South Korean Won", "symbol": "₩", "flag_emoji": "🇰🇷"},
            {"code": "MXN", "name": "Mexican Peso", "symbol": "$", "flag_emoji": "🇲🇽"},
            {"code": "SGD", "name": "Singapore Dollar", "symbol": "S$", "flag_emoji": "🇸🇬"},
            {"code": "NZD", "name": "New Zealand Dollar", "symbol": "NZ$", "flag_emoji": "🇳🇿"},
            {"code": "ZAR", "name": "South African Rand", "symbol": "R", "flag_emoji": "🇿🇦"},
        ]
        
        for currency_data in currencies_data:
            store["currencies"][currency_data["code"]] = currency_data
    
    # Seed sample conversions
    if not store["conversions"]:
        now = datetime.utcnow()
        sample_conversions = [
            {
                "amount": 100.0,
                "from_currency": "USD",
                "to_currency": "EUR",
                "converted_amount": 85.0,
                "exchange_rate": 0.85,
                "rate_timestamp": now - timedelta(hours=2),
                "created_at": now - timedelta(hours=2)
            },
            {
                "amount": 500.0,
                "from_currency": "EUR",
                "to_currency": "GBP",
                "converted_amount": 430.0,
                "exchange_rate": 0.86,
                "rate_timestamp": now - timedelta(hours=1),
                "created_at": now - timedelta(hours=1)
            },
            {
                "amount": 1000.0,
                "from_currency": "GBP",
                "to_currency": "JPY",
                "converted_amount": 150800.0,
                "exchange_rate": 150.8,
                "rate_timestamp": now - timedelta(minutes=30),
                "created_at": now - timedelta(minutes=30)
            }
        ]
        
        for conversion_data in sample_conversions:
            record_id = str(uuid.uuid4())
            conversion_data["id"] = record_id
            store["conversions"][record_id] = conversion_data
    
    # Seed sample favorites
    if not store["favorite_pairs"]:
        now = datetime.utcnow()
        sample_favorites = [
            {
                "from_currency": "USD",
                "to_currency": "EUR",
                "label": "Dollar to Euro",
                "created_at": now - timedelta(days=1)
            },
            {
                "from_currency": "GBP", 
                "to_currency": "USD",
                "label": "Pound to Dollar",
                "created_at": now - timedelta(days=2)
            }
        ]
        
        for favorite_data in sample_favorites:
            record_id = str(uuid.uuid4())
            favorite_data["id"] = record_id
            store["favorite_pairs"][record_id] = favorite_data