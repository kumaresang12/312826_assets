# Playwright to Selenium Migration Management API

API for managing test migration from Playwright to Selenium WebDriver framework.

## Features

- **Test Case Management**: Track test cases through the migration workflow (pending → in_progress → migrated → validated)
- **Page Object Tracking**: Manage page objects with reuse metrics and component hierarchy
- **Test Execution Recording**: Log test executions for both Playwright and Selenium frameworks
- **Defect Management**: Track and manage defects with SLA monitoring
- **Parity Validation**: Compare Playwright and Selenium test results for behavioral parity
- **Team Management**: Track team members and their proficiency levels
- **Training Sessions**: Schedule and manage training sessions for the team
- **Documentation**: Maintain migration documentation and guides
- **Meetings**: Track migration-related meetings and action items
- **Dashboard**: Real-time migration progress and statistics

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

### Using Docker

1. Build the image:
```bash
docker build -t migration-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-api
```

## API Documentation

Once running, access the interactive API documentation:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration progress statistics

### Test Cases
- `GET /api/v1/test-cases` - List test cases with filtering and pagination
- `POST /api/v1/test-cases` - Create a new test case
- `GET /api/v1/test-cases/{id}` - Get test case details
- `PUT /api/v1/test-cases/{id}` - Update a test case
- `DELETE /api/v1/test-cases/{id}` - Delete a test case

### Page Objects
- `GET /api/v1/page-objects` - List page objects
- `POST /api/v1/page-objects` - Create a new page object
- `GET /api/v1/page-objects/{id}` - Get page object details
- `PUT /api/v1/page-objects/{id}` - Update a page object
- `DELETE /api/v1/page-objects/{id}` - Delete a page object

### Test Executions
- `GET /api/v1/test-executions` - List test executions
- `POST /api/v1/test-executions` - Record a test execution
- `GET /api/v1/test-executions/{id}` - Get execution details
- `DELETE /api/v1/test-executions/{id}` - Delete an execution record

### Defects
- `GET /api/v1/defects` - List defects
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Parity Validations
- `GET /api/v1/parity-validations` - List parity validations
- `POST /api/v1/parity-validations` - Create a parity validation
- `GET /api/v1/parity-validations/summary` - Get parity summary statistics
- `GET /api/v1/parity-validations/{id}` - Get validation details
- `DELETE /api/v1/parity-validations/{id}` - Delete a validation

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get team member details
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Training Sessions
- `GET /api/v1/training-sessions` - List training sessions
- `POST /api/v1/training-sessions` - Create a new training session
- `GET /api/v1/training-sessions/{id}` - Get session details
- `PUT /api/v1/training-sessions/{id}` - Update a training session
- `DELETE /api/v1/training-sessions/{id}` - Delete a training session

### Documentation
- `GET /api/v1/documentation` - List documentation items
- `POST /api/v1/documentation` - Create a new document
- `GET /api/v1/documentation/{id}` - Get document details
- `PUT /api/v1/documentation/{id}` - Update a document
- `DELETE /api/v1/documentation/{id}` - Delete a document

### Meetings
- `GET /api/v1/meetings` - List meetings
- `POST /api/v1/meetings` - Create a new meeting
- `GET /api/v1/meetings/{id}` - Get meeting details
- `PUT /api/v1/meetings/{id}` - Update a meeting
- `DELETE /api/v1/meetings/{id}` - Delete a meeting

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses an in-memory data store. Data persists for the lifetime of the process but is not preserved across restarts. Sample data is automatically seeded on startup.