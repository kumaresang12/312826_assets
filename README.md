# Angular to React Migration Management API

A FastAPI-based REST API for managing Angular to React migration projects, tracking migration phases, components, and overall progress.

## Features

- **Migration Project Management**: Create, read, update, and delete migration projects with budgets, timelines, and team assignments
- **Phase Tracking**: Organize migration work into sequential phases with progress monitoring
- **Component Inventory**: Track individual Angular components through the migration process
- **Progress Analytics**: Dashboard statistics and progress calculations across projects
- **Status Management**: Track status transitions from planning through completion
- **Complexity Assessment**: Categorize components by migration complexity (low, medium, high)

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t migration-api .
docker run -p 8000:8000 migration-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

- **API Documentation**: `http://localhost:8000/docs`
- **Alternative Docs**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Overview

### Migration Projects
- `GET /api/v1/migration-projects` - List projects with filtering and pagination
- `POST /api/v1/migration-projects` - Create new migration project  
- `GET /api/v1/migration-projects/{id}` - Get project details with progress
- `PUT /api/v1/migration-projects/{id}` - Update project information
- `DELETE /api/v1/migration-projects/{id}` - Delete project and cascade to phases/components

### Migration Phases  
- `GET /api/v1/migration-phases?project_id={id}` - List phases for a project
- `POST /api/v1/migration-phases` - Create new phase within a project
- `PUT /api/v1/migration-phases/{id}` - Update phase details and status

### Components
- `GET /api/v1/components` - List components with multi-filter support
- `POST /api/v1/components` - Add component to migration tracking
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component status and details  
- `DELETE /api/v1/components/{id}` - Remove component from tracking

### Dashboard Analytics
- `GET /api/v1/dashboard/stats` - Get migration statistics and progress metrics

## Data Model

### MigrationProject
- Project metadata, budget, team size, and target dates
- Auto-calculated progress percentage based on component completion
- Status: `planning`, `in_progress`, `completed`, `on_hold`

### MigrationPhase  
- Sequential phases within a project (phase_number must be unique per project)
- Date ranges and progress tracking
- Status: `not_started`, `in_progress`, `completed`, `blocked`

### Component
- Individual Angular artifacts being migrated (components, services, pipes, directives, modules)
- Complexity assessment and effort estimation
- Path mapping from Angular to React structure
- Status: `not_started`, `in_progress`, `completed`, `testing`, `blocked`

## Business Rules

- Target completion dates must be in the future
- Phase end dates must be >= start dates  
- Phase numbers must be unique and sequential within a project
- Components can only be assigned to phases within the same project
- Projects auto-complete when all components reach 'completed' status
- Cannot delete projects with 'in_progress' status
- Progress percentages calculated in real-time based on component completion rates

## Sample Data

The application includes realistic seed data:
- E-Commerce platform migration project (in progress)
- Admin dashboard modernization project (planning phase)  
- Customer portal upgrade (completed)
- Various Angular components, services, and modules with different complexity levels

## Configuration

Create a `.env` file based on `.env.example`:

```env
APP_BASE_PATH=""
API_TITLE="Angular to React Migration Management API"
PORT=8000
```

## Architecture

- **FastAPI** web framework with automatic OpenAPI documentation
- **Pydantic** models for request/response validation  
- **In-memory storage** using Python dictionaries (no external database required)
- **UUID-based** record identification
- **Comprehensive error handling** with proper HTTP status codes
- **CORS enabled** for frontend integration

## Development

The API uses an in-memory data store that persists for the application lifetime. Data is automatically seeded on startup with realistic sample records.

For production deployment, consider:
- Adding persistent database storage
- Implementing authentication and authorization
- Adding request rate limiting  
- Configuring proper logging and monitoring
- Setting up CI/CD pipelines

## License

MIT License - see LICENSE file for details.