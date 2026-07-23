import pytest
from src.main import app

def test_routes_registered():
    """Debug: list all registered routes."""
    routes = []
    for route in app.routes:
        path = getattr(route, 'path', str(route))
        methods = getattr(route, 'methods', None)
        routes.append((path, methods))
    
    # Print routes for debugging
    for path, methods in sorted(routes):
        print(f"{path} - {methods}")
    
    # Check that student routes exist
    student_routes = [r for r, _ in routes if '/students' in r]
    print(f"\nStudent routes: {student_routes}")
    assert len(student_routes) > 0, "No student routes registered!"
