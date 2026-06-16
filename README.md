# Student Attendance Management System

REST API for managing student records, attendance tracking, analytics, and SIS integration.

## Features

- **Student Management**: Complete CRUD operations with demographics, enrollment, and status tracking
- **Class Management**: Course scheduling, instructor assignment, and capacity management
- **Enrollment**: Link students to classes with capacity validation
- **Attendance Tracking**: Daily attendance recording with bulk operations
- **Analytics Dashboard**: Real-time metrics, trends, and at-risk student identification
- **Reporting**: Generate custom reports in CSV/XLSX/PDF formats
- **SIS Integration**: Bi-directional sync with external Student Information Systems
- **Alert System**: Automatic alerts for low attendance and at-risk students

## Quick Start

### Using Docker (Recommended)

```bash
# Build the Docker image
docker build -t student-attendance-system .

# Run the container
docker run -p 8000:8000 student-attendance-system
```

### Local Development

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Architecture

### Technology Stack
- **Backend**: FastAPI (Python 3.11+)
- **Data Storage**: In-memory dictionary (development mode)
- **Validation**: Pydantic v2
- **API Documentation**: OpenAPI 3.0

### Project Structure

```
src/
├── __init__.py
├── database.py          # In-memory store management
├── models.py            # Entity collection keys
├── schemas.py           # Pydantic request/response models
├── main.py             # FastAPI application + lifespan
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
└── services/
    ├── __init__.py
    └── core.py         # Business logic + CRUD operations
```

## Key Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students (with filters, sorting, pagination)
- `POST /api/v1/students` - Create student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Soft delete student
- `POST /api/v1/students/bulk-import` - Import from CSV/XLSX
- `GET /api/v1/students/export` - Export to CSV/XLSX/PDF

### Classes
- `GET /api/v1/classes` - List classes
- `POST /api/v1/classes` - Create class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class (cascade)
- `GET /api/v1/classes/{id}/roster` - Get class roster

### Enrollments
- `POST /api/v1/enrollments` - Enroll student
- `DELETE /api/v1/enrollments/{id}` - Drop enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Record attendance
- `POST /api/v1/attendance/bulk` - Bulk record attendance
- `GET /api/v1/attendance/{id}` - Get attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance
- `DELETE /api/v1/attendance/{id}` - Delete attendance

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard metrics
- `GET /api/v1/analytics/attendance-summary` - Attendance summary (grouped)
- `GET /api/v1/analytics/at-risk-students` - At-risk students list

### Reports
- `POST /api/v1/reports/generate` - Generate report
- `GET /api/v1/reports/{id}` - Get report status/download

### SIS Integration
- `POST /api/v1/sync/students` - Sync students from SIS
- `POST /api/v1/sync/attendance` - Sync attendance to SIS
- `GET /api/v1/sync/jobs/{id}` - Get sync job status

### Alerts
- `GET /api/v1/alerts` - List alerts
- `POST /api/v1/alerts/{id}/acknowledge` - Acknowledge alert

## Data Models

### Student
- Demographics (name, email, phone, address)
- Academic info (program, enrollment date, status)
- Emergency contacts
- Custom fields (extensible JSON)

### Class
- Course info (code, name, term)
- Schedule and location
- Instructor assignment
- Capacity management

### Enrollment
- Student-class linkage
- Enrollment date tracking

### Attendance Record
- Daily attendance status (present, absent, late, excused, sick)
- Notes and audit trail
- Modified by tracking

### Report
- Custom report generation
- Multiple export formats
- Status tracking

### Sync Job
- SIS integration tracking
- Bi-directional sync support
- Progress monitoring

### Alert
- Low attendance warnings
- At-risk student identification
- Acknowledgement workflow

## Business Rules

### Attendance
- Cannot record for future dates
- Student must be enrolled in class
- One record per student/class/date
- Auto-alert when attendance < 75%

### Enrollment
- Student and class must exist
- Cannot exceed class capacity
- No duplicate enrollments

### Students
- Email must be unique
- Auto-generated student ID (STU-NNNNNN)
- Date of birth must be in past
- Soft delete preserves historical data

### Classes
- Class code must be unique
- End date must be >= start date
- Instructor must exist
- Cascade delete enrollments/attendance

## Sample Data

The application seeds with realistic sample data:
- 5 students (including 1 instructor)
- 3 classes across different programs
- 6 enrollments
- 14 days of attendance history (85% present, 5% late, 10% absent)

## Configuration

Environment variables (optional):
- `APP_BASE_PATH` - Base path for API routes (default: "")
- `HOST` - Server host (default: "0.0.0.0")
- `PORT` - Server port (default: 8000)

## Development

### Running Tests
```bash
# Install test dependencies
pip install pytest pytest-asyncio httpx

# Run tests
pytest
```

### Code Quality
```bash
# Format code
black src/

# Lint
pylint src/

# Type checking
mypy src/
```

## Production Considerations

This implementation uses in-memory storage for development. For production:

1. **Database**: Replace in-memory store with PostgreSQL + SQLAlchemy
2. **Authentication**: Add JWT-based auth with role-based access control
3. **Async Tasks**: Use Celery for report generation and SIS sync
4. **File Storage**: Use S3 for report downloads and bulk import files
5. **Monitoring**: Add logging, metrics, and health checks
6. **Rate Limiting**: Implement API rate limiting
7. **Validation**: Add comprehensive input validation
8. **Testing**: Full test coverage with unit/integration tests

## License

MIT License - see LICENSE file for details

## Support

For issues and questions, please open an issue on the project repository.