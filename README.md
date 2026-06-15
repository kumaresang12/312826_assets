# Migration Management Platform API

API for managing Angular to React migration waves, components, applications, testing, and team training.

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

Or using uvicorn directly:
```bash
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t migration-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-platform
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Dashboard
- `GET /api/v1/health` - Health check
- `GET /api/v1/dashboard/summary` - Migration dashboard summary
- `GET /api/v1/dashboard/velocity` - Migration velocity over time

### Waves
- `GET /api/v1/waves` - List migration waves
- `POST /api/v1/waves` - Create wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update wave
- `DELETE /api/v1/waves/{wave_id}` - Delete wave

### Applications
- `GET /api/v1/applications` - List applications
- `POST /api/v1/applications` - Create application
- `GET /api/v1/applications/{id}` - Get application
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application

### Components
- `GET /api/v1/components` - List components
- `POST /api/v1/components` - Create component
- `GET /api/v1/components/{id}` - Get component
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component
- `POST /api/v1/components/{id}/migrate` - Start migration

### Feature Flags
- `GET /api/v1/feature-flags` - List flags
- `POST /api/v1/feature-flags` - Create flag
- `GET /api/v1/feature-flags/{id}` - Get flag
- `PUT /api/v1/feature-flags/{id}` - Update flag
- `DELETE /api/v1/feature-flags/{id}` - Delete flag
- `PATCH /api/v1/feature-flags/{id}/rollout` - Update rollout percentage

### Test Suites & Runs
- `GET /api/v1/test-suites` - List test suites
- `POST /api/v1/test-suites` - Create suite
- `GET /api/v1/test-suites/{id}` - Get suite
- `PUT /api/v1/test-suites/{id}` - Update suite
- `DELETE /api/v1/test-suites/{id}` - Delete suite
- `POST /api/v1/test-suites/{id}/run` - Run tests
- `GET /api/v1/test-runs` - List test runs
- `GET /api/v1/test-runs/{id}` - Get test run

### Dependencies
- `GET /api/v1/dependencies` - List dependencies
- `POST /api/v1/dependencies` - Create dependency
- `GET /api/v1/dependencies/{id}` - Get dependency
- `PUT /api/v1/dependencies/{id}` - Update dependency
- `DELETE /api/v1/dependencies/{id}` - Delete dependency

### Team Members
- `GET /api/v1/team-members` - List members
- `POST /api/v1/team-members` - Create member
- `GET /api/v1/team-members/{id}` - Get member
- `PUT /api/v1/team-members/{id}` - Update member
- `DELETE /api/v1/team-members/{id}` - Delete member

### Training
- `GET /api/v1/training-modules` - List modules
- `POST /api/v1/training-modules` - Create module
- `GET /api/v1/training-modules/{id}` - Get module
- `PUT /api/v1/training-modules/{id}` - Update module
- `DELETE /api/v1/training-modules/{id}` - Delete module
- `GET /api/v1/training-progress` - List progress records
- `POST /api/v1/training-progress` - Enroll in module
- `GET /api/v1/training-progress/{id}` - Get progress
- `PUT /api/v1/training-progress/{id}` - Update progress

### Quality Gates & Checks
- `GET /api/v1/quality-gates` - List gates
- `POST /api/v1/quality-gates` - Create gate
- `GET /api/v1/quality-gates/{id}` - Get gate
- `PUT /api/v1/quality-gates/{id}` - Update gate
- `DELETE /api/v1/quality-gates/{id}` - Delete gate
- `GET /api/v1/quality-checks` - List checks
- `POST /api/v1/quality-checks` - Run check
- `GET /api/v1/quality-checks/{id}` - Get check

### Migration Tasks
- `GET /api/v1/migration-tasks` - List tasks
- `POST /api/v1/migration-tasks` - Create task
- `GET /api/v1/migration-tasks/{id}` - Get task
- `PUT /api/v1/migration-tasks/{id}` - Update task
- `DELETE /api/v1/migration-tasks/{id}` - Delete task
- `PATCH /api/v1/migration-tasks/{id}/status` - Update status

### Decommission Records
- `GET /api/v1/decommission-records` - List records
- `POST /api/v1/decommission-records` - Create record
- `GET /api/v1/decommission-records/{id}` - Get record
- `PUT /api/v1/decommission-records/{id}` - Update record
- `POST /api/v1/decommission-records/{id}/execute` - Execute decommission
- `POST /api/v1/decommission-records/{id}/rollback` - Rollback decommission

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)

## Data Storage

This application uses in-memory storage. Data is seeded on startup with sample migration data and will reset when the application restarts.