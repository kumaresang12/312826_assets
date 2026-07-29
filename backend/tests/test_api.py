"""
API tests for Loan Management Platform.
"""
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
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "loan-management-platform"


@pytest.mark.anyio
async def test_get_loan_products(client: AsyncClient):
    """Test getting loan products returns list."""
    response = await client.get("/api/products")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 4  # We seed 4 products


@pytest.mark.anyio
async def test_get_product_not_found(client: AsyncClient):
    """Test getting non-existent product returns 404."""
    response = await client.get("/api/products/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_customers(client: AsyncClient):
    """Test getting customers returns paginated list."""
    response = await client.get("/api/customers")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_customer_not_found(client: AsyncClient):
    """Test getting non-existent customer returns 404."""
    response = await client.get("/api/customers/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_applications(client: AsyncClient):
    """Test getting applications returns paginated list."""
    response = await client.get("/api/applications")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_application_not_found(client: AsyncClient):
    """Test getting non-existent application returns 404."""
    response = await client.get("/api/applications/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_application(client: AsyncClient):
    """Test creating a new loan application."""
    # First get a customer
    customers_response = await client.get("/api/customers")
    customers = customers_response.json()["items"]
    assert len(customers) > 0
    customer_id = customers[0]["id"]
    
    # Create application
    response = await client.post("/api/applications", json={
        "customer_id": customer_id,
        "loan_type": "PERSONAL",
        "requested_amount": 100000,
        "tenure_months": 24,
        "purpose": "Test application"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["customer_id"] == customer_id
    assert data["loan_type"] == "PERSONAL"
    assert data["requested_amount"] == 100000
    assert "id" in data
    assert "application_number" in data


@pytest.mark.anyio
async def test_get_loans(client: AsyncClient):
    """Test getting loans returns paginated list."""
    response = await client.get("/api/loans")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_loan_not_found(client: AsyncClient):
    """Test getting non-existent loan returns 404."""
    response = await client.get("/api/loans/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_payments(client: AsyncClient):
    """Test getting payments returns paginated list."""
    response = await client.get("/api/payments")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_dashboard_metrics(client: AsyncClient):
    """Test getting dashboard metrics."""
    response = await client.get("/api/dashboard/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "total_applications" in data
    assert "pending_applications" in data
    assert "total_disbursed_amount" in data


@pytest.mark.anyio
async def test_get_risk_rules(client: AsyncClient):
    """Test getting risk rules."""
    response = await client.get("/api/risk/rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_users(client: AsyncClient):
    """Test getting users list."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting non-existent user returns 404."""
    response = await client.get("/api/users/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_emi_calculator(client: AsyncClient):
    """Test EMI calculator endpoint."""
    response = await client.get("/api/calculator/emi", params={
        "principal": 100000,
        "annual_rate": 12,
        "tenure_months": 12
    })
    assert response.status_code == 200
    data = response.json()
    assert "emi" in data
    assert "total_amount" in data
    assert "total_interest" in data
    assert data["principal"] == 100000


@pytest.mark.anyio
async def test_get_pending_approvals(client: AsyncClient):
    """Test getting pending approvals."""
    response = await client.get("/api/approvals/pending")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_audit_logs(client: AsyncClient):
    """Test getting audit logs."""
    response = await client.get("/api/audit-logs")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_login(client: AsyncClient):
    """Test user login."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@lmp.com",
        "password": "admin123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert "user" in data


@pytest.mark.anyio
async def test_get_collection_report(client: AsyncClient):
    """Test getting collection report."""
    response = await client.get("/api/reports/collections")
    assert response.status_code == 200
    data = response.json()
    assert "total_due" in data
    assert "total_collected" in data


@pytest.mark.anyio
async def test_get_npa_report(client: AsyncClient):
    """Test getting NPA report."""
    response = await client.get("/api/reports/npa")
    assert response.status_code == 200
    data = response.json()
    assert "total_npa_accounts" in data
    assert "total_npa_amount" in data
