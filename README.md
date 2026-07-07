# Employee Onboarding API

API for employee self-service registration, document verification, and onboarding workflow management.

## Features

- **Employee Management**: Create, update, and track employee onboarding progress
- **Document Verification**: Upload and verify required onboarding documents
- **Task Management**: Assign and track onboarding tasks with deadlines
- **Dashboard Analytics**: Real-time statistics on onboarding progress

## Quick Start

### Using Docker (Recommended)

1. **Build and run the container:**
   ```bash
   docker build -t employee-onboarding-api .
   docker run -p 8000:8000 employee-onboarding-api
   ```

2. **Access the API:**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the development server:**
   ```bash
   python app.py
   ```

## API Endpoints

### Employees
- `GET /api/v1/employees` - List employees with filtering and pagination
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Archive employee

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload new document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document status
- `DELETE /api/v1/documents/{id}` - Delete document

### Tasks
- `GET /api/v1/tasks` - List onboarding tasks
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get onboarding statistics

## Data Models

### Employee Statuses
- `pending` - Employee record created, onboarding not started
- `in_progress` - Onboarding in progress
- `completed` - All onboarding tasks completed
- `archived` - Employee record archived

### Document Types
- `i9` - I-9 Employment Eligibility Verification
- `w4` - W-4 Tax Withholding Form
- `direct_deposit` - Direct Deposit Authorization
- `id_verification` - Government-issued ID verification
- `other` - Other required documents

### Task Categories
- `hr` - Human Resources tasks
- `it` - Information Technology setup
- `facilities` - Office/workspace setup
- `security` - Security access and badges
- `training` - Required training and orientation

## Configuration

The application supports the following environment variables:

- `APP_BASE_PATH` - Base path for API routes (default: "")
- `HOST` - Server host (default: "0.0.0.0")
- `PORT` - Server port (default: 8000)

Create a `.env` file based on `.env.example` for local configuration.

## Architecture

- **Backend**: FastAPI with Python 3.11+
- **Data Storage**: In-memory dictionary (no external database required)
- **Validation**: Pydantic v2 for request/response validation
- **Documentation**: Auto-generated OpenAPI/Swagger docs

## Business Logic

- Employee IDs are auto-generated in EMP-NNNN format
- Progress percentage calculated based on completed tasks
- Tasks cannot have due dates before employee start date
- Document verification requires notes when rejected
- Overdue tasks automatically flagged when past due date
- Employee deletion is soft delete (archived status)

## Sample Data

The application includes sample data for testing:
- 3 employees in various onboarding stages
- Multiple documents with different verification statuses  
- Tasks across all categories with various priorities
- Realistic due dates and completion states