import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.mark.anyio
async def test_health_user_clients_and_chats() -> None:
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        health = await client.get("/api/health")
        assert health.status_code == 200
        assert health.json() == {"status": "ok"}

        user = await client.get("/api/user")
        assert user.status_code == 200
        assert user.json()["name"] == "Matthew Hogger"

        clients = await client.get("/api/clients")
        assert clients.status_code == 200
        assert len(clients.json()["clients"]) == 5

        chats = await client.get("/api/chats")
        assert chats.status_code == 200
        assert len(chats.json()["items"]) >= 2


@pytest.mark.anyio
async def test_tasks_search_pagination_and_completion() -> None:
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        tasks = await client.get("/api/tasks", params={"page": 1, "pageSize": 10})
        assert tasks.status_code == 200
        body = tasks.json()
        assert len(body["items"]) == 10
        assert body["pagination"]["totalItems"] == 15
        assert body["pagination"]["startItem"] == 1
        assert body["pagination"]["endItem"] == 10

        search = await client.get("/api/tasks", params={"search": "northstar", "pageSize": 10})
        assert search.status_code == 200
        assert search.json()["pagination"]["totalItems"] == 3

        filtered = await client.get("/api/tasks", params={"clients": ["Blue Wave"], "pageSize": 10})
        assert filtered.status_code == 200
        assert filtered.json()["pagination"]["totalItems"] == 5

        completed = await client.patch("/api/tasks/task-001/complete")
        assert completed.status_code == 200
        assert completed.json()["status"] == "Completed"
        assert completed.json()["canMarkCompleted"] is False

        completed_again = await client.patch("/api/tasks/task-001/complete")
        assert completed_again.status_code == 200
        assert completed_again.json()["status"] == "Completed"

        missing = await client.patch("/api/tasks/not-a-task/complete")
        assert missing.status_code == 404


@pytest.mark.anyio
async def test_grouped_tasks() -> None:
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        grouped = await client.get("/api/tasks/grouped", params={"page": 1, "pageSize": 5})
        assert grouped.status_code == 200
        body = grouped.json()
        assert body["summary"]["totalTasks"] == 15
        assert body["summary"]["totalClients"] == 5
        assert len(body["clients"]) == 5
        assert body["clients"][0]["client"] == "Blue Wave"
        assert body["clients"][0]["projectCount"] == 2


@pytest.mark.anyio
async def test_create_chat_and_prompt_validation() -> None:
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        created = await client.post("/api/chats", json={"prompt": "Identify next best action"})
        assert created.status_code == 201
        body = created.json()
        assert body["id"].startswith("chat-")
        assert body["prompt"] == "Identify next best action"

        blank = await client.post("/api/chats", json={"prompt": "   "})
        assert blank.status_code == 422
        assert blank.json()["detail"] == "Prompt is required"


@pytest.mark.anyio
async def test_unknown_api_route_returns_404() -> None:
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/not-found")
        assert response.status_code == 404
