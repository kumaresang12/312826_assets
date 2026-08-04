"""In-memory exchange rate service with caching."""

import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from src.schemas import Currency, RateSource


# In-memory store for rate caching
_store: dict = {
    "cached_rate": None,
    "last_fetched": None,
    "rate_fetch_count": 0,
}

# Cache TTL in seconds (30 minutes)
CACHE_TTL_SECONDS = 1800

# Simulated exchange rate (AUD to INR) - in production this would come from an external API
BASE_RATE = 54.52


def _get_simulated_rate() -> float:
    """Get a simulated exchange rate.
    
    In production, this would call the ExchangeRate-API or similar service.
    For the MVP, we use a base rate with slight variation to simulate real data.
    """
    import random
    # Add small random variation to simulate market fluctuation (-0.5% to +0.5%)
    variation = BASE_RATE * random.uniform(-0.005, 0.005)
    return round(BASE_RATE + variation, 4)


def get_exchange_rate() -> tuple[float, datetime, RateSource]:
    """Get the current AUD to INR exchange rate.
    
    Returns cached rate if still valid, otherwise fetches a new rate.
    
    Returns:
        Tuple of (rate, last_updated, source)
    """
    now = datetime.now(timezone.utc)
    
    # Check if we have a valid cached rate
    if _store["cached_rate"] is not None and _store["last_fetched"] is not None:
        cache_age = (now - _store["last_fetched"]).total_seconds()
        if cache_age < CACHE_TTL_SECONDS:
            return (_store["cached_rate"], _store["last_fetched"], RateSource.CACHED)
    
    # Fetch new rate (simulated)
    new_rate = _get_simulated_rate()
    _store["cached_rate"] = new_rate
    _store["last_fetched"] = now
    _store["rate_fetch_count"] += 1
    
    return (new_rate, now, RateSource.LIVE)


def get_cached_rate() -> Optional[tuple[float, datetime]]:
    """Get the cached rate without refreshing.
    
    Returns:
        Tuple of (rate, last_updated) or None if no cache exists.
    """
    if _store["cached_rate"] is not None and _store["last_fetched"] is not None:
        return (_store["cached_rate"], _store["last_fetched"])
    return None


def convert_currency(
    amount: float,
    from_currency: Currency,
    to_currency: Currency,
    rate: float
) -> float:
    """Convert an amount between AUD and INR.
    
    Args:
        amount: The amount to convert
        from_currency: Source currency (AUD or INR)
        to_currency: Target currency (AUD or INR)
        rate: The AUD to INR exchange rate
    
    Returns:
        The converted amount, rounded to 2 decimal places.
    """
    if from_currency == to_currency:
        return round(amount, 2)
    
    if from_currency == Currency.AUD and to_currency == Currency.INR:
        # AUD to INR: multiply by rate
        return round(amount * rate, 2)
    else:
        # INR to AUD: divide by rate
        return round(amount / rate, 2)


def force_refresh_rate() -> tuple[float, datetime]:
    """Force a rate refresh regardless of cache state.
    
    Returns:
        Tuple of (rate, last_updated)
    """
    now = datetime.now(timezone.utc)
    new_rate = _get_simulated_rate()
    _store["cached_rate"] = new_rate
    _store["last_fetched"] = now
    _store["rate_fetch_count"] += 1
    return (new_rate, now)


def _seed() -> None:
    """Initialize the store with a default rate."""
    if _store["cached_rate"] is None:
        _store["cached_rate"] = BASE_RATE
        _store["last_fetched"] = datetime.now(timezone.utc)


# Initialize on module load
_seed()
