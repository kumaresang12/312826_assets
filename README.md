# UI Component Library Management API

API for managing reusable UI components during React to Angular migration.

## Features

- **Component Management**: Track UI components with their React source paths and Angular migration status
- **Migration Tasks**: Create and manage tasks for migrating individual components
- **Test Results**: Record and track test coverage during migration
- **Dashboard Statistics**: View migration progress and coverage metrics

## Quick Start

### Using Docker

```bash
docker build -t ui-component-library-api .
docker run -p 8000:8000 ui-component-library-api
```

### Using Python directly

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component by ID
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks
- `POST /api/v1/migration-tasks` - Create a new task
- `GET /api/v1/migration-tasks/{task_id}` - Get task by ID
- `PUT /api/v1/migration-tasks/{task_id}` - Update a task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a task

### Test Results
- `GET /api/v1/test-results` - List all test results
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{result_id}` - Get test result by ID
- `DELETE /api/v1/test-results/{result_id}` - Delete a test result

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Component Categories

- **atom**: Basic building blocks (buttons, inputs, labels)
- **molecule**: Combinations of atoms (form fields, cards)
- **organism**: Complex components (navigation menus, data tables)

## Migration Status Values

- **pending**: Not yet started
- **in_progress**: Currently being migrated
- **completed**: Migration complete, awaiting verification
- **verified**: Migration verified and tested

## Task Priority Levels

- **low**: Can be done when convenient
- **medium**: Normal priority
- **high**: Should be prioritized
- **critical**: Requires immediate attention

## Coverage Threshold

The system uses an 85% coverage threshold for reporting components meeting the coverage requirement.