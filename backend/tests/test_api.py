import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_submit_feedback_success(client: AsyncClient):
    """Test successful feedback submission."""
    payload = {
        "rating": 5,
        "comment": "This is a great test feedback with enough characters",
        "category": "customer_feedback",
        "tags": ["product", "support"]
    }
    response = await client.post("/api/feedback", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert data["data"]["rating"] == 5
    assert data["data"]["category"] == "customer_feedback"
    assert "id" in data["data"]
    assert "createdAt" in data["data"]


@pytest.mark.anyio
async def test_submit_feedback_validation_error(client: AsyncClient):
    """Test feedback submission with invalid data."""
    # Missing required fields
    payload = {
        "rating": 6,  # Invalid rating
        "comment": "short",  # Too short
        "category": "customer_feedback"
    }
    response = await client.post("/api/feedback", json=payload)
    assert response.status_code == 422  # Validation error


@pytest.mark.anyio
async def test_submit_feedback_missing_rating(client: AsyncClient):
    """Test feedback submission without rating."""
    payload = {
        "comment": "This is a valid comment with enough characters",
        "category": "customer_feedback"
    }
    response = await client.post("/api/feedback", json=payload)
    assert response.status_code == 422


@pytest.mark.anyio
async def test_auth_verify_success(client: AsyncClient):
    """Test successful password verification."""
    payload = {"password": "admin123"}
    response = await client.post("/api/auth/verify", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "token" in data
    assert "expiresIn" in data


@pytest.mark.anyio
async def test_auth_verify_failure(client: AsyncClient):
    """Test failed password verification."""
    payload = {"password": "wrongpassword"}
    response = await client.post("/api/auth/verify", json=payload)
    assert response.status_code == 401
    data = response.json()["detail"]
    assert data["success"] is False
    assert data["error"]["code"] == "INVALID_PASSWORD"


@pytest.mark.anyio
async def test_list_feedback_unauthorized(client: AsyncClient):
    """Test listing feedback without authorization."""
    response = await client.get("/api/feedback")
    assert response.status_code == 401


@pytest.mark.anyio
async def test_list_feedback_success(client: AsyncClient):
    """Test listing feedback with valid token."""
    # First get a valid token
    auth_response = await client.post("/api/auth/verify", json={"password": "admin123"})
    token = auth_response.json()["token"]
    
    # Then list feedback
    response = await client.get(
        "/api/feedback",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "feedback" in data["data"]
    assert "pagination" in data["data"]
    assert isinstance(data["data"]["feedback"], list)


@pytest.mark.anyio
async def test_list_feedback_with_filters(client: AsyncClient):
    """Test listing feedback with filters."""
    # Get token
    auth_response = await client.post("/api/auth/verify", json={"password": "admin123"})
    token = auth_response.json()["token"]
    
    # Test category filter
    response = await client.get(
        "/api/feedback?category=customer_feedback",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    for fb in data["data"]["feedback"]:
        assert fb["category"] == "customer_feedback"


@pytest.mark.anyio
async def test_list_feedback_pagination(client: AsyncClient):
    """Test pagination parameters."""
    # Get token
    auth_response = await client.post("/api/auth/verify", json={"password": "admin123"})
    token = auth_response.json()["token"]
    
    response = await client.get(
        "/api/feedback?page=1&limit=2",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["data"]["pagination"]["currentPage"] == 1
    assert data["data"]["pagination"]["itemsPerPage"] == 2
    assert len(data["data"]["feedback"]) <= 2


@pytest.mark.anyio
async def test_list_feedback_invalid_token(client: AsyncClient):
    """Test listing feedback with invalid token."""
    response = await client.get(
        "/api/feedback",
        headers={"Authorization": "Bearer invalid-token"}
    )
    assert response.status_code == 401
