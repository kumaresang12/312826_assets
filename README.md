# School Attendance & Records Management System API

REST API for student records management, attendance tracking, analytics dashboards, and SIS integration.

## Features

- **Student Management**: CRUD operations for student records with advanced filtering, sorting, and pagination
- **Attendance Tracking**: Record and manage attendance with multiple status types (present, absent, late, excused, sick)
- **Course Management**: Manage courses with enrollment tracking and attendance analytics
- **Analytics Dashboard**: Real-time metrics including attendance rates, at-risk student identification, and trends
- **Bulk Operations**: Import/export student data and bulk attendance recording
- **Report Generation**: Generate custom reports in CSV, XLSX, and PDF formats

## Tech Stack

- **Backend**: Python 3.11+ with FastAPI
- **Data Storage**: In-memory store (dict-based, no external database)
- **API Documentation**: OpenAPI 3.0 (auto-generated at `/docs`)

## Getting Started

### Prerequisites

- Python 3.11 or higher
- pip

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd school-attendance-management
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the Docker image:
```bash
docker build -t school-attendance-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 school-attendance-api
```

## API Documentation

Once the application is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students (with filtering, sorting, pagination)
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student
- `GET /api/v1/students/export` - Export students (CSV/XLSX/PDF)
- `POST /api/v1/students/import` - Bulk import students from file

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Record attendance
- `GET /api/v1/attendance/{id}` - Get attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance
- `DELETE /api/v1/attendance/{id}` - Delete attendance
- `POST /api/v1/attendance/bulk` - Bulk record attendance

### Courses
- `GET /api/v1/courses` - List courses
- `POST /api/v1/courses` - Create course
- `GET /api/v1/courses/{id}` - Get course
- `PUT /api/v1/courses/{id}` - Update course
- `DELETE /api/v1/courses/{id}` - Delete course
- `GET /api/v1/courses/{id}/roster` - Get enrolled students

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard metrics
- `GET /api/v1/analytics/at-risk-students` - At-risk students (attendance < 75%)
- `POST /api/v1/analytics/reports` - Generate custom report
- `GET /api/v1/analytics/reports/{id}` - Get report status
- `GET /api/v1/analytics/reports/{id}/download` - Download report file

## Data Models

### Student
- Personal information (name, email, phone, date of birth)
- Academic status (active, inactive, graduated, withdrawn)
- Program/major
- Emergency contact information
- Computed attendance rate

### Attendance
- Student and course references
- Date and status (present, absent, late, excused, sick)
- Optional notes
- Audit trail (modified_by)

### Course
- Course code and name
- Department
- Description
- Computed enrollment count and average attendance

### Report
- Report type (attendance_summary, student_roster, at_risk_analysis, course_performance)
- Format (CSV, XLSX, PDF)
- Status (pending, processing, completed, failed)
- Download URL when completed

## Business Rules

- **Duplicate Prevention**: Unique constraints on student_id, email, and course_code
- **Attendance Validation**: 
  - Cannot record attendance for future dates
  - Prevents duplicate records (same student, course, date)
- **Cascade Deletion**: 
  - Deleting a student removes all their attendance records
  - Deleting a course removes all associated attendance
- **Auto-calculated Fields**:
  - Student attendance rate: (present + late) / total records × 100
  - Course enrolled count: unique students with attendance
  - Course average attendance: mean of enrolled students' rates
- **At-risk Threshold**: Students with attendance < 75% flagged automatically
- **Immutable Fields**: student_id, date_of_birth, course_code cannot be changed after creation

## Sample Data

The application seeds with sample data on startup:
- 4 students with varying attendance patterns
- 3 courses across different departments
- 10 days of attendance records
- Mix of present, absent, and late statuses

## Environment Variables

- `APP_BASE_PATH`: Base path for API routes (default: empty, use for subpath deployment)

## Development

### Project Structure
```
school-attendance-management/
├── src/
│   ├── __init__.py
│   ├── database.py          # In-memory store
│   ├── models.py            # Entity collection keys
│   ├── schemas.py           # Pydantic models
│   ├── main.py              # FastAPI app + startup
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py           # API endpoints
│   └── services/
│       ├── __init__.py
│       └── core.py          # Business logic
├── app.py                   # Uvicorn entry point
├── requirements.txt
├── Dockerfile
└── README.md
```

### Running Tests

The application uses in-memory storage and resets on restart, making it ideal for testing and development.

## License

MIT License

## Support

For issues and questions, please open an issue in the repository.