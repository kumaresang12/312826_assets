from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    WorkItemCreate,
    WorkItemUpdate,
    WorkItemStatusUpdate,
    WorkItemResponse,
    WorkItemListResponse,
    WorkItemStatsResponse,
    CategoryCreate,
    CategoryUpdate,
    CategoryResponse,
)
from src.services import core

router = APIRouter()


# Work Items endpoints
@router.get("/work-items", response_model=WorkItemListResponse)
def get_work_items(
    search: Optional[str] = Query(default=None, max_length=100),
    status: List[str] = Query(default=[]),
    priority: List[str] = Query(default=[]),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_work_items(
        store,
        search=search,
        status=status if status else None,
        priority=priority if priority else None,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )


@router.post("/work-items", response_model=WorkItemResponse, status_code=201)
def create_work_item(
    body: WorkItemCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_work_item(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/work-items/stats", response_model=WorkItemStatsResponse)
def get_work_items_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_work_items_stats(store)


@router.get("/work-items/{id}", response_model=WorkItemResponse)
def get_work_item(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_work_item(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Work item not found")
    return result


@router.put("/work-items/{id}", response_model=WorkItemResponse)
def update_work_item(
    id: str,
    body: WorkItemUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_work_item(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Work item not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/work-items/{id}", status_code=204)
def delete_work_item(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_work_item(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Work item not found")
    return None


@router.patch("/work-items/{id}/status", response_model=WorkItemResponse)
def update_work_item_status(
    id: str,
    body: WorkItemStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_work_item_status(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Work item not found")
    return result


# Categories endpoints
@router.get("/categories", response_model=list[CategoryResponse])
def get_categories(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    body: CategoryCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_category(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(
    id: str,
    body: CategoryUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_category(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/categories/{id}", status_code=204)
def delete_category(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_category(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Category not found")
    return None