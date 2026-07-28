import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
async def test_worklist_api_happy_path() -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        health = await client.get("/api/health")
        assert health.status_code == 200
        assert health.json() == {"status": "ok"}

        worklist = await client.get("/api/v1/worklist")
        assert worklist.status_code == 200
        worklist_body = worklist.json()
        assert worklist_body["total_tasks"] == 15
        assert len(worklist_body["clients"]) == 5

        clients = await client.get("/api/v1/clients")
        assert clients.status_code == 200
        assert isinstance(clients.json(), list)
        assert len(clients.json()) == 5

        profile = await client.get("/api/v1/user/profile")
        assert profile.status_code == 200
        user_id = profile.json()["id"]

        steps = await client.get("/api/v1/steps")
        assert steps.status_code == 200
        step_id = steps.json()[0]["id"]

        created = await client.post(
            "/api/v1/tasks",
            json={
                "step_id": step_id,
                "assigned_user_id": user_id,
                "name": "Review architecture notes",
                "status": "Review",
            },
        )
        assert created.status_code == 201
        task = created.json()
        assert task["name"] == "Review architecture notes"

        patched = await client.patch(f"/api/v1/tasks/{task['id']}/status", json={"status": "Completed"})
        assert patched.status_code == 200
        assert patched.json()["status"] == "Completed"

        missing = await client.get("/api/v1/tasks/not-a-real-id")
        assert missing.status_code == 404
