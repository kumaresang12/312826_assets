# HR Onboarding Platform API

A comprehensive HR onboarding platform with employee profiles, document management, task tracking, and training management.

## Features

- **Employee Management**: Complete employee profiles with onboarding status tracking
- **Document Management**: Upload, review, and approve employee documents
- **Task Tracking**: Assign and track onboarding tasks with dependencies
- **Training System**: Manage training modules and track employee progress
- **Status Dashboard**: Real-time onboarding progress and completion tracking

## Quick Start

### Local Development

1. **Install dependencies**:
```bash
pip install -r requirements.txt
```

2. **Run the application**:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. **Build the image**:
```bash
docker build -t hr-onboarding-platform .
```

2. **Run the container**:
```bash
docker run -p 8000:8000 hr-onboarding-platform
```

## API Documentation

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Employees
- `GET /api/v1/employees` - List employees with filtering and pagination
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document status
- `GET /api/v1/documents/{id}/download` - Download document file

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task

### Training Modules
- `GET /api/v1/training-modules` - List training modules
- `POST /api/v1/training-modules` - Create training module
- `GET /api/v1/training-modules/{id}` - Get module details
- `PUT /api/v1/training-modules/{id}` - Update module

### Training Assignments
- `GET /api/v1/training-assignments` - List training assignments
- `POST /api/v1/training-assignments` - Assign training to employee
- `PUT /api/v1/training-assignments/{id}/progress` - Update training progress

## Data Model

### Employee
- Personal information (name, email, phone)
- Employment details (hire date, department, job title)
- Manager relationship
- Emergency contacts and banking information
- Computed onboarding status and profile completion

### Document
- Document types: Identity, Education, Employment, Payroll, Banking, Signed
- Status workflow: Not Submitted → Received → Under Review → Approved/Rejected
- File storage with version control
- Review notes and approval tracking

### Task
- Assignment to HR, Manager, IT, or Employee
- Priority levels and due dates
- Task dependencies and completion tracking
- Overdue detection and status management

### Training Module
- Module types: Mandatory, Role-Specific, Department
- Estimated completion hours
- Materials and resources
- Assignment tracking and completion statistics

### Training Assignment
- Employee-module assignments
- Progress tracking (0-100%)
- Completion status and timing
- Auto-assignment for mandatory training

## Business Logic

### Onboarding Status Calculation
- **PENDING**: No documents or tasks assigned
- **IN_PROGRESS**: Some required items incomplete
- **COMPLETED**: All required documents approved and tasks completed

### Auto-Assignment Rules
- New employees automatically assigned mandatory training modules
- Department-specific modules assigned based on employee department
- Tasks can have dependencies preventing completion until prerequisites done

### Document Workflow
- Uploaded documents start in "RECEIVED" status
- Status transitions: RECEIVED → UNDER_REVIEW → APPROVED/REJECTED
- Approved documents become locked and cannot be modified
- Version control for document updates

### Task Management
- Tasks automatically marked as OVERDUE when past due date
- Dependent tasks cannot be completed until prerequisites finished
- Completion automatically updates onboarding status

## Configuration

The application uses environment variables for configuration:

- `APP_BASE_PATH`: Base path for the application (default: "")
- `CORS_ORIGINS`: Allowed CORS origins (default: "*")

Copy `.env.example` to `.env` and modify as needed.

## Data Storage

This implementation uses in-memory storage for simplicity and development. For production:

- Replace in-memory storage with PostgreSQL or similar database
- Implement proper file storage (AWS S3, Google Cloud Storage)
- Add authentication and authorization
- Implement audit logging and compliance features
- Add email notifications and workflow automation

## Sample Data

The application includes sample data for testing:
- 4 sample employees across different departments
- Training modules (mandatory and department-specific)
- Sample tasks and assignments
- Various onboarding statuses for demonstration

## Development

### Project Structure
```
src/
├── database.py          # In-memory data store
├── models.py           # Entity collection keys
├── schemas.py          # Pydantic request/response models
├── main.py             # FastAPI application setup
├── routes/
│   └── api.py          # API endpoint handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add collection key to `models.py`
3. Implement CRUD functions in `services/core.py`
4. Add API routes in `routes/api.py`
5. Update seed data as needed

The application follows a clean architecture with separation of concerns between API routes, business logic, and data access.