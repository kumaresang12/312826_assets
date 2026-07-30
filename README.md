# AJU Student Profile Registration API

API for managing student profile registrations for AJU organization.

## Features

- Student CRUD operations with auto-generated Student IDs (AJU-YYYY-NNNNN format)
- Bulk CSV import/export functionality
- Full audit trail logging
- Dashboard statistics
- Search, filtering, sorting, and pagination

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
docker build -t aju-student-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 aju-student-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Students
- `GET /api/v1/students` - List all students (with search, sort, pagination)
- `POST /api/v1/students` - Register a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student profile
- `DELETE /api/v1/students/{student_id}` - Delete student profile

### Bulk Operations
- `POST /api/v1/students/import` - Import students from CSV
- `GET /api/v1/students/export` - Export students to CSV

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs (with filtering)

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## CSV Import Format

The CSV file must contain the following columns:
- `full_name` - Full name (alphabetic characters and spaces only, 2-100 chars)
- `email` - Valid email address (must be unique)
- `phone_number` - Phone number (10-15 digits)

Example:
```csv
full_name,email,phone_number
John Doe,john.doe@example.com,1234567890
Jane Smith,jane.smith@example.com,0987654321
```

## Data Validation

- **Full Name**: 2-100 characters, alphabetic and spaces only
- **Email**: Valid RFC 5322 format, must be unique
- **Phone Number**: 10-15 digits (non-digit characters are stripped)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`