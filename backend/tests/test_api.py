"""API tests for the Feedback Form Application."""

import pytest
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


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "feedback-api"


@pytest.mark.anyio
async def test_readiness_check(client: AsyncClient):
    """Test readiness endpoint returns 200."""
    response = await client.get("/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"


@pytest.mark.anyio
async def test_liveness_check(client: AsyncClient):
    """Test liveness endpoint returns 200."""
    response = await client.get("/health")
    assert response.status_code == 200


@pytest.mark.anyio
async def test_get_feedback_list(client: AsyncClient):
    """Test getting feedback list returns 200 with list."""
    response = await client.get("/api/v1/feedback")
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert "pagination" in data
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_create_feedback(client: AsyncClient):
    """Test creating feedback returns 201."""
    response = await client.post(
        "/api/v1/feedback",
        json={"rating": 5, "comment": "Great test!"}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["rating"] == 5
    assert data["comment"] == "Great test!"
    assert "id" in data
    assert data["message"] == "Feedback submitted successfully"


@pytest.mark.anyio
async def test_create_feedback_without_comment(client: AsyncClient):
    """Test creating feedback without comment."""
    response = await client.post(
        "/api/v1/feedback",
        json={"rating": 4}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["rating"] == 4
    assert data["comment"] is None


@pytest.mark.anyio
async def test_create_feedback_invalid_rating(client: AsyncClient):
    """Test creating feedback with invalid rating returns 422."""
    response = await client.post(
        "/api/v1/feedback",
        json={"rating": 6, "comment": "Invalid"}
    )
    assert response.status_code == 422


@pytest.mark.anyio
async def test_get_single_feedback(client: AsyncClient):
    """Test getting a single feedback entry."""
    # First create one
    create_response = await client.post(
        "/api/v1/feedback",
        json={"rating": 3, "comment": "Test for single get"}
    )
    created = create_response.json()
    feedback_id = created["id"]
    
    # Then get it
    response = await client.get(f"/api/v1/feedback/{feedback_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == feedback_id
    assert data["rating"] == 3


@pytest.mark.anyio
async def test_get_feedback_not_found(client: AsyncClient):
    """Test getting non-existent feedback returns 404."""
    response = await client.get("/api/v1/feedback/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_delete_feedback(client: AsyncClient):
    """Test deleting feedback."""
    # First create one
    create_response = await client.post(
        "/api/v1/feedback",
        json={"rating": 2, "comment": "To be deleted"}
    )
    created = create_response.json()
    feedback_id = created["id"]
    
    # Delete it
    delete_response = await client.delete(f"/api/v1/feedback/{feedback_id}")
    assert delete_response.status_code == 204
    
    # Verify it's gone
    get_response = await client.get(f"/api/v1/feedback/{feedback_id}")
    assert get_response.status_code == 404


@pytest.mark.anyio
async def test_delete_feedback_not_found(client: AsyncClient):
    """Test deleting non-existent feedback returns 404."""
    response = await client.delete("/api/v1/feedback/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_analytics_summary(client: AsyncClient):
    """Test getting analytics summary."""
    response = await client.get("/api/v1/analytics/summary")
    assert response.status_code == 200
    data = response.json()
    assert "totalSubmissions" in data
    assert "averageRating" in data
    assert "ratingBreakdown" in data
    assert "recentActivity" in data


@pytest.mark.anyio
async def test_analytics_distribution(client: AsyncClient):
    """Test getting rating distribution."""
    response = await client.get("/api/v1/analytics/distribution")
    assert response.status_code == 200
    data = response.json()
    assert "distribution" in data
    assert len(data["distribution"]) == 5  # Ratings 1-5


@pytest.mark.anyio
async def test_analytics_trends(client: AsyncClient):
    """Test getting trends data."""
    response = await client.get("/api/v1/analytics/trends")
    assert response.status_code == 200
    data = response.json()
    assert "period" in data
    assert "data" in data
    assert data["period"] == "day"


@pytest.mark.anyio
async def test_analytics_trends_by_period(client: AsyncClient):
    """Test getting trends data with different periods."""
    for period in ["day", "week", "month"]:
        response = await client.get(f"/api/v1/analytics/trends?period={period}")
        assert response.status_code == 200
        data = response.json()
        assert data["period"] == period


@pytest.mark.anyio
async def test_export_csv(client: AsyncClient):
    """Test CSV export."""
    response = await client.get("/api/v1/export/csv")
    assert response.status_code == 200
    assert response.headers["content-type"] == "text/csv; charset=utf-8"
    assert "attachment" in response.headers["content-disposition"]
    
    # Check CSV content
    content = response.text
    assert "ID,Rating,Comment,Timestamp" in content


@pytest.mark.anyio
async def test_feedback_pagination(client: AsyncClient):
    """Test feedback pagination."""
    response = await client.get("/api/v1/feedback?page=1&limit=5")
    assert response.status_code == 200
    data = response.json()
    assert data["pagination"]["itemsPerPage"] == 5
    assert data["pagination"]["currentPage"] == 1


@pytest.mark.anyio
async def test_feedback_filter_by_rating(client: AsyncClient):
    """Test feedback filtering by rating."""
    response = await client.get("/api/v1/feedback?rating=5")
    assert response.status_code == 200
    data = response.json()
    for feedback in data["data"]:
        assert feedback["rating"] == 5
