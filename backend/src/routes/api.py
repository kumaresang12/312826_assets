"""API routes for the AUD-INR currency converter."""

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from src.schemas import (
    ConvertData,
    ConvertRequest,
    ConvertResponse,
    Currency,
    HealthResponse,
    RateData,
    RateErrorDetail,
    RateErrorResponse,
    RateResponse,
    RateSource,
)
from src.services.core import convert_currency, get_exchange_rate

router = APIRouter()


@router.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(status="healthy", service="aud-inr-converter")


@router.get(
    "/api/rate",
    response_model=RateResponse,
    responses={500: {"model": RateErrorResponse}}
)
async def get_rate() -> RateResponse:
    """Get the current AUD to INR exchange rate.
    
    Returns the live rate if cache is stale, otherwise returns cached rate.
    The rate is cached for 30 minutes to reduce external API calls.
    """
    try:
        rate, last_updated, source = get_exchange_rate()
        
        return RateResponse(
            success=True,
            data=RateData(
                rate=rate,
                baseCurrency="AUD",
                targetCurrency="INR",
                lastUpdated=last_updated,
                source=source
            )
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={
                "code": "RATE_FETCH_FAILED",
                "message": "Unable to fetch exchange rate"
            }
        )


@router.post(
    "/api/convert",
    response_model=ConvertResponse,
    responses={400: {"description": "Invalid request"}}
)
async def convert(request: ConvertRequest) -> ConvertResponse:
    """Convert an amount between AUD and INR.
    
    Supports bi-directional conversion:
    - AUD to INR: Uses the current exchange rate
    - INR to AUD: Uses the inverse of the exchange rate
    """
    # Validate that currencies are different or same (both valid)
    if request.from_currency == request.to_currency:
        # Same currency, just return the amount
        rate, last_updated, _ = get_exchange_rate()
        return ConvertResponse(
            success=True,
            data=ConvertData(
                originalAmount=request.amount,
                convertedAmount=round(request.amount, 2),
                rate=rate,
                from_currency=request.from_currency,
                to_currency=request.to_currency,
                timestamp=datetime.now(timezone.utc)
            )
        )
    
    # Get the current rate
    rate, last_updated, _ = get_exchange_rate()
    
    # Perform conversion
    converted_amount = convert_currency(
        amount=request.amount,
        from_currency=request.from_currency,
        to_currency=request.to_currency,
        rate=rate
    )
    
    return ConvertResponse(
        success=True,
        data=ConvertData(
            originalAmount=request.amount,
            convertedAmount=converted_amount,
            rate=rate,
            from_currency=request.from_currency,
            to_currency=request.to_currency,
            timestamp=datetime.now(timezone.utc)
        )
    )
