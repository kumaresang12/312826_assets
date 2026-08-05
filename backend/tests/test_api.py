"""API tests for Library Management System."""

import pytest
from httpx import AsyncClient, ASGITransport
from datetime import date

from src.main import app
from src.services import core


@pytest.fixture
def admin_token():
    """Get admin user token."""
    admin = core.get_user_by_email("admin@library.com")
    return admin.id if admin else None


@pytest.fixture
def librarian_token():
    """Get librarian user token."""
    librarian = core.get_user_by_email("sarah.johnson@library.com")
    return librarian.id if librarian else None


@pytest.fixture
def member_token():
    """Get member user token."""
    member_user = core.get_user_by_email("john.smith@email.com")
    return member_user.id if member_user else None


@pytest.mark.anyio
async def test_health_check():
    """Test health endpoint returns 200."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data


@pytest.mark.anyio
async def test_login_success():
    """Test successful login."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/api/auth/login", json={
            "email": "admin@library.com",
            "password": "Admin123!"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == "admin@library.com"
        assert data["user"]["role"] == "ADMIN"


@pytest.mark.anyio
async def test_login_invalid_password():
    """Test login with wrong password."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/api/auth/login", json={
            "email": "admin@library.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401


@pytest.mark.anyio
async def test_list_users_admin(admin_token):
    """Test admin can list users."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/users",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


@pytest.mark.anyio
async def test_list_users_unauthorized():
    """Test unauthorized access to users list."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/users")
        assert response.status_code == 401


@pytest.mark.anyio
async def test_list_users_member_forbidden(member_token):
    """Test member cannot list users."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/users",
            headers={"Authorization": f"Bearer {member_token}"}
        )
        assert response.status_code == 403


@pytest.mark.anyio
async def test_get_user_not_found(admin_token):
    """Test getting non-existent user."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/users/non-existent-id",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 404


@pytest.mark.anyio
async def test_list_books():
    """Test listing books (public endpoint)."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/books")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Verify book structure
        book = data[0]
        assert "id" in book
        assert "isbn" in book
        assert "title" in book
        assert "author" in book


@pytest.mark.anyio
async def test_search_books():
    """Test book search."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/books/search?q=1984")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Should find "1984" by George Orwell
        assert any("1984" in book["title"] for book in data)


@pytest.mark.anyio
async def test_get_book_not_found():
    """Test getting non-existent book."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/books/non-existent-id")
        assert response.status_code == 404


@pytest.mark.anyio
async def test_create_book_librarian(librarian_token):
    """Test librarian can create book."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/books",
            headers={"Authorization": f"Bearer {librarian_token}"},
            json={
                "isbn": "9780000000001",
                "title": "Test Book",
                "author": "Test Author",
                "publisher": "Test Publisher",
                "publication_year": 2024,
                "category": "Test",
                "total_copies": 3
            }
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "Test Book"
        assert data["available_copies"] == 3


@pytest.mark.anyio
async def test_create_book_member_forbidden(member_token):
    """Test member cannot create book."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/books",
            headers={"Authorization": f"Bearer {member_token}"},
            json={
                "isbn": "9780000000002",
                "title": "Test Book 2",
                "author": "Test Author",
                "total_copies": 1
            }
        )
        assert response.status_code == 403


@pytest.mark.anyio
async def test_list_members_librarian(librarian_token):
    """Test librarian can list members."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/members",
            headers={"Authorization": f"Bearer {librarian_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


@pytest.mark.anyio
async def test_staff_metrics_admin(admin_token):
    """Test admin can view staff metrics."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/dashboard/staff-metrics",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "total_issued_today" in data
        assert "total_returned_today" in data


@pytest.mark.anyio
async def test_staff_metrics_librarian_forbidden(librarian_token):
    """Test librarian cannot view staff metrics."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/dashboard/staff-metrics",
            headers={"Authorization": f"Bearer {librarian_token}"}
        )
        assert response.status_code == 403


@pytest.mark.anyio
async def test_operational_summary_admin(admin_token):
    """Test admin can view operational summary."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/dashboard/operational-summary",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "total_active_members" in data
        assert "total_books" in data
        assert "books_on_loan" in data


@pytest.mark.anyio
async def test_generate_report_admin(admin_token):
    """Test admin can generate staff report."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        today = date.today()
        response = await client.post(
            "/api/reports/staff-activity",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "start_date": str(today.replace(day=1)),
                "end_date": str(today),
                "metric_type": "both",
                "grouping": "daily"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert "summary" in data
        assert "rows" in data
        assert "generated_at" in data


@pytest.mark.anyio
async def test_get_categories():
    """Test getting book categories."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/categories")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert "Fiction" in data


@pytest.mark.anyio
async def test_lending_operations(librarian_token):
    """Test issue and return book flow."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Get a member
        members_response = await client.get(
            "/api/members",
            headers={"Authorization": f"Bearer {librarian_token}"}
        )
        members = members_response.json()
        member_id = members[0]["id"]
        
        # Get an available book
        books_response = await client.get("/api/books?available_only=true")
        books = books_response.json()
        available_book = next((b for b in books if b["available_copies"] > 0), None)
        
        if available_book:
            book_id = available_book["id"]
            initial_available = available_book["available_copies"]
            
            # Issue the book
            issue_response = await client.post(
                "/api/lending/issue",
                headers={"Authorization": f"Bearer {librarian_token}"},
                json={
                    "member_id": member_id,
                    "book_id": book_id,
                    "due_days": 14
                }
            )
            assert issue_response.status_code == 201
            transaction = issue_response.json()
            assert transaction["status"] == "ISSUED"
            
            # Verify book availability decreased
            book_response = await client.get(f"/api/books/{book_id}")
            updated_book = book_response.json()
            assert updated_book["available_copies"] == initial_available - 1
            
            # Return the book
            return_response = await client.post(
                "/api/lending/return",
                headers={"Authorization": f"Bearer {librarian_token}"},
                json={
                    "transaction_id": transaction["id"]
                }
            )
            assert return_response.status_code == 200
            returned = return_response.json()
            assert returned["status"] == "RETURNED"
            
            # Verify book availability restored
            book_response2 = await client.get(f"/api/books/{book_id}")
            restored_book = book_response2.json()
            assert restored_book["available_copies"] == initial_available
