# Student Information System API

Digital student profile system with demographic data management for educational administrators.

## Features

- **Student Management**: Create, read, update, and delete student profiles with comprehensive demographic data
- **Emergency Contacts**: Manage emergency contacts with priority ordering and pickup authorization
- **Address History**: Track current and historical addresses for students
- **Audit Logging**: Complete audit trail for all data changes
- **Data Import**: Bulk import students via CSV with duplicate detection
- **Export**: Export student data to CSV format
- **Dashboard**: Real-time statistics and metrics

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
docker build -t student-information-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-information-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Students
- `GET /api/v1/students` - List and search students with pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details with contacts and addresses
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student
- `GET /api/v1/students/export` - Export students to CSV
- `POST /api/v1/students/check-duplicate` - Check for duplicate students

### Emergency Contacts
- `GET /api/v1/students/{student_id}/emergency-contacts` - List contacts for student
- `POST /api/v1/students/{student_id}/emergency-contacts` - Add emergency contact
- `PUT /api/v1/emergency-contacts/{contact_id}` - Update contact
- `DELETE /api/v1/emergency-contacts/{contact_id}` - Delete contact

### Addresses
- `GET /api/v1/students/{student_id}/addresses` - List addresses for student
- `POST /api/v1/students/{student_id}/addresses` - Add address
- `PUT /api/v1/addresses/{address_id}` - Update address
- `DELETE /api/v1/addresses/{address_id}` - Delete address

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs with filtering

### Import Jobs
- `GET /api/v1/import-jobs` - List import jobs
- `POST /api/v1/import-jobs` - Create import job (upload CSV)
- `GET /api/v1/import-jobs/{job_id}` - Get import job status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses in-memory storage. All data is reset when the application restarts. Sample data is automatically seeded on startup.