from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ProductCreate, ProductUpdate, ProductPatch, ProductResponse, ProductListResponse,
    CategoryCreate, CategoryUpdate, CategoryResponse,
    InventoryUpdate, InventoryResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Product endpoints
@router.get("/products", response_model=ProductListResponse)
def get_products(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    status: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_products(store, page, page_size, status, category_id, search, sort_by, order)

@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(
    body: ProductCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_product(store, body)

@router.get("/products/{id}", response_model=ProductResponse)
def get_product(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    product = core.get_product(store, id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.put("/products/{id}", response_model=ProductResponse)
def update_product(
    id: str,
    body: ProductUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    product = core.update_product(store, id, body)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.patch("/products/{id}", response_model=ProductResponse)
def partial_update_product(
    id: str,
    body: ProductPatch,
    store: dict[str, Any] = Depends(get_store)
):
    product = core.patch_product(store, id, body)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.delete("/products/{id}", status_code=204)
def delete_product(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_product(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Product not found")

# Category endpoints
@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_categories(store)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    body: CategoryCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_category(store, body)

@router.get("/categories/{id}", response_model=CategoryResponse)
def get_category(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    category = core.get_category(store, id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(
    id: str,
    body: CategoryUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    category = core.update_category(store, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_category(store, id)
    if success == "not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    elif success == "conflict":
        raise HTTPException(status_code=409, detail="Cannot delete category with existing products")

# Inventory endpoints
@router.get("/inventory", response_model=List[InventoryResponse])
def get_inventory_items(
    low_stock_only: bool = Query(default=False),
    product_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_inventory_items(store, low_stock_only, product_id)

@router.put("/inventory/{product_id}", response_model=InventoryResponse)
def update_inventory(
    product_id: str,
    body: InventoryUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    inventory = core.update_inventory(store, product_id, body)
    if not inventory:
        raise HTTPException(status_code=404, detail="Product not found")
    return inventory