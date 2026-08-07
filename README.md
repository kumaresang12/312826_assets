# Onboarding Workflow Automation API

API for managing employee onboarding workflows including task routing, approvals, exceptions, and notifications.

## Features

- **Onboarding Management**: Create and manage employee onboarding workflows
- **Task Routing**: Assign and track tasks across departments (HR, IT, Facilities, Compliance, Manager)
- **Exception Handling**: Track and resolve onboarding exceptions with severity levels
- **Dashboard Statistics**: Real-time insights into onboarding status

## Quick Start

### Using Docker

```bash
docker build -t onboarding-api .
docker run -p 8000:8000 onboarding-api
```

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Onboardings
- `GET /api/v1/onboardings` - List all onboarding workflows
- `POST /api/v1/onboardings` - Create a new onboarding
- `GET /api/v1/onboardings/{id}` - Get onboarding by ID
- `PUT /api/v1/onboardings/{id}` - Update onboarding
- `DELETE /api/v1/onboardings/{id}` - Delete onboarding

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `POST /api/v1/tasks/{id}/complete` - Mark task as completed

### Exceptions
- `GET /api/v1/exceptions` - List all exceptions
- `POST /api/v1/exceptions` - Create a new exception
- `GET /api/v1/exceptions/{id}` - Get exception by ID
- `PUT /api/v1/exceptions/{id}` - Update exception
- `DELETE /api/v1/exceptions/{id}` - Delete exception
- `POST /api/v1/exceptions/{id}/resolve` - Resolve an exception
- `POST /api/v1/exceptions/{id}/escalate` - Escalate an exception

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Model

### Onboarding
- Employee information (name, email, department, job title)
- Start date and location
- Manager details
- Status: pending, in_progress, completed, blocked
- Auto-generated onboarding number (ONB-NNNN)

### Task
- Linked to an onboarding
- Owner type: HR, IT, Facilities, Compliance, Manager
- Priority: low, medium, high, critical
- Status: pending, in_progress, completed, blocked, skipped
- Due date with overdue tracking
- Task dependencies support

### Exception
- Linked to an onboarding (optionally to a task)
- Category: background_check, document, compliance, access, equipment
- Severity: P1, P2, P3, P4, P5
- Status: open, investigating, resolved, escalated
- Auto-generated exception number (EXC-NNNN)

## Sample Data

The API comes pre-seeded with sample data including:
- 4 onboarding workflows in various states
- Multiple tasks across different departments
- Sample exceptions with various severities

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for the application | (empty) |