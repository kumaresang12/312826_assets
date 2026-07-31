from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ConversionRequest,
    ConversionResponse,
    ConversionListResponse,
    FavoriteRequest,
    FavoriteUpdateRequest,
    FavoriteResponse,
    FavoriteListResponse,
    TimezoneResponse,
    TimezoneDetailResponse,
    TimezoneListResponse,
    ErrorResponse,
)
from src.services import core

router = APIRouter()


@router.get("/health")
def get_health():
    return {"status": "healthy"}


@router.get("/timezones", response_model=TimezoneListResponse)
def list_timezones(
    search: Optional[str] = Query(default=None, max_length=100),
    region: Optional[str] = Query(
        default=None,
        enum=[
            "Africa",
            "America",
            "Antarctica",
            "Arctic",
            "Asia",
            "Atlantic",
            "Australia",
            "Europe",
            "Indian",
            "Pacific",
            "UTC",
        ],
    ),
    limit: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_timezones(search=search, region=region, limit=limit)


@router.get("/timezones/{timezone_id}", response_model=TimezoneDetailResponse)
def get_timezone(
    timezone_id: str,
    reference_date: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_timezone(timezone_id=timezone_id, reference_date=reference_date)
    if result is None:
        raise HTTPException(status_code=404, detail="Timezone not found")
    return result


@router.post("/conversions", response_model=ConversionResponse, status_code=201)
def create_conversion(
    body: ConversionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_conversion(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(
            status_code=result.get("status_code", 400),
            detail=result.get("message", "Conversion error"),
        )
    return result


@router.get("/conversions", response_model=ConversionListResponse)
def list_conversions(
    session_id: str = Query(...),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_conversions(store, session_id=session_id, page=page, page_size=page_size)


@router.get("/conversions/{conversion_id}", response_model=ConversionResponse)
def get_conversion(
    conversion_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_conversion(store, conversion_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Conversion not found")
    return result


@router.delete("/conversions/{conversion_id}", status_code=204)
def delete_conversion(
    conversion_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_conversion(store, conversion_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversion not found")
    return None


@router.delete("/conversions/clear", status_code=204)
def clear_conversions(
    session_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    core.clear_conversions(store, session_id)
    return None


@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    session_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(store, session_id=session_id)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def create_favorite(
    body: FavoriteRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_favorite(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(
            status_code=result.get("status_code", 400),
            detail=result.get("message", "Favorite error"),
        )
    return result


@router.get("/favorites/{favorite_id}", response_model=FavoriteResponse)
def get_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_favorite(store, favorite_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return result


@router.put("/favorites/{favorite_id}", response_model=FavoriteResponse)
def update_favorite(
    favorite_id: str,
    body: FavoriteUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_favorite(store, favorite_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def delete_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_favorite(store, favorite_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None