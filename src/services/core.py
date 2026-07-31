import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    ConversionCreateRequest,
    RefreshRatesRequest,
    SettingsUpdateRequest,
    FavoritePairCreateRequest,
)

# Collection keys
CURRENCIES = "currencies"
EXCHANGE_RATES = "exchange_rates"
CONVERSIONS = "conversions"
SETTINGS = "settings"
FAVORITE_PAIRS = "favorite_pairs"

# Rate limiting state
_last_refresh_time: Optional[datetime] = None
_refresh_attempt_count: int = 0

# Sample exchange rates (simulated external provider data)
SAMPLE_RATES = {
    "USD": {
        "EUR": 0.92,
        "GBP": 0.79,
        "JPY": 149.50,
        "CAD": 1.36,
        "AUD": 1.53,
        "CHF": 0.88,
        "CNY": 7.24,
        "INR": 83.12,
        "MXN": 17.15,
        "BRL": 4.97,
    },
    "EUR": {
        "USD": 1.09,
        "GBP": 0.86,
        "JPY": 162.50,
        "CAD": 1.48,
        "AUD": 1.66,
        "CHF": 0.96,
        "CNY": 7.87,
        "INR": 90.35,
        "MXN": 18.65,
        "BRL": 5.40,
    },
}


def _calculate_freshness(fetched_at: datetime) -> tuple[str, float]:
    """Calculate freshness status and age in hours."""
    now = datetime.utcnow()
    age = now - fetched_at
    age_hours = age.total_seconds() / 3600

    if age_hours < 4:
        status = "fresh"
    elif age_hours < 24:
        status = "stale"
    else:
        status = "critically_stale"

    return status, round(age_hours, 2)


def _get_currency_by_code(store: dict[str, Any], code: str) -> Optional[dict]:
    """Find currency by code."""
    code_upper = code.upper()
    for currency in store[CURRENCIES].values():
        if currency["code"] == code_upper:
            return currency
    return None


# Currency functions
def get_currencies(
    store: dict[str, Any],
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
) -> dict:
    items = list(store[CURRENCIES].values())

    if is_active is not None:
        items = [c for c in items if c["is_active"] == is_active]

    if search:
        search_lower = search.lower()
        items = [
            c
            for c in items
            if search_lower in c["code"].lower() or search_lower in c["name"].lower()
        ]

    return {"items": items, "total": len(items)}


def get_currency(store: dict[str, Any], currency_id: str) -> Optional[dict]:
    return store[CURRENCIES].get(currency_id)


def create_currency(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "code": data["code"].upper(),
        "created_at": now,
        "updated_at": now,
    }
    store[CURRENCIES][record_id] = record
    return record


# Exchange Rate functions
def get_exchange_rates(
    store: dict[str, Any],
    base_currency: Optional[str] = None,
    target_currencies: Optional[list[str]] = None,
) -> dict:
    base = (base_currency or "USD").upper()

    # Get the most recent rates for the base currency
    rates_for_base = [
        r
        for r in store[EXCHANGE_RATES].values()
        if r["base_currency"] == base
    ]

    if not rates_for_base:
        # Create default rates if none exist
        _create_initial_rates(store, base)
        rates_for_base = [
            r
            for r in store[EXCHANGE_RATES].values()
            if r["base_currency"] == base
        ]

    # Get the latest fetched_at time
    latest_fetched = max(r["fetched_at"] for r in rates_for_base)
    latest_rates = [r for r in rates_for_base if r["fetched_at"] == latest_fetched]

    # Build rates dictionary
    rates_dict = {}
    for rate in latest_rates:
        if target_currencies is None or rate["target_currency"] in target_currencies:
            rates_dict[rate["target_currency"]] = rate["rate"]

    freshness_status, age_hours = _calculate_freshness(latest_fetched)

    # Calculate next refresh time from settings
    settings = get_settings(store)
    next_refresh = latest_fetched + timedelta(hours=settings["cache_expiry_hours"])

    return {
        "base_currency": base,
        "rates": rates_dict,
        "fetched_at": latest_fetched,
        "freshness_status": freshness_status,
        "age_hours": age_hours,
        "next_refresh_at": next_refresh,
    }


def _create_initial_rates(store: dict[str, Any], base_currency: str) -> None:
    """Create initial exchange rates for a base currency."""
    now = datetime.utcnow()
    rates = SAMPLE_RATES.get(base_currency, SAMPLE_RATES["USD"])

    for target, rate in rates.items():
        record_id = str(uuid.uuid4())
        store[EXCHANGE_RATES][record_id] = {
            "id": record_id,
            "base_currency": base_currency,
            "target_currency": target,
            "rate": rate,
            "fetched_at": now,
            "source": "financial_provider",
            "created_at": now,
        }


def refresh_exchange_rates(store: dict[str, Any], data: RefreshRatesRequest) -> dict:
    global _last_refresh_time, _refresh_attempt_count

    now = datetime.utcnow()
    base = data.base_currency.upper()

    # Rate limiting with exponential backoff
    if _last_refresh_time and not data.force:
        time_since_last = (now - _last_refresh_time).total_seconds()
        backoff_seconds = min(2**_refresh_attempt_count, 8)

        if time_since_last < backoff_seconds:
            return {
                "error": f"Rate limited. Please wait {backoff_seconds - int(time_since_last)} seconds.",
                "status_code": 429,
            }

    _last_refresh_time = now
    _refresh_attempt_count += 1

    # Simulate fetching new rates (with slight variations)
    rates = SAMPLE_RATES.get(base, SAMPLE_RATES["USD"])

    for target, rate in rates.items():
        record_id = str(uuid.uuid4())
        # Add slight variation to simulate real rate changes
        variation = 1 + (hash(f"{base}{target}{now.timestamp()}") % 100 - 50) / 10000
        store[EXCHANGE_RATES][record_id] = {
            "id": record_id,
            "base_currency": base,
            "target_currency": target,
            "rate": round(rate * variation, 8),
            "fetched_at": now,
            "source": "financial_provider",
            "created_at": now,
        }

    # Reset attempt count on success
    _refresh_attempt_count = 0

    return get_exchange_rates(store, base_currency=base)


def get_exchange_rate_history(
    store: dict[str, Any],
    base_currency: str,
    target_currency: str,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = [
        {
            "id": r["id"],
            "base_currency": r["base_currency"],
            "target_currency": r["target_currency"],
            "rate": r["rate"],
            "recorded_at": r["fetched_at"],
        }
        for r in store[EXCHANGE_RATES].values()
        if r["base_currency"] == base_currency and r["target_currency"] == target_currency
    ]

    # Filter by date range
    if from_date:
        try:
            from_dt = datetime.fromisoformat(from_date)
            items = [i for i in items if i["recorded_at"] >= from_dt]
        except ValueError:
            pass

    if to_date:
        try:
            to_dt = datetime.fromisoformat(to_date)
            # Include the entire day
            to_dt = to_dt.replace(hour=23, minute=59, second=59)
            items = [i for i in items if i["recorded_at"] <= to_dt]
        except ValueError:
            pass

    # Sort by recorded_at descending
    items.sort(key=lambda x: x["recorded_at"], reverse=True)

    # Limit to 1000 records
    items = items[:1000]

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# Conversion functions
def create_conversion(store: dict[str, Any], data: ConversionCreateRequest) -> dict:
    from_code = data.from_currency.upper()
    to_code = data.to_currency.upper()

    # Validate currencies exist and are active
    from_currency = _get_currency_by_code(store, from_code)
    to_currency = _get_currency_by_code(store, to_code)

    if not from_currency:
        return {"error": f"Currency {from_code} not found", "status_code": 404}
    if not to_currency:
        return {"error": f"Currency {to_code} not found", "status_code": 404}
    if not from_currency["is_active"]:
        return {"error": f"Currency {from_code} is not active", "status_code": 400}
    if not to_currency["is_active"]:
        return {"error": f"Currency {to_code} is not active", "status_code": 400}

    # Get exchange rate
    rates_response = get_exchange_rates(store, base_currency=from_code, target_currencies=[to_code])
    if to_code not in rates_response["rates"]:
        return {"error": f"Exchange rate not found for {from_code} to {to_code}", "status_code": 400}

    exchange_rate = rates_response["rates"][to_code]
    converted_amount = round(data.amount * exchange_rate, to_currency["decimal_places"])

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "from_currency": from_code,
        "to_currency": to_code,
        "amount": data.amount,
        "converted_amount": converted_amount,
        "exchange_rate": exchange_rate,
        "rate_freshness_status": rates_response["freshness_status"],
        "was_offline": False,
        "created_at": now,
    }

    store[CONVERSIONS][record_id] = record
    return record


def get_conversions(
    store: dict[str, Any],
    from_currency: Optional[str] = None,
    to_currency: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[CONVERSIONS].values())

    # Filter by currencies
    if from_currency:
        items = [c for c in items if c["from_currency"] == from_currency]
    if to_currency:
        items = [c for c in items if c["to_currency"] == to_currency]

    # Filter by date range
    if from_date:
        try:
            from_dt = datetime.fromisoformat(from_date)
            items = [c for c in items if c["created_at"] >= from_dt]
        except ValueError:
            pass

    if to_date:
        try:
            to_dt = datetime.fromisoformat(to_date)
            to_dt = to_dt.replace(hour=23, minute=59, second=59)
            items = [c for c in items if c["created_at"] <= to_dt]
        except ValueError:
            pass

    # Sort
    valid_sort_fields = ["created_at", "amount", "converted_amount"]
    if sort_by not in valid_sort_fields:
        sort_by = "created_at"

    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by, 0), reverse=reverse)

    # Limit to 50 for mobile sync
    items = items[:50]

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_conversion(store: dict[str, Any], conversion_id: str) -> Optional[dict]:
    return store[CONVERSIONS].get(conversion_id)


def delete_conversion(store: dict[str, Any], conversion_id: str) -> bool:
    if conversion_id not in store[CONVERSIONS]:
        return False
    del store[CONVERSIONS][conversion_id]
    return True


# Settings functions
def get_settings(store: dict[str, Any]) -> dict:
    settings_list = list(store[SETTINGS].values())
    if settings_list:
        return settings_list[0]

    # Create default settings
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    settings = {
        "id": record_id,
        "default_from_currency": "USD",
        "default_to_currency": "EUR",
        "cache_expiry_hours": 4,
        "auto_refresh_enabled": True,
        "decimal_display_places": 2,
        "updated_at": now,
    }
    store[SETTINGS][record_id] = settings
    return settings


def update_settings(store: dict[str, Any], data: SettingsUpdateRequest) -> dict:
    settings = get_settings(store)

    # Validate currency codes if provided
    if data.default_from_currency:
        currency = _get_currency_by_code(store, data.default_from_currency)
        if not currency:
            return {"error": f"Currency {data.default_from_currency} not found"}

    if data.default_to_currency:
        currency = _get_currency_by_code(store, data.default_to_currency)
        if not currency:
            return {"error": f"Currency {data.default_to_currency} not found"}

    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            settings[field] = value.upper() if field.endswith("_currency") and isinstance(value, str) else value

    settings["updated_at"] = datetime.utcnow()
    return settings


# Favorite Pair functions
def get_favorite_pairs(store: dict[str, Any]) -> dict:
    items = list(store[FAVORITE_PAIRS].values())
    items.sort(key=lambda x: x.get("display_order", 0))
    return {"items": items, "total": len(items)}


def create_favorite_pair(store: dict[str, Any], data: FavoritePairCreateRequest) -> dict:
    from_code = data.from_currency.upper()
    to_code = data.to_currency.upper()

    # Validate currencies exist and are active
    from_currency = _get_currency_by_code(store, from_code)
    to_currency = _get_currency_by_code(store, to_code)

    if not from_currency:
        return {"error": f"Currency {from_code} not found", "status_code": 404}
    if not to_currency:
        return {"error": f"Currency {to_code} not found", "status_code": 404}
    if not from_currency["is_active"]:
        return {"error": f"Currency {from_code} is not active", "status_code": 400}
    if not to_currency["is_active"]:
        return {"error": f"Currency {to_code} is not active", "status_code": 400}

    # Check for duplicate (bidirectional check)
    for pair in store[FAVORITE_PAIRS].values():
        if (
            (pair["from_currency"] == from_code and pair["to_currency"] == to_code)
            or (pair["from_currency"] == to_code and pair["to_currency"] == from_code)
        ):
            return {"error": "This currency pair already exists in favorites", "status_code": 400}

    # Auto-assign display_order if not provided
    display_order = data.display_order
    if display_order == 0 and store[FAVORITE_PAIRS]:
        max_order = max(p.get("display_order", 0) for p in store[FAVORITE_PAIRS].values())
        display_order = max_order + 1

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "from_currency": from_code,
        "to_currency": to_code,
        "display_order": display_order,
        "created_at": now,
    }

    store[FAVORITE_PAIRS][record_id] = record
    return record


def delete_favorite_pair(store: dict[str, Any], pair_id: str) -> bool:
    if pair_id not in store[FAVORITE_PAIRS]:
        return False
    del store[FAVORITE_PAIRS][pair_id]
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    # Seed currencies
    if not store[CURRENCIES]:
        currencies = [
            {"code": "USD", "name": "US Dollar", "symbol": "$", "flag_emoji": "🇺🇸", "decimal_places": 2, "is_active": True},
            {"code": "EUR", "name": "Euro", "symbol": "€", "flag_emoji": "🇪🇺", "decimal_places": 2, "is_active": True},
            {"code": "GBP", "name": "British Pound", "symbol": "£", "flag_emoji": "🇬🇧", "decimal_places": 2, "is_active": True},
            {"code": "JPY", "name": "Japanese Yen", "symbol": "¥", "flag_emoji": "🇯🇵", "decimal_places": 0, "is_active": True},
            {"code": "CAD", "name": "Canadian Dollar", "symbol": "C$", "flag_emoji": "🇨🇦", "decimal_places": 2, "is_active": True},
            {"code": "AUD", "name": "Australian Dollar", "symbol": "A$", "flag_emoji": "🇦🇺", "decimal_places": 2, "is_active": True},
            {"code": "CHF", "name": "Swiss Franc", "symbol": "Fr", "flag_emoji": "🇨🇭", "decimal_places": 2, "is_active": True},
            {"code": "CNY", "name": "Chinese Yuan", "symbol": "¥", "flag_emoji": "🇨🇳", "decimal_places": 2, "is_active": True},
            {"code": "INR", "name": "Indian Rupee", "symbol": "₹", "flag_emoji": "🇮🇳", "decimal_places": 2, "is_active": True},
            {"code": "MXN", "name": "Mexican Peso", "symbol": "$", "flag_emoji": "🇲🇽", "decimal_places": 2, "is_active": True},
            {"code": "BRL", "name": "Brazilian Real", "symbol": "R$", "flag_emoji": "🇧🇷", "decimal_places": 2, "is_active": True},
        ]
        for currency_data in currencies:
            create_currency(store, currency_data)

    # Seed initial exchange rates
    if not store[EXCHANGE_RATES]:
        _create_initial_rates(store, "USD")
        _create_initial_rates(store, "EUR")

    # Seed some historical rate data
    now = datetime.utcnow()
    for days_ago in range(1, 8):
        past_time = now - timedelta(days=days_ago)
        for base in ["USD", "EUR"]:
            rates = SAMPLE_RATES.get(base, {})
            for target, rate in rates.items():
                # Add slight historical variation
                variation = 1 + (days_ago * 0.001)
                record_id = str(uuid.uuid4())
                store[EXCHANGE_RATES][record_id] = {
                    "id": record_id,
                    "base_currency": base,
                    "target_currency": target,
                    "rate": round(rate * variation, 8),
                    "fetched_at": past_time,
                    "source": "financial_provider",
                    "created_at": past_time,
                }

    # Seed default settings
    get_settings(store)

    # Seed favorite pairs
    if not store[FAVORITE_PAIRS]:
        favorite_pairs = [
            {"from_currency": "USD", "to_currency": "EUR", "display_order": 1},
            {"from_currency": "USD", "to_currency": "GBP", "display_order": 2},
            {"from_currency": "EUR", "to_currency": "JPY", "display_order": 3},
        ]
        for pair_data in favorite_pairs:
            record_id = str(uuid.uuid4())
            store[FAVORITE_PAIRS][record_id] = {
                "id": record_id,
                **pair_data,
                "created_at": now,
            }

    # Seed sample conversions
    if not store[CONVERSIONS]:
        sample_conversions = [
            {"from_currency": "USD", "to_currency": "EUR", "amount": 100.0},
            {"from_currency": "EUR", "to_currency": "GBP", "amount": 250.0},
            {"from_currency": "USD", "to_currency": "JPY", "amount": 500.0},
        ]
        for conv_data in sample_conversions:
            from_code = conv_data["from_currency"]
            to_code = conv_data["to_currency"]
            amount = conv_data["amount"]

            rates = SAMPLE_RATES.get(from_code, {})
            exchange_rate = rates.get(to_code, 1.0)

            to_currency = _get_currency_by_code(store, to_code)
            decimal_places = to_currency["decimal_places"] if to_currency else 2
            converted_amount = round(amount * exchange_rate, decimal_places)

            record_id = str(uuid.uuid4())
            store[CONVERSIONS][record_id] = {
                "id": record_id,
                "from_currency": from_code,
                "to_currency": to_code,
                "amount": amount,
                "converted_amount": converted_amount,
                "exchange_rate": exchange_rate,
                "rate_freshness_status": "fresh",
                "was_offline": False,
                "created_at": now - timedelta(hours=2),
            }