"""Debug routes test."""

from src.main import app

print("Registered routes:")
for route in app.routes:
    print(f"  {route.path} -> {getattr(route, 'methods', 'N/A')}")
