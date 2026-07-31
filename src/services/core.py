"""Core business logic for Currency Converter API."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ConversionCreateRequest,
    ConversionCalculateRequest,
    FavoriteCreateRequest,
)
from src.database import get_store

# Collection keys
CURRENCIES = "currencies"
EXCHANGE_RATES = "exchange_rates"
CONVERSIONS = "conversions"
FAVORITES = "favorites"

# Fallback exchange rates (relative to USD)
FALLBACK_RATES = {
    "USD": 1.0,
    "EUR": 0.92,
    "GBP": 0.79,
    "JPY": 149.50,
    "INR": 83.25,
}

# Currency definitions
CURRENCY_DATA = {
    "USD": {"code": "USD", "name": "US Dollar", "symbol": "$", "decimal_places": 2},
    "EUR": {"code": "EUR", "name": "Euro", "symbol": "€", "decimal_places": 2},
    "GBP": {"code": "GBP", "name": "British Pound", "symbol": "£", "decimal_places": 2},
    "JPY": {"code": "JPY", "name": "Japanese Yen", "symbol": "¥", "decimal_places": 0},
    "INR": {"code": "INR", "name": "Indian Rupee", "symbol": "₹", "decimal_places": 2},
}


# Currency Operations
def list_currencies(store: dict[str, Any]) -> list[dict]:
    """Returns all supported currencies."""
    return list(store[CURRENCIES].values())


def get_currency(store: dict[str, Any], code: str) -> Optional[dict]:
    """Returns single currency by code."""
    return store[CURRENCIES].get(code)


# Exchange Rate Operations
def _get_rate_to_usd(currency: str) -> float:
    """Get exchange rate from currency to USD."""
    return FALLBACK_RATES.get(currency, 1.0)


def _calculate_cross_rate(source: str, target: str) -> float:
    """Calculate exchange rate between two currencies via USD."""
    if source == "USD":
        return FALLBACK_RATES.get(target, 1.0)
    if target == "USD":
        return 1.0 / FALLBACK_RATES.get(source, 1.0)
    
    # Cross rate via USD: source -> USD -> target
    source_to_usd = 1.0 / FALLBACK_RATES.get(source, 1.0)
    usd_to_target = FALLBACK_RATES.get(target, 1.0)
    return round(source_to_usd * usd_to_target, 6)


def list_exchange_rates(store: dict[str, Any], base_currency: str = "USD") -> dict:
    """Returns current exchange rates for all currency pairs relative to base."""
    now = datetime.utcnow()
    rates = {}
    
    for currency in FALLBACK_RATES.keys():
        if currency != base_currency:
            rate = _calculate_cross_rate(base_currency, currency)
            rates[currency] = round(rate, 4)
    
    return {
        "base_currency": base_currency,
        "rates": rates,
        "last_updated": now,
    }


def get_exchange_rate(store: dict[str, Any], source_currency: str, target_currency: str) -> Optional[dict]:
    """Returns the exchange rate between two specific currencies."""
    if source_currency not in FALLBACK_RATES or target_currency not in FALLBACK_RATES:
        return None
    
    rate = _calculate_cross_rate(source_currency, target_currency)
    
    return {
        "source_currency": source_currency,
        "target_currency": target_currency,
        "rate": round(rate, 4),
        "last_updated": datetime.utcnow(),
    }


# Conversion Operations
def _round_amount(amount: float, currency: str) -> float:
    """Round amount based on currency decimal places."""
    decimal_places = CURRENCY_DATA.get(currency, {}).get("decimal_places", 2)
    return round(amount, decimal_places)


def create_conversion(store: dict[str, Any], data: ConversionCreateRequest) -> dict:
    """Creates a conversion record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    rate = _calculate_cross_rate(data.source_currency, data.target_currency)
    converted_amount = _round_amount(data.source_amount * rate, data.target_currency)
    
    record = {
        "id": record_id,
        "source_currency": data.source_currency,
        "target_currency": data.target_currency,
        "source_amount": data.source_amount,
        "converted_amount": converted_amount,
        "exchange_rate": round(rate, 6),
        "created_at": now,
    }
    
    store[CONVERSIONS][record_id] = record
    return record


def list_conversions(
    store: dict[str, Any],
    source_currency: Optional[str] = None,
    target_currency: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Returns paginated list of conversions with filtering."""
    items = list(store[CONVERSIONS].values())
    
    # Filter by source currency
    if source_currency:
        items = [i for i in items if i.get("source_currency") == source_currency]
    
    # Filter by target currency
    if target_currency:
        items = [i for i in items if i.get("target_currency") == target_currency]
    
    # Filter by date range
    if date_from:
        date_from_dt = datetime.combine(date_from, datetime.min.time())
        items = [i for i in items if i.get("created_at") >= date_from_dt]
    
    if date_to:
        date_to_dt = datetime.combine(date_to, datetime.max.time())
        items = [i for i in items if i.get("created_at") <= date_to_dt]
    
    # Sort
    reverse = order == "desc"
    if sort_by in ["created_at", "source_amount", "converted_amount"]:
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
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


def get_conversion(store: dict[str, Any], conversion_id: str) -> Optional[dict]:
    """Returns conversion by ID."""
    return store[CONVERSIONS].get(conversion_id)


def delete_conversion(store: dict[str, Any], conversion_id: str) -> bool:
    """Removes conversion from history."""
    if conversion_id not in store[CONVERSIONS]:
        return False
    del store[CONVERSIONS][conversion_id]
    return True


def calculate_conversion(store: dict[str, Any], data: ConversionCalculateRequest) -> dict:
    """Performs conversion calculation without saving."""
    rate = _calculate_cross_rate(data.source_currency, data.target_currency)
    converted_amount = _round_amount(data.source_amount * rate, data.target_currency)
    
    return {
        "source_currency": data.source_currency,
        "target_currency": data.target_currency,
        "source_amount": data.source_amount,
        "converted_amount": converted_amount,
        "exchange_rate": round(rate, 6),
    }


# Favorite Operations
def list_favorites(store: dict[str, Any]) -> list[dict]:
    """Returns all saved favorite currency pairs."""
    return list(store[FAVORITES].values())


def create_favorite(store: dict[str, Any], data: FavoriteCreateRequest) -> dict:
    """Saves a currency pair as favorite."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "source_currency": data.source_currency,
        "target_currency": data.target_currency,
        "label": data.label,
        "created_at": now,
    }
    
    store[FAVORITES][record_id] = record
    return record


def get_favorite(store: dict[str, Any], favorite_id: str) -> Optional[dict]:
    """Returns favorite by ID."""
    return store[FAVORITES].get(favorite_id)


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Removes favorite."""
    if favorite_id not in store[FAVORITES]:
        return False
    del store[FAVORITES][favorite_id]
    return True


def favorite_exists(store: dict[str, Any], source_currency: str, target_currency: str) -> bool:
    """Check if a favorite pair already exists."""
    for favorite in store[FAVORITES].values():
        if (favorite.get("source_currency") == source_currency and
                favorite.get("target_currency") == target_currency):
            return True
    return False


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed currencies
    if not store[CURRENCIES]:
        for code, data in CURRENCY_DATA.items():
            store[CURRENCIES][code] = data
    
    # Seed sample conversions
    if not store[CONVERSIONS]:
        now = datetime.utcnow()
        
        # Sample conversion 1: USD to EUR
        conv1_id = str(uuid.uuid4())
        rate1 = _calculate_cross_rate("USD", "EUR")
        store[CONVERSIONS][conv1_id] = {
            "id": conv1_id,
            "source_currency": "USD",
            "target_currency": "EUR",
            "source_amount": 1000.00,
            "converted_amount": _round_amount(1000.00 * rate1, "EUR"),
            "exchange_rate": round(rate1, 6),
            "created_at": now - timedelta(days=2),
        }
        
        # Sample conversion 2: GBP to JPY
        conv2_id = str(uuid.uuid4())
        rate2 = _calculate_cross_rate("GBP", "JPY")
        store[CONVERSIONS][conv2_id] = {
            "id": conv2_id,
            "source_currency": "GBP",
            "target_currency": "JPY",
            "source_amount": 500.00,
            "converted_amount": _round_amount(500.00 * rate2, "JPY"),
            "exchange_rate": round(rate2, 6),
            "created_at": now - timedelta(days=1),
        }
        
        # Sample conversion 3: EUR to INR
        conv3_id = str(uuid.uuid4())
        rate3 = _calculate_cross_rate("EUR", "INR")
        store[CONVERSIONS][conv3_id] = {
            "id": conv3_id,
            "source_currency": "EUR",
            "target_currency": "INR",
            "source_amount": 250.00,
            "converted_amount": _round_amount(250.00 * rate3, "INR"),
            "exchange_rate": round(rate3, 6),
            "created_at": now,
        }
    
    # Seed sample favorites
    if not store[FAVORITES]:
        now = datetime.utcnow()
        
        # Favorite 1: USD to EUR
        fav1_id = str(uuid.uuid4())
        store[FAVORITES][fav1_id] = {
            "id": fav1_id,
            "source_currency": "USD",
            "target_currency": "EUR",
            "label": "Dollar to Euro",
            "created_at": now - timedelta(days=5),
        }
        
        # Favorite 2: GBP to USD
        fav2_id = str(uuid.uuid4())
        store[FAVORITES][fav2_id] = {
            "id": fav2_id,
            "source_currency": "GBP",
            "target_currency": "USD",
            "label": "Pound to Dollar",
            "created_at": now - timedelta(days=3),
        }
        
        # Favorite 3: USD to JPY
        fav3_id = str(uuid.uuid4())
        store[FAVORITES][fav3_id] = {
            "id": fav3_id,
            "source_currency": "USD",
            "target_currency": "JPY",
            "label": None,
            "created_at": now - timedelta(days=1),
        }