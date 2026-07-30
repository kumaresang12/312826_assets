"""Debug test to check route registration."""
import pytest
from httpx import ASGITransport, AsyncClient


def test_fresh_app():
    """Test with a fresh app instance."""
    import importlib
    import sys
    
    # Clear cached modules
    modules_to_clear = [k for k in sys.modules if k.startswith('src')]
    for mod in modules_to_clear:
        del sys.modules[mod]
    
    # Re-import
    from src.main import app
    
    routes = []
    for r in app.routes:
        path = getattr(r, 'path', 'N/A')
        methods = getattr(r, 'methods', None)
        routes.append(f"{methods} {path}")
    
    print(f"\n\n=== Fresh App Routes (from src.main) ===")
    for r in sorted(routes):
        print(f"  {r}")
    
    api_routes = [r for r in routes if '/api' in r]
    print(f"\nAPI routes count: {len(api_routes)}")
    
    # Check specific route
    health_route = [r for r in routes if 'health' in r.lower()]
    print(f"Health routes: {health_route}")
    
    assert len(api_routes) > 0, f"No API routes found!"


def test_direct_router_import():
    """Test the router directly without main.py."""
    from fastapi import FastAPI
    from src.routes.api import router
    
    # Create a new app
    test_app = FastAPI()
    test_app.include_router(router)
    
    routes = []
    for r in test_app.routes:
        path = getattr(r, 'path', 'N/A')
        methods = getattr(r, 'methods', None)
        routes.append(f"{methods} {path}")
    
    print(f"\n\n=== Direct Router Routes ===")
    for r in sorted(routes):
        print(f"  {r}")
    
    assert any('/api/health' in r for r in routes), f"Health route not found: {routes}"


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_fresh_app_request():
    """Test request with fresh app."""
    from fastapi import FastAPI
    from src.routes.api import router
    
    # Create a completely new app
    test_app = FastAPI()
    test_app.include_router(router)
    
    # List routes
    routes = [getattr(r, 'path', 'N/A') for r in test_app.routes]
    print(f"\nTest app routes: {routes}")
    
    transport = ASGITransport(app=test_app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        response = await client.get("/api/health")
        print(f"\nDirect test: status={response.status_code}, body={response.text[:200] if response.text else 'empty'}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"


@pytest.mark.anyio
async def test_main_app_request():
    """Test request using the app from src.main."""
    import sys
    
    # Clear cached modules
    modules_to_clear = [k for k in sys.modules if k.startswith('src')]
    for mod in modules_to_clear:
        del sys.modules[mod]
    
    # Re-import main
    from src.main import app
    
    # List routes
    routes = [getattr(r, 'path', 'N/A') for r in app.routes]
    print(f"\nMain app routes: {routes}")
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        response = await client.get("/api/health")
        print(f"\nMain app test: status={response.status_code}, body={response.text[:200] if response.text else 'empty'}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
