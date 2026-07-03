# Migration Management API

API for managing Angular-to-React migration projects, components, and progress tracking.

## Features

- **Project Management**: Create and track migration projects with phases, budgets, and team assignments
- **Component Tracking**: Manage individual component migrations with status, complexity, and dependencies
- **Team Management**: Organize development teams with skills and capacity tracking
- **Dashboard Analytics**: Real-time statistics on migration progress and team utilization

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t migration-api .
docker run -p 8000:8000 migration-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API docs**: `http://localhost:8000/docs`
- **Alternative docs**: `http://localhost:8000/redoc`

## Project Structure

```
src/
├── main.py              # FastAPI application setup
├── database.py          # In-memory data store
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Projects
- `GET /api/v1/projects` - List projects with filtering and pagination
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Components
- `GET /api/v1/components` - List components with filtering
- `POST /api/v1/components` - Create new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Teams
- `GET /api/v1/teams` - List teams
- `POST /api/v1/teams` - Create new team
- `GET /api/v1/teams/{id}` - Get team details
- `PUT /api/v1/teams/{id}` - Update team
- `DELETE /api/v1/teams/{id}` - Delete team

### Dashboard
- `GET /api/v1/dashboard/stats` - Migration statistics and progress

## Migration Phases

The system tracks projects through these migration phases:
- **Phase 0**: Planning and assessment
- **Phase 1a**: Initial setup and tooling
- **Phase 1b**: Component analysis
- **Phase 2**: Core component migration
- **Phase 3**: Feature completion
- **Phase 4**: Testing and deployment

## Component Status Tracking

Components can be in one of these states:
- `not_started` - Not yet begun
- `in_progress` - Currently being migrated
- `testing` - Under testing/review
- `completed` - Migration finished
- `blocked` - Waiting on dependencies

## Data Storage

This application uses an in-memory data store for simplicity. Data persists only during the application runtime. For production use, consider integrating with a proper database system.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for deployment (default: empty)

## License

MIT License