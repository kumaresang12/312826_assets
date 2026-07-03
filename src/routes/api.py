from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    Product, ProductCreate, ProductUpdate,
    Category, CategoryCreate, CategoryUpdate,
    Inventory, InventoryUpdate,
    Warehouse, WarehouseCreate, WarehouseUpdate,
    SyncStatus, PaginationMeta
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Products endpoints
@router.get("/products")
def get_products(
    search: Optional[str] = Query(None),
    category_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("created_at"),
    order: Optional[str] = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_products(
        store, search=search, category_id=category_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return {
        "data": result["products"],
        "meta": result["pagination"]
    }

@router.post("/products", response_model=Product, status_code=201)
def create_product(body: ProductCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_product(store, body)

@router.get("/products/{id}", response_model=Product)
def get_product(id: str, store: dict[str, Any] = Depends(get_store)):
    product = core.get_product(store, id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.put("/products/{id}", response_model=Product)
def update_product(id: str, body: ProductUpdate, store: dict[str, Any] = Depends(get_store)):
    product = core.update_product(store, id, body)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.delete("/products/{id}", status_code=204)
def delete_product(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_product(store, id):
        raise HTTPException(status_code=404, detail="Product not found")

# Categories endpoints
@router.get("/categories")
def get_categories(store: dict[str, Any] = Depends(get_store)):
    categories = core.get_categories(store)
    return {"data": categories}

@router.post("/categories", response_model=Category, status_code=201)
def create_category(body: CategoryCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_category(store, body)

@router.put("/categories/{id}", response_model=Category)
def update_category(id: str, body: CategoryUpdate, store: dict[str, Any] = Depends(get_store)):
    category = core.update_category(store, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_category(store, id):
        raise HTTPException(status_code=404, detail="Category not found")

# Inventory endpoints
@router.get("/inventory")
def get_inventory(
    product_id: Optional[str] = Query(None),
    warehouse_id: Optional[str] = Query(None),
    low_stock: Optional[bool] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    inventory = core.get_inventory(store, product_id=product_id, warehouse_id=warehouse_id, low_stock=low_stock)
    return {"data": inventory}

@router.put("/inventory/{id}", response_model=Inventory)
def update_inventory(id: str, body: InventoryUpdate, store: dict[str, Any] = Depends(get_store)):
    inventory = core.update_inventory(store, id, body)
    if not inventory:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    return inventory

# Warehouses endpoints
@router.get("/warehouses")
def get_warehouses(store: dict[str, Any] = Depends(get_store)):
    warehouses = core.get_warehouses(store)
    return {"data": warehouses}

@router.post("/warehouses", response_model=Warehouse, status_code=201)
def create_warehouse(body: WarehouseCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_warehouse(store, body)

@router.put("/warehouses/{id}", response_model=Warehouse)
def update_warehouse(id: str, body: WarehouseUpdate, store: dict[str, Any] = Depends(get_store)):
    warehouse = core.update_warehouse(store, id, body)
    if not warehouse:
        raise HTTPException(status_code=404, detail="Warehouse not found")
    return warehouse

@router.delete("/warehouses/{id}", status_code=204)
def delete_warehouse(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_warehouse(store, id):
        raise HTTPException(status_code=404, detail="Warehouse not found")

# Sync endpoints
@router.get("/sync/status", response_model=SyncStatus)
def get_sync_status(store: dict[str, Any] = Depends(get_store)):
    return core.get_sync_status(store)

@router.post("/sync/trigger")
def trigger_sync(store: dict[str, Any] = Depends(get_store)):
    core.trigger_sync(store)
    return {"message": "Sync job queued successfully"}