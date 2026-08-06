# Student Onboarding API

API for managing student onboarding with intake, validation, and processing.

## Features

- **Student Management**: Create, read, update, delete student records
- **Validation**: Automated validation with error tracking
- **Export Batches**: Batch export functionality with retry support
- **Dashboard**: Statistics and overview of the onboarding pipeline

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
   docker build -t student-onboarding-api .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 student-onboarding-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List all students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update a student
- `DELETE /api/v1/students/{student_id}` - Delete a student
- `POST /api/v1/students/{student_id}/validate` - Validate a student

### Validation Errors
- `GET /api/v1/validation-errors` - List validation errors
- `GET /api/v1/validation-errors/{error_id}` - Get validation error by ID
- `PUT /api/v1/validation-errors/{error_id}` - Update validation error

### Export Batches
- `GET /api/v1/export-batches` - List export batches
- `POST /api/v1/export-batches` - Create new export batch
- `GET /api/v1/export-batches/{batch_id}` - Get export batch by ID
- `POST /api/v1/export-batches/{batch_id}/retry` - Retry failed batch

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Students List
- `search` - Search by name or email
- `status` - Filter by status (pending_validation, validated, pending_export, exported, confirmed, failed)
- `intake_channel` - Filter by intake channel (web, admin, bulk, api)
- `sort_by` - Sort field (created_at, last_name, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses an in-memory store for data persistence. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, for proxy setups)