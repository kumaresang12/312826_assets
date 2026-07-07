from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WorkItemCreate,
    WorkItemUpdate,
    WorkItemResponse,
    WorkItemDetailResponse,
    WorkItemListResponse,
    WorkItemSummaryResponse,
    StatusUpdateRequest,
    StatusHistoryResponse,
    CategoryCreate,
    CategoryUpdate,
    CategoryResponse,
)
from src.services import core

router = APIRouter()


# Work Items endpoints
@router.get("/work-items", response_model=WorkItemListResponse)
def list_work_items(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    due_date_from: Optional[date] = Query(default=None),
    due_date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_work_items(
        store,
        search=search,
        status=status,
        priority=priority,
        category_id=category_id,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/work-items", response_model=WorkItemResponse, status_code=201)
def create_work_item(
    body: WorkItemCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_work_item(store, body)


@router.get("/work-items/summary", response_model=WorkItemSummaryResponse)
def get_work_items_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_work_items_summary(store)


@router.get("/work-items/{work_item_id}", response_model=WorkItemDetailResponse)
def get_work_item(
    work_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_work_item_detail(store, work_item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Work item not found")
    return result


@router.put("/work-items/{work_item_id}", response_model=WorkItemResponse)
def update_work_item(
    work_item_id: str,
    body: WorkItemUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_work_item(store, work_item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Work item not found")
    return result


@router.delete("/work-items/{work_item_id}", status_code=204)
def delete_work_item(
    work_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_work_item(store, work_item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Work item not found")
    return None


@router.patch("/work-items/{work_item_id}/status", response_model=WorkItemResponse)
def update_work_item_status(
    work_item_id: str,
    body: StatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_work_item_status(store, work_item_id, body.status, body.comment)
    if not result:
        raise HTTPException(status_code=404, detail="Work item not found")
    return result


@router.get("/work-items/{work_item_id}/history", response_model=List[StatusHistoryResponse])
def get_work_item_history(
    work_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_work_item_history(store, work_item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Work item not found")
    return result


# Categories endpoints
@router.get("/categories", response_model=List[CategoryResponse])
def list_categories(
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    body: CategoryCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_category(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Category name already exists")
    return result


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_category(store, category_id)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: str,
    body: CategoryUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_category(store, category_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Category name already exists")
    return result


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_category(store, category_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    if result == "has_items":
        raise HTTPException(status_code=422, detail="Cannot delete category with assigned work items")
    return None