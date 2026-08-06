"""API tests for Loan Management Platform."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns healthy status."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["version"] == "1.0.0"


@pytest.mark.anyio
async def test_get_loan_types(client: AsyncClient):
    """Test getting loan types."""
    response = await client.get("/api/loan-types")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 4
    loan_types = [lt["type"] for lt in data]
    assert "PERSONAL" in loan_types
    assert "HOME" in loan_types
    assert "AUTO" in loan_types
    assert "SME" in loan_types


@pytest.mark.anyio
async def test_get_document_categories(client: AsyncClient):
    """Test getting document categories."""
    response = await client.get("/api/document-categories")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 5


@pytest.mark.anyio
async def test_get_application_statuses(client: AsyncClient):
    """Test getting application statuses."""
    response = await client.get("/api/application-statuses")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 10


@pytest.mark.anyio
async def test_list_applications(client: AsyncClient):
    """Test listing applications returns seeded data."""
    response = await client.get("/api/applications")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1


@pytest.mark.anyio
async def test_list_officers(client: AsyncClient):
    """Test listing officers returns seeded data."""
    response = await client.get("/api/officers")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1


@pytest.mark.anyio
async def test_create_customer(client: AsyncClient):
    """Test creating a new customer."""
    response = await client.post("/api/customers", json={
        "email": "test.user@example.com",
        "phone": "+19876543210",
        "first_name": "Test",
        "last_name": "User",
        "password": "TestPass123!"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test.user@example.com"
    assert data["first_name"] == "Test"
    assert "id" in data


@pytest.mark.anyio
async def test_create_customer_duplicate_email(client: AsyncClient):
    """Test creating customer with duplicate email fails."""
    # First create
    await client.post("/api/customers", json={
        "email": "duplicate@example.com",
        "phone": "+11111111111",
        "first_name": "First",
        "last_name": "User",
        "password": "TestPass123!"
    })
    
    # Second create with same email
    response = await client.post("/api/customers", json={
        "email": "duplicate@example.com",
        "phone": "+12222222222",
        "first_name": "Second",
        "last_name": "User",
        "password": "TestPass123!"
    })
    assert response.status_code == 400


@pytest.mark.anyio
async def test_get_customer_not_found(client: AsyncClient):
    """Test getting non-existent customer returns 404."""
    response = await client.get("/api/customers/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_and_get_application(client: AsyncClient):
    """Test creating and retrieving an application."""
    # First create a customer
    customer_response = await client.post("/api/customers", json={
        "email": "app.test@example.com",
        "phone": "+13333333333",
        "first_name": "App",
        "last_name": "Tester",
        "password": "TestPass123!"
    })
    customer = customer_response.json()
    
    # Create application
    app_response = await client.post("/api/applications", json={
        "customer_id": customer["id"],
        "loan_type": "PERSONAL",
        "requested_amount": 15000,
        "requested_tenure_months": 36
    })
    assert app_response.status_code == 201
    app_data = app_response.json()
    assert app_data["loan_type"] == "PERSONAL"
    assert app_data["status"] == "DRAFT"
    
    # Get application detail
    detail_response = await client.get(f"/api/applications/{app_data['id']}")
    assert detail_response.status_code == 200
    detail = detail_response.json()
    assert detail["id"] == app_data["id"]
    assert detail["customer"]["email"] == "app.test@example.com"


@pytest.mark.anyio
async def test_submit_application(client: AsyncClient):
    """Test submitting a draft application."""
    # Create customer
    customer_response = await client.post("/api/customers", json={
        "email": "submit.test@example.com",
        "phone": "+14444444444",
        "first_name": "Submit",
        "last_name": "Tester",
        "password": "TestPass123!"
    })
    customer = customer_response.json()
    
    # Create application
    app_response = await client.post("/api/applications", json={
        "customer_id": customer["id"],
        "loan_type": "AUTO",
        "requested_amount": 25000,
        "requested_tenure_months": 48
    })
    app_data = app_response.json()
    
    # Submit application
    submit_response = await client.post(f"/api/applications/{app_data['id']}/submit")
    assert submit_response.status_code == 200
    submitted = submit_response.json()
    assert submitted["status"] == "SUBMITTED"
    assert submitted["submitted_at"] is not None


@pytest.mark.anyio
async def test_loan_calculator(client: AsyncClient):
    """Test loan calculator."""
    response = await client.post("/api/loan-calculator", json={
        "loan_type": "PERSONAL",
        "amount": 10000,
        "tenure_months": 24
    })
    assert response.status_code == 200
    data = response.json()
    assert data["loan_type"] == "PERSONAL"
    assert float(data["emi_amount"]) > 0
    assert float(data["total_interest"]) > 0
    assert float(data["total_repayment"]) > float(data["amount"])


@pytest.mark.anyio
async def test_get_application_not_found(client: AsyncClient):
    """Test getting non-existent application returns 404."""
    response = await client.get("/api/applications/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_draft_application(client: AsyncClient):
    """Test updating a draft application."""
    # Create customer
    customer_response = await client.post("/api/customers", json={
        "email": "update.test@example.com",
        "phone": "+15555555555",
        "first_name": "Update",
        "last_name": "Tester",
        "password": "TestPass123!"
    })
    customer = customer_response.json()
    
    # Create application
    app_response = await client.post("/api/applications", json={
        "customer_id": customer["id"],
        "loan_type": "PERSONAL",
        "requested_amount": 10000,
        "requested_tenure_months": 24
    })
    app_data = app_response.json()
    
    # Update application
    update_response = await client.patch(f"/api/applications/{app_data['id']}", json={
        "requested_amount": 15000,
        "purpose": "Home renovation"
    })
    assert update_response.status_code == 200
    updated = update_response.json()
    assert float(updated["requested_amount"]) == 15000
    assert updated["purpose"] == "Home renovation"


@pytest.mark.anyio
async def test_officer_dashboard(client: AsyncClient):
    """Test getting officer dashboard."""
    # Get officers
    officers_response = await client.get("/api/officers")
    officers = officers_response.json()
    
    if officers:
        officer_id = officers[0]["id"]
        response = await client.get(f"/api/officers/{officer_id}/dashboard")
        assert response.status_code == 200
        data = response.json()
        assert "pending_applications" in data
        assert "approved_count" in data


@pytest.mark.anyio
async def test_add_note_to_application(client: AsyncClient):
    """Test adding note to application."""
    # Get existing applications
    apps_response = await client.get("/api/applications")
    apps = apps_response.json()
    
    if apps:
        app_id = apps[0]["id"]
        
        # Add note
        note_response = await client.post(f"/api/applications/{app_id}/notes", json={
            "application_id": app_id,
            "content": "Test note content",
            "created_by": "test-officer"
        })
        assert note_response.status_code == 201
        note = note_response.json()
        assert note["content"] == "Test note content"
        
        # Get notes
        notes_response = await client.get(f"/api/applications/{app_id}/notes")
        assert notes_response.status_code == 200
        notes = notes_response.json()
        assert len(notes) >= 1
