import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List, Dict
from src.schemas import (
    FavoriteCreate, ConversionRequest, ConversionHistoryRequest, Currency
)
from src.database import get_store

FAVORITES_COLLECTION = "favorites"
HISTORY_COLLECTION = "conversion_history"

# Mock exchange rates - in production this would call an external API
MOCK_EXCHANGE_RATES = {
    "USD": {
        "EUR": 0.85, "GBP": 0.73, "JPY": 110.0, "CAD": 1.25, "AUD": 1.35,
        "CHF": 0.92, "CNY": 6.45, "INR": 74.5, "MXN": 20.1, "BRL": 5.2,
        "SGD": 1.35, "HKD": 7.8, "NZD": 1.42, "SEK": 8.6, "NOK": 8.9,
        "DKK": 6.35, "ZAR": 15.2, "KRW": 1180.0, "AED": 3.67
    }
}

# Cache for exchange rates
_rate_cache: Dict[str, Dict] = {}
_cache_expiry: Optional[datetime] = None

def _get_cached_rates(base_currency: str) -> Optional[Dict]:
    """Get cached exchange rates if still valid."""
    global _cache_expiry
    if _cache_expiry and datetime.utcnow() < _cache_expiry:
        return _rate_cache.get(base_currency)
    return None

def _cache_rates(base_currency: str, rates: Dict) -> None:
    """Cache exchange rates for 5 minutes."""
    global _cache_expiry
    _rate_cache[base_currency] = rates
    _cache_expiry = datetime.utcnow() + timedelta(minutes=5)

def _calculate_exchange_rate(from_currency: str, to_currency: str) -> float:
    """Calculate exchange rate between two currencies."""
    if from_currency == to_currency:
        return 1.0
    
    # Get USD rates
    usd_rates = MOCK_EXCHANGE_RATES["USD"]
    
    if from_currency == "USD":
        return usd_rates.get(to_currency, 1.0)
    elif to_currency == "USD":
        return 1.0 / usd_rates.get(from_currency, 1.0)
    else:
        # Convert via USD: from -> USD -> to
        from_to_usd = 1.0 / usd_rates.get(from_currency, 1.0)
        usd_to_target = usd_rates.get(to_currency, 1.0)
        return from_to_usd * usd_to_target

def get_exchange_rates(
    store: dict[str, Any], 
    base_currency: str, 
    target_currencies: List[str]
) -> dict:
    """Get current exchange rates for the base currency."""
    # Check cache first
    cached = _get_cached_rates(base_currency)
    if cached:
        rates = cached["rates"]
        if target_currencies:
            rates = {k: v for k, v in rates.items() if k in target_currencies}
        return {
            "base": base_currency,
            "rates": rates,
            "last_updated": cached["last_updated"]
        }
    
    # Generate fresh rates
    all_currencies = [
        "USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "CNY", "INR", "MXN",
        "BRL", "SGD", "HKD", "NZD", "SEK", "NOK", "DKK", "ZAR", "KRW", "AED"
    ]
    
    rates = {}
    for currency in all_currencies:
        if currency != base_currency:
            rates[currency] = _calculate_exchange_rate(base_currency, currency)
    
    # Filter by target currencies if specified
    if target_currencies:
        rates = {k: v for k, v in rates.items() if k in target_currencies}
    
    now = datetime.utcnow()
    result = {
        "base": base_currency,
        "rates": rates,
        "last_updated": now
    }
    
    # Cache the full rates (not filtered)
    full_rates = {}
    for currency in all_currencies:
        if currency != base_currency:
            full_rates[currency] = _calculate_exchange_rate(base_currency, currency)
    
    _cache_rates(base_currency, {
        "rates": full_rates,
        "last_updated": now
    })
    
    return result

def convert_currency(store: dict[str, Any], data: ConversionRequest) -> dict:
    """Convert amount between currencies."""
    exchange_rate = _calculate_exchange_rate(data.from_currency, data.to_currency)
    converted_amount = data.amount * exchange_rate
    
    return {
        "amount": data.amount,
        "from_currency": data.from_currency,
        "to_currency": data.to_currency,
        "converted_amount": round(converted_amount, 2),
        "exchange_rate": round(exchange_rate, 6),
        "converted_at": datetime.utcnow()
    }

def get_favorites(store: dict[str, Any]) -> List[dict]:
    """Get all favorite currency pairs ordered by created_at DESC."""
    favorites = list(store[FAVORITES_COLLECTION].values())
    favorites.sort(key=lambda x: x["created_at"], reverse=True)
    return favorites

def create_favorite(store: dict[str, Any], data: FavoriteCreate) -> dict:
    """Create a new favorite currency pair."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "from_currency": data.from_currency,
        "to_currency": data.to_currency,
        "nickname": data.nickname,
        "created_at": now
    }
    
    store[FAVORITES_COLLECTION][record_id] = record
    return record

def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Delete a favorite currency pair."""
    if favorite_id not in store[FAVORITES_COLLECTION]:
        return False
    del store[FAVORITES_COLLECTION][favorite_id]
    return True

def get_conversion_history(
    store: dict[str, Any],
    from_currency: Optional[str] = None,
    to_currency: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get conversion history with optional filters and pagination."""
    items = list(store[HISTORY_COLLECTION].values())
    
    # Apply filters
    if from_currency:
        items = [i for i in items if i.get("from_currency") == from_currency]
    if to_currency:
        items = [i for i in items if i.get("to_currency") == to_currency]
    
    # Sort by created_at DESC
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    has_next = start + page_size < total
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "has_next": has_next
    }

def create_conversion_history(store: dict[str, Any], data: ConversionHistoryRequest) -> dict:
    """Create a new conversion history entry."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "amount": data.amount,
        "from_currency": data.from_currency,
        "to_currency": data.to_currency,
        "converted_amount": data.converted_amount,
        "exchange_rate": data.exchange_rate,
        "created_at": now
    }
    
    store[HISTORY_COLLECTION][record_id] = record
    return record

def delete_conversion_history(store: dict[str, Any], history_id: str) -> bool:
    """Delete a conversion history entry."""
    if history_id not in store[HISTORY_COLLECTION]:
        return False
    del store[HISTORY_COLLECTION][history_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed favorites
    if not store[FAVORITES_COLLECTION]:
        favorites_data = [
            {"from_currency": "USD", "to_currency": "EUR", "nickname": "US to Euro"},
            {"from_currency": "GBP", "to_currency": "USD", "nickname": "Pound to Dollar"},
            {"from_currency": "JPY", "to_currency": "USD", "nickname": "Yen to Dollar"},
            {"from_currency": "CAD", "to_currency": "EUR", "nickname": "Canadian to Euro"},
        ]
        
        for fav_data in favorites_data:
            create_favorite(store, FavoriteCreate(**fav_data))
    
    # Seed conversion history
    if not store[HISTORY_COLLECTION]:
        now = datetime.utcnow()
        history_data = [
            {
                "amount": 1000.0,
                "from_currency": "USD",
                "to_currency": "EUR",
                "converted_amount": 850.0,
                "exchange_rate": 0.85
            },
            {
                "amount": 500.0,
                "from_currency": "GBP",
                "to_currency": "USD",
                "converted_amount": 684.93,
                "exchange_rate": 1.36986
            },
            {
                "amount": 100000.0,
                "from_currency": "JPY",
                "to_currency": "USD",
                "converted_amount": 909.09,
                "exchange_rate": 0.00909
            },
        ]
        
        for hist_data in history_data:
            create_conversion_history(store, ConversionHistoryRequest(**hist_data))