"""API tests for the backend."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    """Create test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


# ============== Health Check Tests ==============

@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["success"] is True


# ============== Auth Tests ==============

@pytest.mark.anyio
async def test_register_success(client: AsyncClient):
    """Test successful user registration."""
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "test@example.com",
            "password": "TestPass123",
            "name": "Test User",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.anyio
async def test_register_weak_password(client: AsyncClient):
    """Test registration with weak password fails."""
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "weak@example.com",
            "password": "weak",
        },
    )
    # Pydantic validates min_length=8 first (returns 422), otherwise our validation returns 400
    assert response.status_code in (400, 422)


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login with demo user."""
    response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "demo@example.com",
            "password": "Demo1234",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials fails."""
    response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "demo@example.com",
            "password": "wrongpassword",
        },
    )
    assert response.status_code == 401


# ============== Profile Tests ==============

@pytest.mark.anyio
async def test_get_profile_unauthorized(client: AsyncClient):
    """Test getting profile without auth fails."""
    response = await client.get("/api/v1/users/me")
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_profile_success(client: AsyncClient):
    """Test getting profile with valid token."""
    # First login to get token
    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": "demo@example.com", "password": "Demo1234"},
    )
    token = login_response.json()["access_token"]
    
    # Get profile
    response = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "demo@example.com"


# ============== Items Tests ==============

@pytest.mark.anyio
async def test_list_items_unauthorized(client: AsyncClient):
    """Test listing items without auth fails."""
    response = await client.get("/api/v1/items")
    assert response.status_code == 401


@pytest.mark.anyio
async def test_list_items_success(client: AsyncClient):
    """Test listing items with valid token."""
    # Login first
    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": "demo@example.com", "password": "Demo1234"},
    )
    token = login_response.json()["access_token"]
    
    # List items
    response = await client.get(
        "/api/v1/items",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert "meta" in data
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_create_item_success(client: AsyncClient):
    """Test creating an item."""
    # Login first
    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": "demo@example.com", "password": "Demo1234"},
    )
    token = login_response.json()["access_token"]
    
    # Create item
    response = await client.post(
        "/api/v1/items",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "title": "Test Item",
            "description": "Test description",
            "status": "active",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Item"
    assert data["description"] == "Test description"
    assert "id" in data


@pytest.mark.anyio
async def test_update_item_success(client: AsyncClient):
    """Test updating an item."""
    # Login first
    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": "demo@example.com", "password": "Demo1234"},
    )
    token = login_response.json()["access_token"]
    
    # Create item
    create_response = await client.post(
        "/api/v1/items",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "Original Title"},
    )
    item_id = create_response.json()["id"]
    
    # Update item
    response = await client.patch(
        f"/api/v1/items/{item_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "Updated Title"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Updated Title"


@pytest.mark.anyio
async def test_get_item_not_found(client: AsyncClient):
    """Test getting non-existent item returns 404."""
    # Login first
    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": "demo@example.com", "password": "Demo1234"},
    )
    token = login_response.json()["access_token"]
    
    # Get non-existent item
    response = await client.get(
        "/api/v1/items/non-existent-id",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 404


@pytest.mark.anyio
async def test_delete_item_success(client: AsyncClient):
    """Test deleting an item."""
    # Login first
    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": "demo@example.com", "password": "Demo1234"},
    )
    token = login_response.json()["access_token"]
    
    # Create item
    create_response = await client.post(
        "/api/v1/items",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "Item to Delete"},
    )
    item_id = create_response.json()["id"]
    
    # Delete item
    response = await client.delete(
        f"/api/v1/items/{item_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    
    # Verify it's deleted
    get_response = await client.get(
        f"/api/v1/items/{item_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert get_response.status_code == 404
