# Migration Management API

API for managing Angular to React migration projects, components, and test cases.

## Features

- **Migration Projects**: Create and manage Angular to React migration projects with progress tracking
- **Components**: Track individual component migrations with complexity ratings and time estimates
- **Test Cases**: Manage test cases for migrated components with different test types (unit, integration, e2e)
- **Dashboard**: Get comprehensive statistics and progress metrics
- **In-Memory Storage**: Fast development with no database setup required

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the server**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000
   - Interactive docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Docker Deployment

1. **Build the image**:
   ```bash
   docker build -t migration-api .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8000:8000 migration-api
   ```

## API Overview

### Migration Projects
- `GET /api/v1/migration-projects` - List projects with filtering and pagination
- `POST /api/v1/migration-projects` - Create new project
- `GET /api/v1/migration-projects/{id}` - Get project details
- `PUT /api/v1/migration-projects/{id}` - Update project
- `DELETE /api/v1/migration-projects/{id}` - Delete project (cascades to components and tests)

### Components
- `GET /api/v1/components` - List components with filtering
- `POST /api/v1/components` - Create new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component (cascades to tests)

### Test Cases
- `GET /api/v1/test-cases` - List test cases with filtering
- `POST /api/v1/test-cases` - Create new test case
- `GET /api/v1/test-cases/{id}` - Get test case details
- `PUT /api/v1/test-cases/{id}` - Update test case
- `DELETE /api/v1/test-cases/{id}` - Delete test case

### Dashboard
- `GET /api/v1/dashboard/stats` - Get comprehensive project statistics

## Key Features

### Progress Tracking
- Project progress calculated as percentage of completed components
- Component test coverage based on passed test cases
- Automatic progress recalculation on status changes

### Filtering & Search
- Search by name across all entities
- Filter by status, complexity, test type
- Pagination support with configurable page sizes

### Data Relationships
- Projects contain multiple components
- Components belong to projects and contain test cases
- Cascade deletion maintains data integrity

### Sample Data
The API starts with realistic sample data including:
- E-commerce platform migration project
- Admin dashboard overhaul project
- Mobile app migration project
- Associated components and test cases

## Configuration

Create a `.env` file for custom configuration:
```bash
# Optional: Set base path for reverse proxy deployments
APP_BASE_PATH=/api
```

## Development

The application uses:
- **FastAPI** for the REST API framework
- **Pydantic v2** for request/response validation
- **In-memory storage** for fast development (no database required)
- **Automatic documentation** via OpenAPI/Swagger

### Project Structure
```
├── src/
│   ├── main.py          # FastAPI application and static file serving
│   ├── database.py      # In-memory store management
│   ├── models.py        # Store collection keys
│   ├── schemas.py       # Pydantic request/response models
│   ├── routes/
│   │   └── api.py       # API route handlers
│   └── services/
│       └── core.py      # Business logic and CRUD operations
├── app.py               # Uvicorn entry point
├── requirements.txt     # Python dependencies
├── Dockerfile          # Container configuration
└── README.md           # This file
```

## API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json