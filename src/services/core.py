import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import ConversionRequest, FavoriteRequest
from src.database import get_store

_CURRENCIES_COLLECTION = "currencies"
_CONVERSIONS_COLLECTION = "conversions"
_FAVORITES_COLLECTION = "favorites"
_EXCHANGE_RATES_COLLECTION = "exchange_rates"

# Mock exchange rates - in a real app, this would come from an external API
MOCK_EXCHANGE_RATES = {
    "USD": {"EUR": 0.85, "GBP": 0.75, "JPY": 110.0, "CAD": 1.25, "AUD": 1.35},
    "EUR": {"USD": 1.18, "GBP": 0.88, "JPY": 129.0, "CAD": 1.47, "AUD": 1.59},
    "GBP": {"USD": 1.33, "EUR": 1.14, "JPY": 147.0, "CAD": 1.67, "AUD": 1.80},
    "JPY": {"USD": 0.0091, "EUR": 0.0078, "GBP": 0.0068, "CAD": 0.0114, "AUD": 0.0123},
    "CAD": {"USD": 0.80, "EUR": 0.68, "GBP": 0.60, "JPY": 88.0, "AUD": 1.08},
    "AUD": {"USD": 0.74, "EUR": 0.63, "GBP": 0.56, "JPY": 81.0, "CAD": 0.93}
}

def get_currencies(store: dict[str, Any], search: Optional[str] = None) -> list[dict]:
    """Get all currencies, optionally filtered by search term."""
    currencies = list(store[_CURRENCIES_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        currencies = [
            c for c in currencies 
            if search_lower in c.get("code", "").lower() or 
               search_lower in c.get("name", "").lower()
        ]
    
    currencies.sort(key=lambda c: c.get("code", ""))
    return currencies

def get_currency_by_code(store: dict[str, Any], code: str) -> Optional[dict]:
    """Get a single currency by code."""
    currencies = store[_CURRENCIES_COLLECTION].values()
    for currency in currencies:
        if currency.get("code") == code.upper():
            return currency
    return None

def get_latest_rates(store: dict[str, Any], base: str, symbols: Optional[str] = None) -> dict:
    """Get latest exchange rates for a base currency."""
    base = base.upper()
    
    # Validate base currency exists
    if not get_currency_by_code(store, base):
        raise HTTPException(status_code=404, detail=f"Base currency {base} not found")
    
    rates = {}
    if base in MOCK_EXCHANGE_RATES:
        rates = MOCK_EXCHANGE_RATES[base].copy()
    
    # Filter by symbols if provided
    if symbols:
        symbol_list = [s.strip().upper() for s in symbols.split(",")]
        rates = {k: v for k, v in rates.items() if k in symbol_list}
        
        # Validate all requested symbols exist
        for symbol in symbol_list:
            if not get_currency_by_code(store, symbol):
                raise HTTPException(status_code=404, detail=f"Currency {symbol} not found")
    
    return {
        "base": base,
        "date": date.today(),
        "rates": rates
    }

def get_historical_rates(store: dict[str, Any], date_param: date, base: str, symbols: Optional[str] = None) -> dict:
    """Get historical exchange rates for a specific date."""
    base = base.upper()
    
    # Validate base currency exists
    if not get_currency_by_code(store, base):
        raise HTTPException(status_code=404, detail=f"Base currency {base} not found")
    
    # For mock data, use slightly different rates for historical dates
    rates = {}
    if base in MOCK_EXCHANGE_RATES:
        # Add some variance to simulate historical rates
        variance_factor = 0.95 if date_param < date.today() else 1.0
        rates = {k: round(v * variance_factor, 4) for k, v in MOCK_EXCHANGE_RATES[base].items()}
    
    # Filter by symbols if provided
    if symbols:
        symbol_list = [s.strip().upper() for s in symbols.split(",")]
        rates = {k: v for k, v in rates.items() if k in symbol_list}
        
        # Validate all requested symbols exist
        for symbol in symbol_list:
            if not get_currency_by_code(store, symbol):
                raise HTTPException(status_code=404, detail=f"Currency {symbol} not found")
    
    return {
        "base": base,
        "date": date_param,
        "rates": rates
    }

def create_conversion(store: dict[str, Any], data: ConversionRequest) -> dict:
    """Create a new currency conversion."""
    # Validate currencies exist
    from_currency = get_currency_by_code(store, data.from_currency)
    to_currency = get_currency_by_code(store, data.to_currency)
    
    if not from_currency:
        raise HTTPException(status_code=404, detail=f"Currency {data.from_currency} not found")
    if not to_currency:
        raise HTTPException(status_code=404, detail=f"Currency {data.to_currency} not found")
    
    # Validate same currency conversion
    if data.from_currency.upper() == data.to_currency.upper():
        raise HTTPException(status_code=422, detail="From and to currencies must be different")
    
    # Get exchange rate
    base = data.from_currency.upper()
    target = data.to_currency.upper()
    
    exchange_rate = 1.0
    if base in MOCK_EXCHANGE_RATES and target in MOCK_EXCHANGE_RATES[base]:
        exchange_rate = MOCK_EXCHANGE_RATES[base][target]
    elif target in MOCK_EXCHANGE_RATES and base in MOCK_EXCHANGE_RATES[target]:
        # Reverse rate
        exchange_rate = 1.0 / MOCK_EXCHANGE_RATES[target][base]
    
    converted_amount = data.amount * exchange_rate
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "from_currency": data.from_currency.upper(),
        "to_currency": data.to_currency.upper(),
        "amount": data.amount,
        "converted_amount": round(converted_amount, 2),
        "exchange_rate": exchange_rate,
        "created_at": now,
        "updated_at": now,
    }
    store[_CONVERSIONS_COLLECTION][record_id] = record
    return record

def get_conversions(store: dict[str, Any], page: int = 1, page_size: int = 20, 
                   from_currency: Optional[str] = None, to_currency: Optional[str] = None) -> dict:
    """Get conversion history with pagination and filtering."""
    items = list(store[_CONVERSIONS_COLLECTION].values())
    
    # Filter by currencies
    if from_currency:
        items = [i for i in items if i.get("from_currency") == from_currency.upper()]
    if to_currency:
        items = [i for i in items if i.get("to_currency") == to_currency.upper()]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "conversions": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_conversion(store: dict[str, Any], conversion_id: str) -> Optional[dict]:
    """Get a single conversion by ID."""
    return store[_CONVERSIONS_COLLECTION].get(conversion_id)

def delete_conversion(store: dict[str, Any], conversion_id: str) -> bool:
    """Delete a conversion from history."""
    if conversion_id not in store[_CONVERSIONS_COLLECTION]:
        return False
    del store[_CONVERSIONS_COLLECTION][conversion_id]
    return True

def create_favorite(store: dict[str, Any], data: FavoriteRequest) -> dict:
    """Create a new favorite currency pair."""
    # Validate currencies exist
    from_currency = get_currency_by_code(store, data.from_currency)
    to_currency = get_currency_by_code(store, data.to_currency)
    
    if not from_currency:
        raise HTTPException(status_code=404, detail=f"Currency {data.from_currency} not found")
    if not to_currency:
        raise HTTPException(status_code=404, detail=f"Currency {data.to_currency} not found")
    
    # Validate same currency
    if data.from_currency.upper() == data.to_currency.upper():
        raise HTTPException(status_code=422, detail="From and to currencies must be different")
    
    # Check for duplicate favorite
    existing_favorites = store[_FAVORITES_COLLECTION].values()
    for fav in existing_favorites:
        if (fav.get("from_currency") == data.from_currency.upper() and 
            fav.get("to_currency") == data.to_currency.upper()):
            raise HTTPException(status_code=422, detail="This currency pair is already in favorites")
    
    # Check maximum favorites limit (20)
    if len(store[_FAVORITES_COLLECTION]) >= 20:
        raise HTTPException(status_code=422, detail="Maximum number of favorites (20) reached")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "from_currency": data.from_currency.upper(),
        "to_currency": data.to_currency.upper(),
        "nickname": data.nickname,
        "created_at": now,
        "updated_at": now,
    }
    store[_FAVORITES_COLLECTION][record_id] = record
    return record

def get_favorites(store: dict[str, Any]) -> list[dict]:
    """Get all favorite currency pairs."""
    favorites = list(store[_FAVORITES_COLLECTION].values())
    favorites.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    return favorites

def get_favorite(store: dict[str, Any], favorite_id: str) -> Optional[dict]:
    """Get a single favorite by ID."""
    return store[_FAVORITES_COLLECTION].get(favorite_id)

def update_favorite(store: dict[str, Any], favorite_id: str, data: FavoriteRequest) -> Optional[dict]:
    """Update a favorite currency pair (nickname only)."""
    record = store[_FAVORITES_COLLECTION].get(favorite_id)
    if not record:
        return None
    
    # Only allow updating nickname - currencies are immutable
    record["nickname"] = data.nickname
    record["updated_at"] = datetime.utcnow()
    return record

def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Delete a favorite currency pair."""
    if favorite_id not in store[_FAVORITES_COLLECTION]:
        return False
    del store[_FAVORITES_COLLECTION][favorite_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed currencies
    if not store[_CURRENCIES_COLLECTION]:
        currencies = [
            {"code": "USD", "name": "US Dollar", "symbol": "$"},
            {"code": "EUR", "name": "Euro", "symbol": "€"},
            {"code": "GBP", "name": "British Pound", "symbol": "£"},
            {"code": "JPY", "name": "Japanese Yen", "symbol": "¥"},
            {"code": "CAD", "name": "Canadian Dollar", "symbol": "C$"},
            {"code": "AUD", "name": "Australian Dollar", "symbol": "A$"},
            {"code": "CHF", "name": "Swiss Franc", "symbol": "Fr"},
            {"code": "CNY", "name": "Chinese Yuan", "symbol": "¥"},
            {"code": "SEK", "name": "Swedish Krona", "symbol": "kr"},
            {"code": "NZD", "name": "New Zealand Dollar", "symbol": "NZ$"}
        ]
        
        for currency in currencies:
            currency_id = str(uuid.uuid4())
            store[_CURRENCIES_COLLECTION][currency_id] = currency
    
    # Seed some sample conversions
    if not store[_CONVERSIONS_COLLECTION]:
        now = datetime.utcnow()
        conversions = [
            {
                "id": str(uuid.uuid4()),
                "from_currency": "USD",
                "to_currency": "EUR",
                "amount": 100.0,
                "converted_amount": 85.0,
                "exchange_rate": 0.85,
                "created_at": now - timedelta(days=2),
                "updated_at": now - timedelta(days=2),
            },
            {
                "id": str(uuid.uuid4()),
                "from_currency": "EUR",
                "to_currency": "GBP",
                "amount": 50.0,
                "converted_amount": 44.0,
                "exchange_rate": 0.88,
                "created_at": now - timedelta(days=1),
                "updated_at": now - timedelta(days=1),
            },
            {
                "id": str(uuid.uuid4()),
                "from_currency": "GBP",
                "to_currency": "JPY",
                "amount": 25.0,
                "converted_amount": 3675.0,
                "exchange_rate": 147.0,
                "created_at": now - timedelta(hours=6),
                "updated_at": now - timedelta(hours=6),
            }
        ]
        
        for conversion in conversions:
            store[_CONVERSIONS_COLLECTION][conversion["id"]] = conversion
    
    # Seed some sample favorites
    if not store[_FAVORITES_COLLECTION]:
        now = datetime.utcnow()
        favorites = [
            {
                "id": str(uuid.uuid4()),
                "from_currency": "USD",
                "to_currency": "EUR",
                "nickname": "Dollar to Euro",
                "created_at": now - timedelta(days=7),
                "updated_at": now - timedelta(days=7),
            },
            {
                "id": str(uuid.uuid4()),
                "from_currency": "GBP",
                "to_currency": "USD",
                "nickname": "Pound to Dollar",
                "created_at": now - timedelta(days=5),
                "updated_at": now - timedelta(days=5),
            }
        ]
        
        for favorite in favorites:
            store[_FAVORITES_COLLECTION][favorite["id"]] = favorite