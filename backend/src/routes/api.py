"""API route handlers."""

import math
from typing import Optional

from fastapi import APIRouter, Header, HTTPException, Query

from src.schemas import (
    ErrorResponse,
    ItemCreate,
    ItemListResponse,
    ItemResponse,
    ItemStatus,
    ItemUpdate,
    LoginRequest,
    PaginationMeta,
    RefreshTokenRequest,
    SuccessResponse,
    TokenResponse,
    UserCreate,
    UserResponse,
    UserUpdate,
)
from src.services.core import (
    create_item,
    create_user,
    delete_item,
    delete_user,
    generate_access_token,
    generate_refresh_token,
    get_item_by_id,
    get_items_by_user,
    get_user_by_email,
    get_user_by_id,
    hash_password,
    invalidate_refresh_token,
    invalidate_token,
    update_item,
    update_user,
    validate_access_token,
    validate_password_strength,
    validate_refresh_token,
    verify_password,
)

router = APIRouter()


# ============== Auth Helpers ==============

def get_current_user_id(authorization: Optional[str]) -> str:
    """Extract and validate user from Authorization header."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header required")
    
    # Expected format: "Bearer <token>"
    parts = authorization.split(" ")
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(status_code=401, detail="Invalid authorization format")
    
    token = parts[1]
    user_id = validate_access_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user_id


# ============== Health Check ==============

@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "success": True}


# ============== Auth Endpoints ==============

@router.post("/api/v1/auth/register", response_model=TokenResponse)
async def register(data: UserCreate) -> TokenResponse:
    """Register a new user."""
    # Validate password strength
    is_valid, error_msg = validate_password_strength(data.password)
    if not is_valid:
        raise HTTPException(status_code=400, detail=error_msg)
    
    # Check if email already exists
    existing_user = get_user_by_email(data.email)
    if existing_user:
        raise HTTPException(status_code=409, detail="Email already registered")
    
    # Create user
    password_hash = hash_password(data.password)
    user = create_user(data.email, password_hash, data.name)
    
    # Generate tokens
    access_token = generate_access_token(user.id)
    refresh_token = generate_refresh_token(user.id)
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=900,
    )


@router.post("/api/v1/auth/login", response_model=TokenResponse)
async def login(data: LoginRequest) -> TokenResponse:
    """Login with email and password."""
    user = get_user_by_email(data.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Generate tokens
    access_token = generate_access_token(user.id)
    refresh_token = generate_refresh_token(user.id)
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=900,
    )


@router.post("/api/v1/auth/logout", response_model=SuccessResponse)
async def logout(
    authorization: Optional[str] = Header(None),
    data: Optional[RefreshTokenRequest] = None,
) -> SuccessResponse:
    """Logout and invalidate tokens."""
    if authorization:
        parts = authorization.split(" ")
        if len(parts) == 2:
            invalidate_token(parts[1])
    
    if data and data.refresh_token:
        invalidate_refresh_token(data.refresh_token)
    
    return SuccessResponse(success=True, message="Logged out successfully")


@router.post("/api/v1/auth/refresh", response_model=TokenResponse)
async def refresh_token(data: RefreshTokenRequest) -> TokenResponse:
    """Refresh access token using refresh token."""
    user_id = validate_refresh_token(data.refresh_token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")
    
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    # Invalidate old refresh token and generate new ones
    invalidate_refresh_token(data.refresh_token)
    access_token = generate_access_token(user.id)
    new_refresh_token = generate_refresh_token(user.id)
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
        token_type="bearer",
        expires_in=900,
    )


# ============== User Profile Endpoints ==============

@router.get("/api/v1/users/me", response_model=UserResponse)
async def get_profile(authorization: Optional[str] = Header(None)) -> UserResponse:
    """Get current user's profile."""
    user_id = get_current_user_id(authorization)
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        email_verified=user.email_verified,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


@router.patch("/api/v1/users/me", response_model=UserResponse)
async def update_profile(
    data: UserUpdate,
    authorization: Optional[str] = Header(None),
) -> UserResponse:
    """Update current user's profile."""
    user_id = get_current_user_id(authorization)
    
    # Check if email is being changed and if it's already taken
    if data.email:
        existing = get_user_by_email(data.email)
        if existing and existing.id != user_id:
            raise HTTPException(status_code=409, detail="Email already in use")
    
    updated_user = update_user(user_id, name=data.name, email=data.email)
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(
        id=updated_user.id,
        email=updated_user.email,
        name=updated_user.name,
        email_verified=updated_user.email_verified,
        created_at=updated_user.created_at,
        updated_at=updated_user.updated_at,
    )


@router.delete("/api/v1/users/me", response_model=SuccessResponse)
async def delete_account(authorization: Optional[str] = Header(None)) -> SuccessResponse:
    """Delete current user's account."""
    user_id = get_current_user_id(authorization)
    
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    
    return SuccessResponse(success=True, message="Account deleted successfully")


# ============== Item Endpoints ==============

@router.get("/api/v1/items", response_model=ItemListResponse)
async def list_items(
    authorization: Optional[str] = Header(None),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    status: Optional[ItemStatus] = None,
    search: Optional[str] = None,
) -> ItemListResponse:
    """List user's items with pagination and filtering."""
    user_id = get_current_user_id(authorization)
    
    items, total = get_items_by_user(user_id, page, limit, status, search)
    total_pages = math.ceil(total / limit) if total > 0 else 1
    
    return ItemListResponse(
        success=True,
        data=[
            ItemResponse(
                id=item.id,
                user_id=item.user_id,
                title=item.title,
                description=item.description,
                status=item.status,
                created_at=item.created_at,
                updated_at=item.updated_at,
            )
            for item in items
        ],
        meta=PaginationMeta(
            page=page,
            limit=limit,
            total=total,
            total_pages=total_pages,
        ),
    )


@router.post("/api/v1/items", response_model=ItemResponse, status_code=201)
async def create_new_item(
    data: ItemCreate,
    authorization: Optional[str] = Header(None),
) -> ItemResponse:
    """Create a new item."""
    user_id = get_current_user_id(authorization)
    
    # Validate title is not just whitespace
    if not data.title.strip():
        raise HTTPException(status_code=400, detail="Title is required")
    
    item = create_item(user_id, data.title, data.description, data.status)
    
    return ItemResponse(
        id=item.id,
        user_id=item.user_id,
        title=item.title,
        description=item.description,
        status=item.status,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.get("/api/v1/items/{item_id}", response_model=ItemResponse)
async def get_single_item(
    item_id: str,
    authorization: Optional[str] = Header(None),
) -> ItemResponse:
    """Get a single item by ID."""
    user_id = get_current_user_id(authorization)
    
    item = get_item_by_id(item_id, user_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    return ItemResponse(
        id=item.id,
        user_id=item.user_id,
        title=item.title,
        description=item.description,
        status=item.status,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.patch("/api/v1/items/{item_id}", response_model=ItemResponse)
async def update_existing_item(
    item_id: str,
    data: ItemUpdate,
    authorization: Optional[str] = Header(None),
) -> ItemResponse:
    """Update an existing item."""
    user_id = get_current_user_id(authorization)
    
    # Validate title if provided
    if data.title is not None and not data.title.strip():
        raise HTTPException(status_code=400, detail="Title cannot be empty")
    
    updated = update_item(item_id, user_id, title=data.title, description=data.description, status=data.status)
    if not updated:
        raise HTTPException(status_code=404, detail="Item not found")
    
    return ItemResponse(
        id=updated.id,
        user_id=updated.user_id,
        title=updated.title,
        description=updated.description,
        status=updated.status,
        created_at=updated.created_at,
        updated_at=updated.updated_at,
    )


@router.delete("/api/v1/items/{item_id}", response_model=SuccessResponse)
async def delete_existing_item(
    item_id: str,
    authorization: Optional[str] = Header(None),
) -> SuccessResponse:
    """Delete an item."""
    user_id = get_current_user_id(authorization)
    
    if not delete_item(item_id, user_id):
        raise HTTPException(status_code=404, detail="Item not found")
    
    return SuccessResponse(success=True, message="Item deleted successfully")
