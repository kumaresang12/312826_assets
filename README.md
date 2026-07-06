# MicroFrontend Dashboard API

FastAPI backend for React MFE application with dashboard, admin panel, and reports functionality.

## Features

- **Project Management**: Create, read, update, delete projects with owner assignment
- **User Management**: Manage users with roles (admin, manager, developer, viewer)
- **Deployment Tracking**: Track deployments across environments (development, staging, production)
- **Dashboard Analytics**: Real-time statistics and success rate metrics
- **In-Memory Storage**: Fast, lightweight data persistence for development and testing

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Projects
- `GET /api/v1/projects` - List projects with filtering, sorting, pagination
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Users
- `GET /api/v1/users` - List users with filtering, sorting, pagination
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Deployments
- `GET /api/v1/deployments` - List deployments with filtering, sorting, pagination
- `POST /api/v1/deployments` - Create new deployment
- `GET /api/v1/deployments/{id}` - Get deployment details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Quick Start

### Using Docker

```bash
# Build and run with Docker
docker build -t microfrontend-dashboard-api .
docker run -p 8000:8000 microfrontend-dashboard-api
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
- **Alternative Documentation**: `http://localhost:8000/redoc`

## Configuration

Environment variables can be set in a `.env` file:

```bash
# Copy example configuration
cp .env.example .env
```

### Available Configuration

- `APP_BASE_PATH`: Base path for the application (default: empty)
- `DEBUG`: Enable debug mode (default: false)
- `CORS_ORIGINS`: Comma-separated list of allowed CORS origins

## Data Model

### User
- Unique email addresses
- Roles: admin, manager, developer, viewer
- Status: active, inactive

### Project
- Unique project names
- Owner assignment (foreign key to User)
- Status: active, completed, archived
- Optional deadline and budget

### Deployment
- Linked to projects
- Environment: development, staging, production
- Status: pending, running, success, failed
- Version tracking and deployment notes

## Sample Data

The application includes sample data that is automatically loaded on startup:

- **5 Users** with different roles and statuses
- **4 Projects** in various states (active, completed, archived)
- **5 Deployments** across different environments with realistic statuses

## Business Rules

- **Email Uniqueness**: User emails must be unique (case-insensitive)
- **Project Name Uniqueness**: Project names must be unique
- **Cascading Deletes**: Deleting a project removes all related deployments
- **User Protection**: Users with active projects cannot be deleted
- **Owner Validation**: Projects must have valid owners from the users table

## Development

### Project Structure

```
src/
├── __init__.py
├── database.py          # In-memory store configuration
├── models.py           # Entity collection definitions
├── schemas.py          # Pydantic request/response models
├── main.py            # FastAPI application and startup
├── routes/
│   ├── __init__.py
│   └── api.py         # API route handlers
└── services/
    ├── __init__.py
    └── core.py        # Business logic and CRUD operations
```

### Adding New Features

1. Update schemas in `src/schemas.py`
2. Add business logic in `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update seed data if needed

The application uses an in-memory dictionary for data storage, making it perfect for development, testing, and demonstration purposes.