# Angular Migration Management API

A FastAPI-based REST API for managing React to Angular migration projects, components, and team coordination.

## Features

- **Project Management**: Create and track migration projects with budgets, timelines, and progress
- **Component Tracking**: Manage individual components being migrated with priorities and assignments
- **Team Coordination**: Manage team members with roles, skills, and workload tracking
- **Progress Monitoring**: Automatic calculation of project progress and component completion rates

## Quick Start

### Prerequisites

- Python 3.11 or higher
- Docker (optional)

### Local Development

1. **Clone and setup**:
```bash
git clone <repository-url>
cd angular-migration-api
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

2. **Run the application**:
```bash
python app.py
```

3. **Access the API**:
- API Documentation: http://localhost:8000/docs
- Health Check: http://localhost:8000/api/v1/health
- Alternative Docs: http://localhost:8000/redoc

### Docker Deployment

1. **Build and run**:
```bash
docker build -t angular-migration-api .
docker run -p 8000:8000 angular-migration-api
```

## API Overview

### Core Entities

- **Projects**: Migration projects with budgets, timelines, and status tracking
- **Components**: Individual code components being migrated from React to Angular
- **Team Members**: Developers, architects, PMs, and QA engineers working on migrations

### Key Endpoints

- `GET /api/v1/projects` - List projects with filtering and pagination
- `POST /api/v1/projects` - Create new migration project
- `GET /api/v1/components` - List components with filtering
- `GET /api/v1/projects/{id}/components` - Get components for specific project
- `GET /api/v1/team-members` - List team members with role filtering

### Sample Data

The application includes realistic sample data:
- **Projects**: E-commerce platform migration, Admin dashboard conversion, Mobile app integration
- **Team Members**: Architects, engineers, project managers, and QA specialists
- **Components**: UI components, services, utilities, and page migrations

### Query Parameters

Most list endpoints support:
- **Filtering**: Filter by status, priority, role, etc.
- **Search**: Text search across names and descriptions
- **Pagination**: `page` and `page_size` parameters

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **In-Memory Storage**: Simple dict-based storage for development and testing
- **Pydantic**: Data validation and serialization
- **CORS Enabled**: Ready for frontend integration

## Data Model

### Projects
- Tracks migration projects with budgets, timelines, and progress
- Links to project managers and calculates completion percentages
- Supports priority levels: low, medium, high, critical

### Components
- Individual code units being migrated (UI components, services, pages, etc.)
- Priority ranking (1=high, 2=medium, 3=low) for work prioritization
- Status tracking: not_started → in_progress → testing → completed
- Links to projects and assignees with time estimates

### Team Members
- Developers, architects, PMs, QA engineers
- Skill tracking and hourly rate management
- Automatic workload calculation based on assigned components

## Development

### Adding New Features

1. **Update schemas** in `src/schemas.py` for request/response models
2. **Add business logic** in `src/services/core.py` 
3. **Create API routes** in `src/routes/api.py`
4. **Update sample data** in the `seed_data()` function

### Data Storage

The application uses in-memory storage via Python dictionaries. Data is lost when the application restarts, making it perfect for development and testing.

For production use, replace the storage layer in `src/database.py` and `src/services/core.py` with a real database.

## License

MIT License - see LICENSE file for details.