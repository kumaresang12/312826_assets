# CIT Tech Employee Onboarding API

API for managing structured 60-day employee onboarding workflows and tracking.

## Features

- **Employee Management**: Create and manage employee records with role-based assignments
- **Training Modules**: Manage role-specific training content and tracking  
- **Onboarding Progress**: Track milestone progress at 30, 60, and 90-day intervals
- **Manager/Buddy System**: Assign managers and buddies to support new employees
- **Progress Analytics**: Track completion rates, engagement scores, and feedback

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t employee-onboarding-api .
docker run -p 8000:8000 employee-onboarding-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## API Endpoints

### Employees
- `GET /api/v1/employees` - List employees with filtering by role and status
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee (soft delete)

### Training Modules  
- `GET /api/v1/training-modules` - List training modules with filtering
- `POST /api/v1/training-modules` - Create new training module
- `GET /api/v1/training-modules/{id}` - Get module details
- `PUT /api/v1/training-modules/{id}` - Update module
- `DELETE /api/v1/training-modules/{id}` - Delete module

### Onboarding Progress
- `GET /api/v1/onboarding-progress` - List progress records with filtering
- `POST /api/v1/onboarding-progress` - Create progress record
- `GET /api/v1/onboarding-progress/{id}` - Get progress details  
- `PUT /api/v1/onboarding-progress/{id}` - Update progress

### Health Check
- `GET /api/v1/health` - Service health status

## Sample Data

The application starts with sample data including:
- 4 employees across different roles (technical, operational, support)
- 4 training modules with role-specific content
- 2 onboarding progress records showing milestone tracking

## Environment Variables

- `APP_BASE_PATH` - Optional base path for URL prefix (default: empty)

## Data Models

### Employee
- Personal information (name, email)
- Role assignment (technical, operational, support)  
- Manager and buddy relationships
- Start date and computed days since start
- Status tracking (active, completed, inactive)

### Training Module
- Role-specific training content
- Duration and content URL
- Status management (active, draft, archived)
- Completion tracking

### Onboarding Progress
- Milestone-based tracking (30, 60, 90 days)
- Quantitative metrics (completion rate, engagement score)
- Qualitative feedback from managers and buddies
- Notes and observations

## Business Rules

- Employees cannot be their own manager or buddy
- Each employee can have only one progress record per milestone day
- Training modules must be 15-60 minutes duration
- Manager and buddy references must exist in the employee database
- Email addresses must be unique across all employees

## Technology Stack

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **Uvicorn** - ASGI server
- **In-memory storage** - No external database required