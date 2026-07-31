"""API tests for Daily Expense Tracker."""

from datetime import date

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app

BASE_URL = "http://test"


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    """Create async test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url=BASE_URL) as c:
        yield c


@pytest.fixture
async def auth_headers(client: AsyncClient):
    """Register a user and return auth headers."""
    import uuid
    unique_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": unique_email,
            "password": "TestPass123",
            "name": "Test User",
        },
    )
    data = response.json()
    token = data["access_token"]
    return {"Authorization": f"Bearer {token}"}


# ============================================================
# Health Check Tests
# ============================================================

@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


# ============================================================
# Auth Tests
# ============================================================

@pytest.mark.anyio
async def test_register_user(client: AsyncClient):
    """Test user registration returns 201 with user and tokens."""
    import uuid
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": f"newuser_{uuid.uuid4().hex[:8]}@example.com",
            "password": "NewPass123",
            "name": "New User",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert "access_token" in data
    assert "refresh_token" in data
    assert "user" in data
    assert data["user"]["name"] == "New User"


@pytest.mark.anyio
async def test_register_duplicate_email(client: AsyncClient):
    """Test registration fails with duplicate email."""
    import uuid
    email = f"dup_{uuid.uuid4().hex[:8]}@example.com"
    
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "DupPass123",
            "name": "First User",
        },
    )
    
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "DupPass123",
            "name": "Second User",
        },
    )
    assert response.status_code == 409


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test login with valid credentials returns tokens."""
    import uuid
    email = f"login_{uuid.uuid4().hex[:8]}@example.com"
    
    # Register user first
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "LoginPass123",
            "name": "Login User",
        },
    )

    # Login
    response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "LoginPass123",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "access_token" in data
    assert "user" in data


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login fails with invalid credentials."""
    response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "nonexistent@example.com",
            "password": "WrongPass123",
        },
    )
    assert response.status_code == 401


# ============================================================
# User Tests
# ============================================================

@pytest.mark.anyio
async def test_get_current_user(client: AsyncClient, auth_headers: dict):
    """Test getting current user profile."""
    response = await client.get("/api/v1/users/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert data["data"]["name"] == "Test User"


@pytest.mark.anyio
async def test_update_current_user(client: AsyncClient, auth_headers: dict):
    """Test updating current user profile."""
    response = await client.patch(
        "/api/v1/users/me",
        headers=auth_headers,
        json={"name": "Updated Name"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["data"]["name"] == "Updated Name"


# ============================================================
# Category Tests
# ============================================================

@pytest.mark.anyio
async def test_list_categories(client: AsyncClient, auth_headers: dict):
    """Test listing categories returns default categories."""
    response = await client.get("/api/v1/categories", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert len(data["data"]) >= 8  # Default categories


@pytest.mark.anyio
async def test_create_category(client: AsyncClient, auth_headers: dict):
    """Test creating a custom category."""
    response = await client.post(
        "/api/v1/categories",
        headers=auth_headers,
        json={
            "name": "Custom Category",
            "icon": "star",
            "color": "#FF5733",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert data["data"]["name"] == "Custom Category"
    assert data["data"]["is_default"] is False


@pytest.mark.anyio
async def test_update_category(client: AsyncClient, auth_headers: dict):
    """Test updating a category."""
    # Create a category first
    create_response = await client.post(
        "/api/v1/categories",
        headers=auth_headers,
        json={"name": "Update Test Cat", "color": "#000000"},
    )
    cat_id = create_response.json()["data"]["id"]

    # Update it
    response = await client.patch(
        f"/api/v1/categories/{cat_id}",
        headers=auth_headers,
        json={"name": "Updated Cat Name"},
    )
    assert response.status_code == 200
    assert response.json()["data"]["name"] == "Updated Cat Name"


@pytest.mark.anyio
async def test_delete_category(client: AsyncClient, auth_headers: dict):
    """Test deleting a category."""
    # Create a category first
    create_response = await client.post(
        "/api/v1/categories",
        headers=auth_headers,
        json={"name": "Delete Test Cat", "color": "#111111"},
    )
    cat_id = create_response.json()["data"]["id"]

    # Delete it
    response = await client.delete(f"/api/v1/categories/{cat_id}", headers=auth_headers)
    assert response.status_code == 200


# ============================================================
# Expense Tests
# ============================================================

@pytest.mark.anyio
async def test_list_expenses(client: AsyncClient, auth_headers: dict):
    """Test listing expenses returns paginated list."""
    response = await client.get("/api/v1/expenses", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)
    assert "meta" in data


@pytest.mark.anyio
async def test_create_expense(client: AsyncClient, auth_headers: dict):
    """Test creating an expense."""
    # Get a category first
    cat_response = await client.get("/api/v1/categories", headers=auth_headers)
    category_id = cat_response.json()["data"][0]["id"]

    response = await client.post(
        "/api/v1/expenses",
        headers=auth_headers,
        json={
            "amount": "25.50",
            "description": "Test expense",
            "expense_date": str(date.today()),
            "category_id": category_id,
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert float(data["data"]["amount"]) == 25.50


@pytest.mark.anyio
async def test_get_expense(client: AsyncClient, auth_headers: dict):
    """Test getting a single expense."""
    # Create an expense first
    cat_response = await client.get("/api/v1/categories", headers=auth_headers)
    category_id = cat_response.json()["data"][0]["id"]

    create_response = await client.post(
        "/api/v1/expenses",
        headers=auth_headers,
        json={
            "amount": "50.00",
            "description": "Get test expense",
            "expense_date": str(date.today()),
            "category_id": category_id,
        },
    )
    expense_id = create_response.json()["data"]["id"]

    # Get it
    response = await client.get(f"/api/v1/expenses/{expense_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["data"]["id"] == expense_id


@pytest.mark.anyio
async def test_get_expense_not_found(client: AsyncClient, auth_headers: dict):
    """Test getting non-existent expense returns 404."""
    response = await client.get("/api/v1/expenses/nonexistent-id", headers=auth_headers)
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_expense(client: AsyncClient, auth_headers: dict):
    """Test updating an expense."""
    # Create an expense first
    cat_response = await client.get("/api/v1/categories", headers=auth_headers)
    category_id = cat_response.json()["data"][0]["id"]

    create_response = await client.post(
        "/api/v1/expenses",
        headers=auth_headers,
        json={
            "amount": "30.00",
            "description": "Update test expense",
            "expense_date": str(date.today()),
            "category_id": category_id,
        },
    )
    expense_id = create_response.json()["data"]["id"]

    # Update it
    response = await client.patch(
        f"/api/v1/expenses/{expense_id}",
        headers=auth_headers,
        json={"description": "Updated description", "amount": "35.00"},
    )
    assert response.status_code == 200
    assert response.json()["data"]["description"] == "Updated description"


@pytest.mark.anyio
async def test_delete_expense(client: AsyncClient, auth_headers: dict):
    """Test deleting an expense."""
    # Create an expense first
    cat_response = await client.get("/api/v1/categories", headers=auth_headers)
    category_id = cat_response.json()["data"][0]["id"]

    create_response = await client.post(
        "/api/v1/expenses",
        headers=auth_headers,
        json={
            "amount": "20.00",
            "description": "Delete test expense",
            "expense_date": str(date.today()),
            "category_id": category_id,
        },
    )
    expense_id = create_response.json()["data"]["id"]

    # Delete it
    response = await client.delete(f"/api/v1/expenses/{expense_id}", headers=auth_headers)
    assert response.status_code == 200

    # Verify it's gone
    get_response = await client.get(f"/api/v1/expenses/{expense_id}", headers=auth_headers)
    assert get_response.status_code == 404


# ============================================================
# Group Tests
# ============================================================

@pytest.mark.anyio
async def test_list_groups_empty(client: AsyncClient, auth_headers: dict):
    """Test listing groups returns empty list for new user."""
    response = await client.get("/api/v1/groups", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_create_group(client: AsyncClient, auth_headers: dict):
    """Test creating a group."""
    response = await client.post(
        "/api/v1/groups",
        headers=auth_headers,
        json={
            "name": "Test Group",
            "description": "A test group",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert data["data"]["name"] == "Test Group"
    assert "invite_code" in data["data"]
    assert len(data["data"]["members"]) == 1  # Creator is member


@pytest.mark.anyio
async def test_get_group(client: AsyncClient, auth_headers: dict):
    """Test getting a group by ID."""
    # Create a group first
    create_response = await client.post(
        "/api/v1/groups",
        headers=auth_headers,
        json={"name": "Get Test Group"},
    )
    group_id = create_response.json()["data"]["id"]

    # Get it
    response = await client.get(f"/api/v1/groups/{group_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["data"]["id"] == group_id


@pytest.mark.anyio
async def test_update_group(client: AsyncClient, auth_headers: dict):
    """Test updating a group."""
    # Create a group first
    create_response = await client.post(
        "/api/v1/groups",
        headers=auth_headers,
        json={"name": "Update Test Group"},
    )
    group_id = create_response.json()["data"]["id"]

    # Update it
    response = await client.patch(
        f"/api/v1/groups/{group_id}",
        headers=auth_headers,
        json={"name": "Updated Group Name"},
    )
    assert response.status_code == 200
    assert response.json()["data"]["name"] == "Updated Group Name"


@pytest.mark.anyio
async def test_delete_group(client: AsyncClient, auth_headers: dict):
    """Test deleting a group."""
    # Create a group first
    create_response = await client.post(
        "/api/v1/groups",
        headers=auth_headers,
        json={"name": "Delete Test Group"},
    )
    group_id = create_response.json()["data"]["id"]

    # Delete it
    response = await client.delete(f"/api/v1/groups/{group_id}", headers=auth_headers)
    assert response.status_code == 200


@pytest.mark.anyio
async def test_get_group_balances(client: AsyncClient, auth_headers: dict):
    """Test getting group balances."""
    # Create a group first
    create_response = await client.post(
        "/api/v1/groups",
        headers=auth_headers,
        json={"name": "Balances Test Group"},
    )
    group_id = create_response.json()["data"]["id"]

    # Get balances
    response = await client.get(f"/api/v1/groups/{group_id}/balances", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)
