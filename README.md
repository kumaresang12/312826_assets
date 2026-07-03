# Angular to React Migration Tracker API

A FastAPI-based REST API for tracking and managing Angular to React migration progress across phases, components, and team activities.

## Features

- **Phase Management**: Track migration phases with timelines and completion metrics
- **Component Tracking**: Manage individual components with status, priority, and assignments
- **Team Management**: Handle team members, roles, and workload distribution
- **Dashboard Analytics**: Get comprehensive stats on migration progress
- **Full CRUD Operations**: Create, read, update, and delete all entities
- **Advanced Filtering**: Search, filter, sort, and paginate component lists
- **In-Memory Storage**: No database required - uses efficient in-memory data store

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Phases
- `GET /api/v1/phases` - List all phases (with optional status filter)
- `POST /api/v1/phases` - Create new phase
- `GET /api/v1/phases/{id}` - Get phase details
- `PUT /api/v1/phases/{id}` - Update phase
- `DELETE /api/v1/phases/{id}` - Delete phase

### Components
- `GET /api/v1/components` - List components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Team Members
- `GET /api/v1/team-members` - List team members (with role/status filters)
- `POST /api/v1/team-members` - Create new team member
- `GET /api/v1/team-members/{id}` - Get team member details
- `PUT /api/v1/team-members/{id}` - Update team member
- `DELETE /api/v1/team-members/{id}` - Delete team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get comprehensive migration statistics

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t migration-tracker .
docker run -p 8000:8000 migration-tracker
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc

## Data Models

### Phase
- **name**: Phase name (max 100 chars)
- **description**: Detailed description (max 500 chars)  
- **start_week/end_week**: Timeline in weeks
- **target_components**: Expected number of components
- **status**: not_started | in_progress | completed | on_hold
- **completion_percentage**: Auto-calculated based on component completion

### Component  
- **name**: Component name (max 200 chars)
- **type**: component | service | module | directive | pipe
- **phase_id**: Reference to parent phase
- **assigned_to**: Reference to team member (optional)
- **priority**: low | medium | high | critical
- **status**: pending | in_progress | testing | completed | blocked
- **estimated_hours/actual_hours**: Time tracking
- **completion_percentage**: Progress (0-100)
- **notes**: Additional details (max 2000 chars)

### Team Member
- **name**: Member name (max 100 chars)
- **email**: Unique email address
- **role**: architect | developer | tester | designer | pm | scrum_master
- **status**: active | inactive | on_leave
- **skills**: Array of skill tags
- **hourly_rate**: Optional billing rate
- **assigned_components**: Auto-calculated workload count

## Sample Data

The API comes pre-populated with realistic sample data including:
- 4 migration phases (Foundation, Component Library, Feature Modules, Integration)
- 5 team members with different roles and skills
- 7 components in various states of completion
- Proper relationships and completion calculations

## Business Rules

- Phase weeks must be sequential (end_week >= start_week)
- Only active team members can be assigned to components
- Component completion percentage auto-updates when status changes to completed
- Phase completion percentage is calculated from related component statuses
- Deleting phases cascade-deletes all related components
- Deleting team members unassigns their components
- Email addresses must be unique across team members

## Environment Variables

- `APP_BASE_PATH`: Base path for deployment behind reverse proxy (optional)
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI docs
- **Pydantic v2**: Data validation and serialization
- **In-Memory Store**: Efficient dict-based storage with no external dependencies
- **Modular Design**: Clean separation of routes, schemas, services, and data layers
- **Docker Ready**: Production-ready containerization
- **Static File Serving**: Built-in support for React SPA hosting

## Development

The codebase follows FastAPI best practices:
- Dependency injection for data store access
- Comprehensive input validation with Pydantic
- Proper HTTP status codes and error handling
- OpenAPI 3.0 specification compliance
- Type hints throughout
- Modular project structure

## License

MIT License - feel free to use in your own projects!