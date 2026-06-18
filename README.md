# Migration Tracker API

API for tracking Java-to-Python migration projects, applications, and team training progress.

## Features

- **Application Management**: Track applications in the migration portfolio with status, priority, and progress
- **Milestone Tracking**: Define and monitor milestones for each application
- **Team Member Management**: Manage team members and track their Python training progress
- **Test Results**: Record and analyze test results across different test types
- **Dashboard Statistics**: Aggregated view of migration progress and team readiness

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application

### Milestones
- `GET /api/v1/applications/{id}/milestones` - List milestones for an application
- `POST /api/v1/applications/{id}/milestones` - Create a milestone
- `PUT /api/v1/milestones/{id}` - Update milestone
- `DELETE /api/v1/milestones/{id}` - Delete milestone

### Team Members
- `GET /api/v1/team-members` - List all team members (with filtering, sorting, pagination)
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get team member details
- `PUT /api/v1/team-members/{id}` - Update team member
- `DELETE /api/v1/team-members/{id}` - Delete team member

### Test Results
- `GET /api/v1/test-results` - List all test results (with filtering, sorting, pagination)
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{id}` - Get test result details
- `PUT /api/v1/test-results/{id}` - Update test result
- `DELETE /api/v1/test-results/{id}` - Delete test result

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Application
- Tracks Java-to-Python migration projects
- Status: pending, in_progress, testing, parallel_run, migrated, rolled_back
- Priority: pilot, core, enterprise

### Milestone
- Linked to applications
- Status: pending, in_progress, completed, overdue

### Team Member
- Tracks team members and their training progress
- Roles: developer, architect, tech_lead, devops, qa, product_owner
- Training status automatically updates based on progress

### Test Result
- Records test execution results
- Types: unit, integration, uat, regression, performance
- Pass rate calculated automatically

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)