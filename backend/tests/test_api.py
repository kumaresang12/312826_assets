"""API tests for the AUD-INR currency converter."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_health_check():
    """Test the health check endpoint returns 200 and healthy status."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/health")
    
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "aud-inr-converter"


@pytest.mark.anyio
async def test_get_rate():
    """Test the rate endpoint returns valid rate data."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/rate")
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert data["data"]["baseCurrency"] == "AUD"
    assert data["data"]["targetCurrency"] == "INR"
    assert isinstance(data["data"]["rate"], (int, float))
    assert data["data"]["rate"] > 0
    assert data["data"]["source"] in ["live", "cached"]


@pytest.mark.anyio
async def test_convert_aud_to_inr():
    """Test converting AUD to INR."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/convert",
            json={"amount": 100, "from": "AUD", "to": "INR"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["originalAmount"] == 100
    assert data["data"]["convertedAmount"] > 0
    assert data["data"]["from"] == "AUD"
    assert data["data"]["to"] == "INR"


@pytest.mark.anyio
async def test_convert_inr_to_aud():
    """Test converting INR to AUD."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/convert",
            json={"amount": 5000, "from": "INR", "to": "AUD"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["originalAmount"] == 5000
    assert data["data"]["convertedAmount"] > 0
    assert data["data"]["from"] == "INR"
    assert data["data"]["to"] == "AUD"


@pytest.mark.anyio
async def test_convert_same_currency():
    """Test converting same currency returns same amount."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/convert",
            json={"amount": 100, "from": "AUD", "to": "AUD"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["originalAmount"] == 100
    assert data["data"]["convertedAmount"] == 100


@pytest.mark.anyio
async def test_convert_invalid_amount():
    """Test converting with invalid amount returns error."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/convert",
            json={"amount": -100, "from": "AUD", "to": "INR"}
        )
    
    assert response.status_code == 422  # Validation error


@pytest.mark.anyio
async def test_convert_amount_too_large():
    """Test converting with amount exceeding maximum returns error."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/convert",
            json={"amount": 10000000000, "from": "AUD", "to": "INR"}
        )
    
    assert response.status_code == 422  # Validation error
