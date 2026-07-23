from src.main import app

# Print all registered routes
for route in app.routes:
    print(f"{route.path} - {getattr(route, 'methods', 'N/A')}")
