# Vue to React Migration Tracker API

API for tracking Vue to React component migration progress, patterns library, and developer resources.

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t vue-react-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 vue-react-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Patterns
- `GET /api/v1/patterns` - List all patterns (with filtering and pagination)
- `POST /api/v1/patterns` - Create a new pattern
- `GET /api/v1/patterns/{id}` - Get pattern by ID
- `PUT /api/v1/patterns/{id}` - Update pattern
- `DELETE /api/v1/patterns/{id}` - Delete pattern

### Developers
- `GET /api/v1/developers` - List all developers (with filtering and pagination)
- `POST /api/v1/developers` - Create a new developer
- `GET /api/v1/developers/{id}` - Get developer by ID
- `PUT /api/v1/developers/{id}` - Update developer
- `DELETE /api/v1/developers/{id}` - Delete developer

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `migration_status` - Filter by status (pending, in_progress, review, completed)
- `complexity` - Filter by complexity (low, medium, high)
- `assigned_to` - Filter by assigned developer UUID
- `sort_by` - Sort field (name, complexity, migration_status, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Patterns List
- `search` - Search by pattern name or description
- `category` - Filter by category (hooks, components, state, routing, forms, utilities)
- `sort_by` - Sort field (name, category, usage_count, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Developers List
- `search` - Search by developer name or email
- `skill_level` - Filter by skill level (junior, mid, senior)
- `page` - Page number
- `page_size` - Items per page

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)