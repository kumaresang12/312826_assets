from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from decimal import Decimal
from datetime import date

from src.database import get_store
from src.schemas import (
    VehicleResponse, VehicleListResponse,
    PartResponse, PartListResponse,
    RequestResponse, RequestListResponse, CreateRequestRequest, UpdateRequestRequest,
    QuoteResponse, QuoteListResponse, CreateQuoteRequest, UpdateQuoteRequest,
    DashboardAnalyticsResponse, ImageUploadResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/vehicles", response_model=VehicleListResponse)
async def get_vehicles(
    make: Optional[str] = None,
    model: Optional[str] = None,
    year: Optional[int] = Query(None, ge=1900),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_vehicles(store, make=make, model=model, year=year, page=page, page_size=page_size)
    return VehicleListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.get("/parts/search", response_model=PartListResponse)
async def search_parts(
    query: str,
    category: Optional[str] = None,
    vehicle_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.search_parts(store, query=query, category=category, vehicle_id=vehicle_id, page=page, page_size=page_size)
    return PartListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.get("/requests", response_model=RequestListResponse)
async def get_requests(
    status: Optional[str] = None,
    urgency: Optional[str] = None,
    mechanic_id: Optional[str] = None,
    company_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_requests(store, status=status, urgency=urgency, mechanic_id=mechanic_id, company_id=company_id, page=page, page_size=page_size)
    return RequestListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/requests", response_model=RequestResponse, status_code=201)
async def create_request(
    body: CreateRequestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_request(store, body)

@router.get("/requests/{id}", response_model=RequestResponse)
async def get_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request

@router.put("/requests/{id}", response_model=RequestResponse)
async def update_request(
    id: str,
    body: UpdateRequestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.update_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request

@router.get("/quotes", response_model=QuoteListResponse)
async def get_quotes(
    request_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_quotes(store, request_id=request_id, status=status, page=page, page_size=page_size)
    return QuoteListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/quotes", response_model=QuoteResponse, status_code=201)
async def create_quote(
    body: CreateQuoteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_quote(store, body)

@router.get("/quotes/{id}", response_model=QuoteResponse)
async def get_quote(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    quote = core.get_quote(store, id)
    if not quote:
        raise HTTPException(status_code=404, detail="Quote not found")
    return quote

@router.put("/quotes/{id}", response_model=QuoteResponse)
async def update_quote(
    id: str,
    body: UpdateQuoteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    quote = core.update_quote(store, id, body)
    if not quote:
        raise HTTPException(status_code=404, detail="Quote not found")
    return quote

@router.get("/analytics/dashboard", response_model=DashboardAnalyticsResponse)
async def get_dashboard_analytics(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    company_id: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_analytics(store, start_date=start_date, end_date=end_date, company_id=company_id)

@router.post("/uploads/images", response_model=ImageUploadResponse, status_code=201)
async def upload_image(
    file: UploadFile = File(...),
    request_id: Optional[str] = Form(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_image(store, file, request_id)