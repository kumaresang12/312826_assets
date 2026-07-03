from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.schemas import (
    ContentSectionRequest, 
    ContentSectionResponse,
    LeadRequest,
    LeadResponse,
    LeadUpdateRequest,
    LeadListResponse,
    AnalyticsDashboardResponse,
    PageViewResponse
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Content Section Endpoints
@router.get("/content", response_model=List[ContentSectionResponse])
def get_content_sections(
    section_type: Optional[str] = Query(default=None),
    published: Optional[bool] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_content_sections(store, section_type=section_type, published=published)

@router.post("/content", response_model=ContentSectionResponse, status_code=status.HTTP_201_CREATED)
def create_content_section(
    body: ContentSectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_content_section(store, body)

@router.get("/content/{id}", response_model=ContentSectionResponse)
def get_content_section(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    section = core.get_content_section(store, id)
    if not section:
        raise HTTPException(status_code=404, detail="Content section not found")
    return section

@router.put("/content/{id}", response_model=ContentSectionResponse)
def update_content_section(
    id: str,
    body: ContentSectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    section = core.update_content_section(store, id, body)
    if not section:
        raise HTTPException(status_code=404, detail="Content section not found")
    return section

@router.delete("/content/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_content_section(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_content_section(store, id):
        raise HTTPException(status_code=404, detail="Content section not found")

# Lead Endpoints
@router.get("/leads", response_model=LeadListResponse)
def get_leads(
    status: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leads(
        store,
        status=status,
        source=source,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/leads", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
def create_lead(
    body: LeadRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_lead(store, body)

@router.get("/leads/{id}", response_model=LeadResponse)
def get_lead(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    lead = core.get_lead(store, id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@router.put("/leads/{id}", response_model=LeadResponse)
def update_lead(
    id: str,
    body: LeadUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    lead = core.update_lead(store, id, body)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@router.delete("/leads/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lead(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_lead(store, id):
        raise HTTPException(status_code=404, detail="Lead not found")

# Analytics Endpoints
@router.get("/analytics/dashboard", response_model=AnalyticsDashboardResponse)
def get_analytics_dashboard(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analytics_dashboard(store, date_from=date_from, date_to=date_to)

@router.get("/analytics/page-views", response_model=List[PageViewResponse])
def get_page_views(
    page_path: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_page_views(store, page_path=page_path, date_from=date_from, date_to=date_to)