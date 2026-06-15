# Migration Tracker API

API for tracking Angular to React migration progress, waves, components, quality gates, and team performance.

## Features

- **Dashboard**: Get migration progress summary with key metrics
- **Waves**: Manage migration waves (6 phases)
- **Components**: Track individual component migration status
- **Quality Gates**: Enforce quality standards per wave
- **Team Members**: Manage team and track proficiency
- **Defects**: Track bugs and issues during migration
- **Performance Metrics**: Monitor bundle size, FCP, TTI, etc.
- **Test Results**: Track test suite execution results
- **Rollbacks**: Document rollback events
- **Budget Allocations**: Track spending across categories
- **Escalations**: Manage issues requiring attention

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t migration-tracker-api .

# Run the container
docker run -p 8000:8000 migration-tracker-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Dashboard
- `GET /api/v1/dashboard/summary` - Migration metrics overview

### Waves
- `GET /api/v1/waves` - List all waves
- `POST /api/v1/waves` - Create a wave
- `GET /api/v1/waves/{id}` - Get wave details
- `PUT /api/v1/waves/{id}` - Update a wave
- `DELETE /api/v1/waves/{id}` - Delete a wave

### Components
- `GET /api/v1/components` - List components (with filters)
- `POST /api/v1/components` - Create a component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Quality Gates
- `GET /api/v1/quality-gates` - List quality gates
- `POST /api/v1/quality-gates` - Create a quality gate
- `GET /api/v1/quality-gates/{id}` - Get quality gate details
- `PUT /api/v1/quality-gates/{id}` - Update a quality gate
- `DELETE /api/v1/quality-gates/{id}` - Delete a quality gate

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Create a team member
- `GET /api/v1/team-members/{id}` - Get team member details
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Deactivate a team member

### Defects
- `GET /api/v1/defects` - List defects
- `POST /api/v1/defects` - Create a defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Performance Metrics
- `GET /api/v1/performance-metrics` - List metrics
- `POST /api/v1/performance-metrics` - Record a metric
- `GET /api/v1/performance-metrics/{id}` - Get metric details
- `DELETE /api/v1/performance-metrics/{id}` - Delete a metric

### Test Results
- `GET /api/v1/test-results` - List test results
- `POST /api/v1/test-results` - Record test results
- `GET /api/v1/test-results/{id}` - Get test result details
- `DELETE /api/v1/test-results/{id}` - Delete test results

### Rollbacks
- `GET /api/v1/rollbacks` - List rollbacks
- `POST /api/v1/rollbacks` - Initiate a rollback
- `GET /api/v1/rollbacks/{id}` - Get rollback details
- `PUT /api/v1/rollbacks/{id}` - Update rollback status

### Budget Allocations
- `GET /api/v1/budget-allocations` - List allocations
- `POST /api/v1/budget-allocations` - Create an allocation
- `GET /api/v1/budget-allocations/{id}` - Get allocation details
- `PUT /api/v1/budget-allocations/{id}` - Update an allocation
- `DELETE /api/v1/budget-allocations/{id}` - Delete an allocation

### Escalations
- `GET /api/v1/escalations` - List escalations
- `POST /api/v1/escalations` - Create an escalation
- `GET /api/v1/escalations/{id}` - Get escalation details
- `PUT /api/v1/escalations/{id}` - Update an escalation
- `DELETE /api/v1/escalations/{id}` - Delete an escalation

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This API uses in-memory storage. Data persists only for the lifetime of the process. Sample data is seeded on startup.