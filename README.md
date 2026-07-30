# ADRIAN Student Registration Platform API

Backend API for ADRIAN student registration platform with public registration, admin management, and analytics.

## Features

- Public student registration with validation
- Admin student management (CRUD operations)
- Status management (approve/reject registrations)
- Dashboard statistics
- Activity logging for audit trail
- CSV export functionality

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t adrian-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 adrian-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Students
- `POST /api/v1/students/register` - Public student registration
- `GET /api/v1/students` - List students with filtering and pagination
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student information
- `DELETE /api/v1/students/{student_id}` - Delete a student
- `PATCH /api/v1/students/{student_id}/status` - Update student status
- `GET /api/v1/students/export` - Export students to CSV

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Activity Logs
- `GET /api/v1/activity-logs` - List activity logs

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage for simplicity. Data persists for the lifetime of the process but is not persisted to disk.

## Validation Rules

- **Name**: 2-100 characters, letters and spaces only
- **Email**: Valid email format, must be unique
- **Phone**: 10-15 digits with optional + prefix
- **Date of Birth**: Must result in age between 13 and 100 years

## Status Values

- `pending` - Initial status for new registrations
- `approved` - Student registration approved
- `rejected` - Student registration rejected