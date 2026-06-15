# Playwright to Selenium Migration API

API for managing test migration from Playwright to Selenium with page object model redesign, parity validation, and execution tracking.

## Features

- **Test Case Management**: Track test cases being migrated with categories, priorities, and migration status
- **Page Object Model**: Manage page objects and locators for the Selenium framework
- **Test Execution Tracking**: Record and compare test executions between Playwright and Selenium
- **Parity Validation**: Validate that Selenium tests produce the same results as Playwright tests
- **Defect Tracking**: Track and manage defects found during migration
- **Milestone Management**: Track migration progress with weekly milestones
- **Team Management**: Manage team members and their competency levels
- **Dashboard & Reports**: View migration statistics, parity summaries, and defect summaries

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

4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t migration-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Test Cases
- `GET /api/v1/test-cases` - List test cases with filtering
- `POST /api/v1/test-cases` - Create a new test case
- `GET /api/v1/test-cases/{id}` - Get a test case by ID
- `PUT /api/v1/test-cases/{id}` - Update a test case
- `DELETE /api/v1/test-cases/{id}` - Delete a test case

### Page Objects
- `GET /api/v1/page-objects` - List page objects
- `POST /api/v1/page-objects` - Create a new page object
- `GET /api/v1/page-objects/{id}` - Get a page object by ID
- `PUT /api/v1/page-objects/{id}` - Update a page object
- `DELETE /api/v1/page-objects/{id}` - Delete a page object

### Locators
- `GET /api/v1/locators` - List locators
- `POST /api/v1/locators` - Create a new locator
- `GET /api/v1/locators/{id}` - Get a locator by ID
- `PUT /api/v1/locators/{id}` - Update a locator
- `DELETE /api/v1/locators/{id}` - Delete a locator

### Test Executions
- `GET /api/v1/test-executions` - List test executions
- `POST /api/v1/test-executions` - Record a new test execution
- `GET /api/v1/test-executions/{id}` - Get a test execution by ID
- `DELETE /api/v1/test-executions/{id}` - Delete a test execution

### Parity Validations
- `GET /api/v1/parity-validations` - List parity validations
- `POST /api/v1/parity-validations` - Create a new parity validation
- `GET /api/v1/parity-validations/{id}` - Get a parity validation by ID
- `DELETE /api/v1/parity-validations/{id}` - Delete a parity validation

### Defects
- `GET /api/v1/defects` - List defects
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get a defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Milestones
- `GET /api/v1/milestones` - List milestones
- `POST /api/v1/milestones` - Create a new milestone
- `GET /api/v1/milestones/{id}` - Get a milestone by ID
- `PUT /api/v1/milestones/{id}` - Update a milestone
- `DELETE /api/v1/milestones/{id}` - Delete a milestone

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get a team member by ID
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/migration-stats` - Get migration statistics
- `GET /api/v1/dashboard/parity-summary` - Get parity validation summary
- `GET /api/v1/dashboard/defect-summary` - Get defect summary

### Reports
- `GET /api/v1/reports/parity` - Generate parity validation report
- `GET /api/v1/reports/execution-performance` - Generate execution performance report
- `POST /api/v1/reports/export` - Export report in specified format

## Data Storage

This application uses an in-memory data store. Data is seeded automatically on startup with sample test cases, page objects, locators, executions, validations, defects, milestones, and team members.

**Note**: All data will be lost when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional, default: empty)