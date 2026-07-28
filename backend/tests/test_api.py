"""API tests for feedback endpoints."""
import pytest
from httpx import AsyncClient, ASGITransport

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_health_check():
    """Test GET /api/health returns 200 with healthy status."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/health")
    
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["services"]["api"] == "running"
    assert data["services"]["database"] == "connected"


@pytest.mark.anyio
async def test_get_feedback_list():
    """Test GET /api/feedback returns 200 with list."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/feedback")
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)
    assert "pagination" in data
    assert data["pagination"]["currentPage"] == 1


@pytest.mark.anyio
async def test_get_feedback_list_with_pagination():
    """Test GET /api/feedback with pagination params."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/feedback?page=1&limit=2")
    
    assert response.status_code == 200
    data = response.json()
    assert data["pagination"]["itemsPerPage"] == 2


@pytest.mark.anyio
async def test_create_feedback_success():
    """Test POST /api/feedback creates feedback successfully."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.post(
            "/api/feedback",
            json={
                "name": "Test User",
                "email": "test@example.com",
                "rating": 5,
                "comment": "This is a great product! I really enjoyed using it.",
            }
        )
    
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert data["message"] == "Feedback submitted successfully"
    assert data["data"]["name"] == "Test User"
    assert data["data"]["email"] == "test@example.com"
    assert data["data"]["rating"] == 5


@pytest.mark.anyio
async def test_create_feedback_invalid_email():
    """Test POST /api/feedback with invalid email returns 422."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.post(
            "/api/feedback",
            json={
                "name": "Test User",
                "email": "invalid-email",
                "rating": 5,
                "comment": "This is a great product! I really enjoyed using it.",
            }
        )
    
    assert response.status_code == 422


@pytest.mark.anyio
async def test_create_feedback_invalid_rating():
    """Test POST /api/feedback with rating out of range returns 422."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.post(
            "/api/feedback",
            json={
                "name": "Test User",
                "email": "test@example.com",
                "rating": 6,
                "comment": "This is a great product! I really enjoyed using it.",
            }
        )
    
    assert response.status_code == 422


@pytest.mark.anyio
async def test_create_feedback_short_comment():
    """Test POST /api/feedback with comment too short returns 422."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.post(
            "/api/feedback",
            json={
                "name": "Test User",
                "email": "test@example.com",
                "rating": 5,
                "comment": "Short",
            }
        )
    
    assert response.status_code == 422


@pytest.mark.anyio
async def test_create_feedback_short_name():
    """Test POST /api/feedback with name too short returns 422."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.post(
            "/api/feedback",
            json={
                "name": "X",
                "email": "test@example.com",
                "rating": 5,
                "comment": "This is a great product! I really enjoyed using it.",
            }
        )
    
    assert response.status_code == 422


@pytest.mark.anyio
async def test_get_feedback_by_id_not_found():
    """Test GET /api/feedback/{id} with bad ID returns 404."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/feedback/00000000-0000-0000-0000-000000000000")
    
    assert response.status_code == 404


@pytest.mark.anyio
async def test_email_masking_in_list():
    """Test that emails are masked in feedback list."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/feedback")
    
    assert response.status_code == 200
    data = response.json()
    
    # Check that emails contain masking pattern
    for item in data["data"]:
        if "@" in item["email"]:
            # Should contain *** for masking
            assert "***@" in item["email"]
