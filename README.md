# Migration Management Platform API

API for managing Angular-to-React strangler pattern migration across 6 waves, 125 components, with comprehensive tracking, testing, and governance.

## Features

- **Wave Management**: Track 6 migration waves with progress, performance targets, and status
- **Component Tracking**: Monitor 125+ components through migration lifecycle
- **Test Management**: Create and run test suites with pass/fail tracking
- **Defect Tracking**: Log and manage defects with severity and status tracking
- **Performance Metrics**: Record and monitor bundle size, FCP, TTI, and other metrics
- **Team Management**: Manage team members with roles and component assignments
- **Budget Tracking**: Track budget allocation and spending by category and wave
- **Validation Gates**: Define and evaluate gates for migration quality control
- **Rollback Management**: Track rollback events and their impact
- **Dashboard**: Real-time summary of migration progress and health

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

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Waves
- `GET /api/v1/waves` - List migration waves
- `POST /api/v1/waves` - Create a wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List components with filters
- `POST /api/v1/components` - Create a component
- `GET /api/v1/components/{component_id}` - Get component details
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Test Suites
- `GET /api/v1/test-suites` - List test suites
- `POST /api/v1/test-suites` - Create a test suite
- `GET /api/v1/test-suites/{test_suite_id}` - Get test suite details
- `PUT /api/v1/test-suites/{test_suite_id}` - Update a test suite
- `DELETE /api/v1/test-suites/{test_suite_id}` - Delete a test suite
- `POST /api/v1/test-suites/{test_suite_id}/run` - Run a test suite

### Test Runs
- `GET /api/v1/test-runs` - List test runs
- `GET /api/v1/test-runs/{test_run_id}` - Get test run details

### Defects
- `GET /api/v1/defects` - List defects with filters
- `POST /api/v1/defects` - Create a defect
- `GET /api/v1/defects/{defect_id}` - Get defect details
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Metrics
- `GET /api/v1/metrics` - List performance metrics
- `POST /api/v1/metrics` - Record a metric
- `GET /api/v1/metrics/{metric_id}` - Get metric details
- `DELETE /api/v1/metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Create a team member
- `GET /api/v1/team-members/{team_member_id}` - Get team member details
- `PUT /api/v1/team-members/{team_member_id}` - Update a team member
- `DELETE /api/v1/team-members/{team_member_id}` - Deactivate a team member

### Rollbacks
- `GET /api/v1/rollbacks` - List rollback records
- `POST /api/v1/rollbacks` - Initiate a rollback
- `GET /api/v1/rollbacks/{rollback_id}` - Get rollback details
- `PUT /api/v1/rollbacks/{rollback_id}` - Update rollback status

### Budget Items
- `GET /api/v1/budget-items` - List budget items
- `POST /api/v1/budget-items` - Create a budget item
- `GET /api/v1/budget-items/{budget_item_id}` - Get budget item details
- `PUT /api/v1/budget-items/{budget_item_id}` - Update a budget item
- `DELETE /api/v1/budget-items/{budget_item_id}` - Delete a budget item
- `GET /api/v1/budget/summary` - Get budget summary

### Validation Gates
- `GET /api/v1/validation-gates` - List validation gates
- `POST /api/v1/validation-gates` - Create a validation gate
- `GET /api/v1/validation-gates/{validation_gate_id}` - Get gate details
- `PUT /api/v1/validation-gates/{validation_gate_id}` - Update a gate
- `POST /api/v1/validation-gates/{validation_gate_id}/evaluate` - Evaluate a gate

## Data Storage

This application uses an in-memory data store. Data persists only for the lifetime of the application process and is seeded with sample data on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)