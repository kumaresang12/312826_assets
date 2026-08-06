"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ConversionRequest,
    FavoritePairCreate,
    FavoritePairUpdate,
)

_CURRENCIES = "currencies"
_CONVERSION_HISTORY = "conversion_history"
_FAVORITE_PAIRS = "favorite_pairs"
_EXCHANGE_RATE_CACHE = "exchange_rate_cache"

# Static exchange rates (simulating external API data)
_BASE_RATES_USD: dict[str, float] = {
    "USD": 1.0,
    "EUR": 0.8542,
    "GBP": 0.7325,
    "JPY": 149.85,
    "CAD": 1.3654,
    "AUD": 1.5321,
    "CHF": 0.8712,
    "CNY": 7.2456,
    "INR": 83.1245,
    "MXN": 17.0532,
    "BRL": 4.9876,
    "KRW": 1328.45,
    "SGD": 1.3421,
    "HKD": 7.8123,
    "NZD": 1.6234,
}


def _get_rate_from_usd(target: str) -> Optional[float]:
    """Get exchange rate from USD to target currency."""
    return _BASE_RATES_USD.get(target)


def _calculate_cross_rate(from_currency: str, to_currency: str) -> Optional[float]:
    """Calculate cross rate between two currencies via USD."""
    from_usd = _BASE_RATES_USD.get(from_currency)
    to_usd = _BASE_RATES_USD.get(to_currency)
    if from_usd is None or to_usd is None:
        return None
    # Cross rate: to_currency/from_currency = (to_currency/USD) / (from_currency/USD)
    return to_usd / from_usd


# Currency Functions
def get_currencies(store: dict[str, Any]) -> list[dict]:
    """Returns all supported currencies sorted alphabetically by code."""
    currencies = list(store[_CURRENCIES].values())
    currencies.sort(key=lambda c: c.get("code", ""))
    return currencies


def _currency_exists(store: dict[str, Any], code: str) -> bool:
    """Check if a currency code exists."""
    return code in store[_CURRENCIES]


# Exchange Rate Functions
def get_exchange_rates(store: dict[str, Any], base_currency: str) -> Optional[dict]:
    """Get current exchange rates for a base currency."""
    if not _currency_exists(store, base_currency):
        return None
    
    # Check cache
    cache_key = base_currency
    cache = store[_EXCHANGE_RATE_CACHE].get(cache_key)
    now = datetime.utcnow()
    
    source = "api"
    if cache:
        expires_at = cache.get("expires_at")
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at.replace("Z", "+00:00").replace("+00:00", ""))
        
        if expires_at and now < expires_at:
            source = "cache"
        else:
            source = "stale_cache"
    
    # Calculate rates from base currency
    rates = {}
    base_rate_from_usd = _BASE_RATES_USD.get(base_currency)
    if base_rate_from_usd is None:
        return None
    
    for currency_code in store[_CURRENCIES].keys():
        if currency_code == base_currency:
            rates[currency_code] = 1.0
        else:
            cross_rate = _calculate_cross_rate(base_currency, currency_code)
            if cross_rate is not None:
                rates[currency_code] = round(cross_rate, 6)
    
    # Update cache
    store[_EXCHANGE_RATE_CACHE][cache_key] = {
        "base_currency": base_currency,
        "rates": rates,
        "fetched_at": now.isoformat() + "Z",
        "expires_at": (now + timedelta(hours=1)).isoformat() + "Z",
    }
    
    return {
        "base_currency": base_currency,
        "rates": rates,
        "last_updated": now,
        "source": source,
    }


# Conversion Functions
def convert_currency(store: dict[str, Any], data: ConversionRequest) -> Optional[dict]:
    """Convert an amount from one currency to another."""
    source_currency = data.source_currency.upper()
    target_currency = data.target_currency.upper()
    
    # Validate currencies exist
    if not _currency_exists(store, source_currency) or not _currency_exists(store, target_currency):
        return None
    
    # Get exchange rate
    if source_currency == target_currency:
        exchange_rate = 1.0
        rate_source = "api"
    else:
        rates_response = get_exchange_rates(store, source_currency)
        if rates_response is None:
            return None
        exchange_rate = rates_response["rates"].get(target_currency)
        if exchange_rate is None:
            return None
        rate_source = rates_response.get("source", "api")
    
    # Calculate conversion
    source_amount = round(data.amount, 2)
    target_amount = round(source_amount * exchange_rate, 4)
    inverse_rate = round(1.0 / exchange_rate, 6) if exchange_rate != 0 else 0
    now = datetime.utcnow()
    
    result = {
        "source_currency": source_currency,
        "target_currency": target_currency,
        "source_amount": source_amount,
        "target_amount": target_amount,
        "exchange_rate": round(exchange_rate, 6),
        "inverse_rate": inverse_rate,
        "converted_at": now,
        "rate_source": rate_source,
    }
    
    # Save to history if requested
    if data.save_to_history:
        record_id = str(uuid.uuid4())
        history_record = {
            "id": record_id,
            "source_currency": source_currency,
            "target_currency": target_currency,
            "source_amount": source_amount,
            "target_amount": target_amount,
            "exchange_rate": round(exchange_rate, 6),
            "inverse_rate": inverse_rate,
            "rate_source": rate_source,
            "created_at": now,
        }
        store[_CONVERSION_HISTORY][record_id] = history_record
        result["id"] = record_id
    
    return result


def get_conversions(
    store: dict[str, Any],
    source_currency: Optional[str] = None,
    target_currency: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated conversion history with filters."""
    items = list(store[_CONVERSION_HISTORY].values())
    
    # Filter by source currency
    if source_currency:
        items = [i for i in items if i.get("source_currency") == source_currency]
    
    # Filter by target currency
    if target_currency:
        items = [i for i in items if i.get("target_currency") == target_currency]
    
    # Filter by date range
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d")
            items = [i for i in items if _get_datetime(i.get("created_at")) >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d") + timedelta(days=1)
            items = [i for i in items if _get_datetime(i.get("created_at")) < to_date]
        except ValueError:
            pass
    
    # Sort
    valid_sort_fields = ["created_at", "source_amount", "target_amount"]
    if sort_by not in valid_sort_fields:
        sort_by = "created_at"
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def _get_datetime(value: Any) -> datetime:
    """Convert value to datetime for comparison."""
    if isinstance(value, datetime):
        return value
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00").replace("+00:00", ""))
        except ValueError:
            pass
    return datetime.min


def get_conversion(store: dict[str, Any], conversion_id: str) -> Optional[dict]:
    """Get a single conversion by ID."""
    return store[_CONVERSION_HISTORY].get(conversion_id)


def delete_conversion(store: dict[str, Any], conversion_id: str) -> bool:
    """Delete a conversion from history."""
    if conversion_id not in store[_CONVERSION_HISTORY]:
        return False
    del store[_CONVERSION_HISTORY][conversion_id]
    return True


# Favorite Pair Functions
def create_favorite_pair(store: dict[str, Any], data: FavoritePairCreate) -> Optional[dict]:
    """Create a new favorite currency pair."""
    source_currency = data.source_currency.upper()
    target_currency = data.target_currency.upper()
    
    # Validate currencies exist
    if not _currency_exists(store, source_currency) or not _currency_exists(store, target_currency):
        return None
    
    # Check source != target
    if source_currency == target_currency:
        return None
    
    # Check for duplicate pair
    for pair in store[_FAVORITE_PAIRS].values():
        if pair.get("source_currency") == source_currency and pair.get("target_currency") == target_currency:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "source_currency": source_currency,
        "target_currency": target_currency,
        "label": data.label,
        "display_order": data.display_order,
        "created_at": now,
        "updated_at": now,
    }
    store[_FAVORITE_PAIRS][record_id] = record
    return record


def get_favorite_pairs(store: dict[str, Any]) -> list[dict]:
    """Get all favorite pairs ordered by display_order, then created_at."""
    pairs = list(store[_FAVORITE_PAIRS].values())
    pairs.sort(key=lambda p: (p.get("display_order", 0), p.get("created_at") or ""))
    return pairs


def get_favorite_pair(store: dict[str, Any], pair_id: str) -> Optional[dict]:
    """Get a single favorite pair by ID."""
    return store[_FAVORITE_PAIRS].get(pair_id)


def update_favorite_pair(store: dict[str, Any], pair_id: str, data: FavoritePairUpdate) -> Optional[dict]:
    """Update a favorite pair (label and display_order only)."""
    record = store[_FAVORITE_PAIRS].get(pair_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ["label", "display_order"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_favorite_pair(store: dict[str, Any], pair_id: str) -> bool:
    """Delete a favorite pair."""
    if pair_id not in store[_FAVORITE_PAIRS]:
        return False
    del store[_FAVORITE_PAIRS][pair_id]
    return True


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed currencies
    if not store[_CURRENCIES]:
        currencies = [
            {"code": "USD", "name": "United States Dollar", "symbol": "$", "flag_emoji": "🇺🇸"},
            {"code": "EUR", "name": "Euro", "symbol": "€", "flag_emoji": "🇪🇺"},
            {"code": "GBP", "name": "British Pound Sterling", "symbol": "£", "flag_emoji": "🇬🇧"},
            {"code": "JPY", "name": "Japanese Yen", "symbol": "¥", "flag_emoji": "🇯🇵"},
            {"code": "CAD", "name": "Canadian Dollar", "symbol": "C$", "flag_emoji": "🇨🇦"},
            {"code": "AUD", "name": "Australian Dollar", "symbol": "A$", "flag_emoji": "🇦🇺"},
            {"code": "CHF", "name": "Swiss Franc", "symbol": "Fr", "flag_emoji": "🇨🇭"},
            {"code": "CNY", "name": "Chinese Yuan", "symbol": "¥", "flag_emoji": "🇨🇳"},
            {"code": "INR", "name": "Indian Rupee", "symbol": "₹", "flag_emoji": "🇮🇳"},
            {"code": "MXN", "name": "Mexican Peso", "symbol": "$", "flag_emoji": "🇲🇽"},
            {"code": "BRL", "name": "Brazilian Real", "symbol": "R$", "flag_emoji": "🇧🇷"},
            {"code": "KRW", "name": "South Korean Won", "symbol": "₩", "flag_emoji": "🇰🇷"},
            {"code": "SGD", "name": "Singapore Dollar", "symbol": "S$", "flag_emoji": "🇸🇬"},
            {"code": "HKD", "name": "Hong Kong Dollar", "symbol": "HK$", "flag_emoji": "🇭🇰"},
            {"code": "NZD", "name": "New Zealand Dollar", "symbol": "NZ$", "flag_emoji": "🇳🇿"},
        ]
        for currency in currencies:
            store[_CURRENCIES][currency["code"]] = currency
    
    # Seed sample conversion history
    if not store[_CONVERSION_HISTORY]:
        now = datetime.utcnow()
        sample_conversions = [
            {
                "id": str(uuid.uuid4()),
                "source_currency": "USD",
                "target_currency": "EUR",
                "source_amount": 1000.00,
                "target_amount": 854.20,
                "exchange_rate": 0.8542,
                "inverse_rate": 1.1707,
                "rate_source": "api",
                "created_at": now - timedelta(days=5),
            },
            {
                "id": str(uuid.uuid4()),
                "source_currency": "GBP",
                "target_currency": "USD",
                "source_amount": 500.00,
                "target_amount": 682.59,
                "exchange_rate": 1.3652,
                "inverse_rate": 0.7325,
                "rate_source": "api",
                "created_at": now - timedelta(days=3),
            },
            {
                "id": str(uuid.uuid4()),
                "source_currency": "EUR",
                "target_currency": "JPY",
                "source_amount": 250.00,
                "target_amount": 43842.50,
                "exchange_rate": 175.37,
                "inverse_rate": 0.0057,
                "rate_source": "cache",
                "created_at": now - timedelta(days=1),
            },
            {
                "id": str(uuid.uuid4()),
                "source_currency": "USD",
                "target_currency": "CAD",
                "source_amount": 750.00,
                "target_amount": 1024.05,
                "exchange_rate": 1.3654,
                "inverse_rate": 0.7324,
                "rate_source": "api",
                "created_at": now - timedelta(hours=12),
            },
        ]
        for conversion in sample_conversions:
            store[_CONVERSION_HISTORY][conversion["id"]] = conversion
    
    # Seed sample favorite pairs
    if not store[_FAVORITE_PAIRS]:
        now = datetime.utcnow()
        sample_favorites = [
            {
                "id": str(uuid.uuid4()),
                "source_currency": "USD",
                "target_currency": "EUR",
                "label": "US to Europe",
                "display_order": 1,
                "created_at": now - timedelta(days=30),
                "updated_at": now - timedelta(days=30),
            },
            {
                "id": str(uuid.uuid4()),
                "source_currency": "GBP",
                "target_currency": "USD",
                "label": "UK to US",
                "display_order": 2,
                "created_at": now - timedelta(days=25),
                "updated_at": now - timedelta(days=25),
            },
            {
                "id": str(uuid.uuid4()),
                "source_currency": "USD",
                "target_currency": "JPY",
                "label": "US to Japan",
                "display_order": 3,
                "created_at": now - timedelta(days=20),
                "updated_at": now - timedelta(days=20),
            },
        ]
        for favorite in sample_favorites:
            store[_FAVORITE_PAIRS][favorite["id"]] = favorite