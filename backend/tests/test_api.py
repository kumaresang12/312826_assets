"""API tests for Daily Expense Tracker."""
import pytest
from datetime import date
from httpx import AsyncClient, ASGITransport

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def auth_token(client: AsyncClient):
    """Get auth token by logging in as demo user."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "demo@example.com", "password": "DemoPass1"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.fixture
def auth_headers(auth_token: str):
    """Get authorization headers."""
    return {"Authorization": f"Bearer {auth_token}"}


# --- Health Check ---
@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


# --- Auth Tests ---
@pytest.mark.anyio
async def test_register_user(client: AsyncClient):
    """Test user registration."""
    response = await client.post(
        "/api/auth/register",
        json={
            "email": "newuser@example.com",
            "password": "SecurePass1",
            "password_confirmation": "SecurePass1",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@example.com"
    assert data["status"] == "pending_verification"


@pytest.mark.anyio
async def test_register_duplicate_email(client: AsyncClient):
    """Test registration with existing email fails."""
    response = await client.post(
        "/api/auth/register",
        json={
            "email": "demo@example.com",
            "password": "SecurePass1",
            "password_confirmation": "SecurePass1",
        },
    )
    assert response.status_code == 409


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "demo@example.com", "password": "DemoPass1"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "demo@example.com"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials fails."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "demo@example.com", "password": "wrongpassword"},
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_logout(client: AsyncClient, auth_headers: dict):
    """Test logout."""
    response = await client.post("/api/auth/logout", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["message"] == "Logged out successfully"


# --- Categories Tests ---
@pytest.mark.anyio
async def test_get_categories(client: AsyncClient, auth_headers: dict):
    """Test getting categories returns default categories."""
    response = await client.get("/api/categories", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data["data"]) == 8  # 8 default categories
    category_names = [cat["name"] for cat in data["data"]]
    assert "Food & Dining" in category_names
    assert "Transportation" in category_names


@pytest.mark.anyio
async def test_get_categories_unauthorized(client: AsyncClient):
    """Test getting categories without auth fails."""
    response = await client.get("/api/categories")
    assert response.status_code == 401


# --- Expenses Tests ---
@pytest.mark.anyio
async def test_get_expenses(client: AsyncClient, auth_headers: dict):
    """Test getting expenses list."""
    response = await client.get("/api/expenses", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert "pagination" in data
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_create_expense(client: AsyncClient, auth_headers: dict):
    """Test creating an expense."""
    # First get a category ID
    categories_response = await client.get("/api/categories", headers=auth_headers)
    category_id = categories_response.json()["data"][0]["id"]
    
    response = await client.post(
        "/api/expenses",
        headers=auth_headers,
        json={
            "amount": 25.50,
            "category_id": category_id,
            "date": str(date.today()),
            "note": "Test expense",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert float(data["amount"]) == 25.50
    assert data["note"] == "Test expense"


@pytest.mark.anyio
async def test_get_expense_not_found(client: AsyncClient, auth_headers: dict):
    """Test getting non-existent expense returns 404."""
    response = await client.get(
        "/api/expenses/non-existent-id",
        headers=auth_headers,
    )
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_expense(client: AsyncClient, auth_headers: dict):
    """Test updating an expense."""
    # First create an expense
    categories_response = await client.get("/api/categories", headers=auth_headers)
    category_id = categories_response.json()["data"][0]["id"]
    
    create_response = await client.post(
        "/api/expenses",
        headers=auth_headers,
        json={
            "amount": 30.00,
            "category_id": category_id,
            "date": str(date.today()),
        },
    )
    expense_id = create_response.json()["id"]
    
    # Update it
    response = await client.put(
        f"/api/expenses/{expense_id}",
        headers=auth_headers,
        json={"amount": 35.00, "note": "Updated note"},
    )
    assert response.status_code == 200
    assert float(response.json()["amount"]) == 35.00
    assert response.json()["note"] == "Updated note"


@pytest.mark.anyio
async def test_delete_expense(client: AsyncClient, auth_headers: dict):
    """Test deleting an expense."""
    # First create an expense
    categories_response = await client.get("/api/categories", headers=auth_headers)
    category_id = categories_response.json()["data"][0]["id"]
    
    create_response = await client.post(
        "/api/expenses",
        headers=auth_headers,
        json={
            "amount": 20.00,
            "category_id": category_id,
            "date": str(date.today()),
        },
    )
    expense_id = create_response.json()["id"]
    
    # Delete it
    response = await client.delete(
        f"/api/expenses/{expense_id}",
        headers=auth_headers,
    )
    assert response.status_code == 200
    
    # Verify it's deleted
    get_response = await client.get(
        f"/api/expenses/{expense_id}",
        headers=auth_headers,
    )
    assert get_response.status_code == 404


# --- Recurring Expenses Tests ---
@pytest.mark.anyio
async def test_get_recurring_expenses(client: AsyncClient, auth_headers: dict):
    """Test getting recurring expenses list."""
    response = await client.get("/api/recurring-expenses", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_create_recurring_expense(client: AsyncClient, auth_headers: dict):
    """Test creating a recurring expense."""
    categories_response = await client.get("/api/categories", headers=auth_headers)
    category_id = categories_response.json()["data"][0]["id"]
    
    response = await client.post(
        "/api/recurring-expenses",
        headers=auth_headers,
        json={
            "name": "Test Subscription",
            "amount": 9.99,
            "category_id": category_id,
            "recurrence_type": "monthly",
            "day_of_month": 15,
            "start_date": str(date.today()),
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Subscription"
    assert float(data["amount"]) == 9.99
    assert len(data["upcoming_occurrences"]) == 3


# --- Reminders Tests ---
@pytest.mark.anyio
async def test_get_reminders(client: AsyncClient, auth_headers: dict):
    """Test getting reminders list."""
    response = await client.get("/api/reminders", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert isinstance(data["data"], list)


# --- Analytics Tests ---
@pytest.mark.anyio
async def test_get_analytics_summary(client: AsyncClient, auth_headers: dict):
    """Test getting analytics summary."""
    response = await client.get("/api/analytics/summary", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_spent" in data
    assert "expense_count" in data
    assert "daily_average" in data
    assert "category_breakdown" in data
    assert "comparison" in data


@pytest.mark.anyio
async def test_get_analytics_trends(client: AsyncClient, auth_headers: dict):
    """Test getting analytics trends."""
    response = await client.get("/api/analytics/trends", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "daily_totals" in data
    assert "weekly_change_percentage" in data
    assert "monthly_change_percentage" in data
    assert len(data["daily_totals"]) == 30
