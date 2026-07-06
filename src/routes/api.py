from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ProductCreate, ProductResponse, ProductListResponse, ProductUpdate,
    SellerCreate, SellerResponse, SellerListResponse, SellerUpdate,
    OrderCreate, OrderResponse, OrderListResponse, OrderUpdateRequest,
    StoreCreate, StoreResponse, StoreListResponse, StoreUpdate
)
from src.services import core

router = APIRouter()


# Product endpoints
@router.get("/products", response_model=ProductListResponse)
def get_products(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    seller_id: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """Get paginated list of products with filtering."""
    filters = {}
    if category:
        filters["category"] = category
    if status:
        filters["status"] = status
    if seller_id:
        filters["seller_id"] = seller_id
    
    result = core.get_products(store, search=search, filters=filters, page=page, page_size=page_size)
    return ProductListResponse(
        items=result["products"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )


@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(
    body: ProductCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Create a new product in the catalog."""
    return core.create_product(store, body)


@router.get("/products/{id}", response_model=ProductResponse)
def get_product(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Retrieve a specific product."""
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
    """Update an existing product."""
    product = core.update_product(store, id, body)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.delete("/products/{id}", status_code=204)
def delete_product(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete a product from catalog."""
    success = core.delete_product(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Product not found")


# Seller endpoints
@router.get("/sellers", response_model=SellerListResponse)
def get_sellers(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    verification_status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """Get paginated list of marketplace sellers."""
    filters = {}
    if status:
        filters["status"] = status
    if verification_status:
        filters["verification_status"] = verification_status
    
    result = core.get_sellers(store, search=search, filters=filters, page=page, page_size=page_size)
    return SellerListResponse(
        items=result["sellers"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )


@router.post("/sellers", response_model=SellerResponse, status_code=201)
def create_seller(
    body: SellerCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Onboard a new marketplace seller."""
    return core.create_seller(store, body)


@router.get("/sellers/{id}", response_model=SellerResponse)
def get_seller(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Retrieve a specific seller."""
    seller = core.get_seller(store, id)
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")
    return seller


@router.put("/sellers/{id}", response_model=SellerResponse)
def update_seller(
    id: str,
    body: SellerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    """Update seller information."""
    seller = core.update_seller(store, id, body)
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")
    return seller


# Order endpoints
@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    fulfillment_type: Optional[str] = Query(None),
    customer_id: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """Get paginated list of orders."""
    filters = {}
    if status:
        filters["status"] = status
    if fulfillment_type:
        filters["fulfillment_type"] = fulfillment_type
    if customer_id:
        filters["customer_id"] = customer_id
    
    result = core.get_orders(store, search=search, filters=filters, page=page, page_size=page_size)
    return OrderListResponse(
        items=result["orders"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: OrderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Create a new order."""
    return core.create_order(store, body)


@router.get("/orders/{id}", response_model=OrderResponse)
def get_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Retrieve a specific order."""
    order = core.get_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.put("/orders/{id}", response_model=OrderResponse)
def update_order(
    id: str,
    body: OrderUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    """Update order status and details."""
    order = core.update_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


# Store endpoints
@router.get("/stores", response_model=StoreListResponse)
def get_stores(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    bopis_enabled: Optional[bool] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """Get paginated list of stores."""
    filters = {}
    if status:
        filters["status"] = status
    if bopis_enabled is not None:
        filters["bopis_enabled"] = bopis_enabled
    
    result = core.get_stores(store, search=search, filters=filters, page=page, page_size=page_size)
    return StoreListResponse(
        items=result["stores"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )


@router.post("/stores", response_model=StoreResponse, status_code=201)
def create_store(
    body: StoreCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Add a new store location."""
    return core.create_store(store, body)


@router.get("/stores/{id}", response_model=StoreResponse)
def get_store(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Retrieve a specific store."""
    store_record = core.get_store_by_id(store, id)
    if not store_record:
        raise HTTPException(status_code=404, detail="Store not found")
    return store_record


@router.put("/stores/{id}", response_model=StoreResponse)
def update_store(
    id: str,
    body: StoreUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    """Update store information."""
    store_record = core.update_store(store, id, body)
    if not store_record:
        raise HTTPException(status_code=404, detail="Store not found")
    return store_record