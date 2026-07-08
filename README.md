# School Attendance Management API

A complete FastAPI-based school attendance management system with student check-ins, class rosters, and attendance reporting.

## Features

- **Student Management**: Create, update, delete, and search students
- **Class Management**: Manage classes with schedules and teacher assignments  
- **Attendance Tracking**: Manual marking and self check-in capabilities
- **Class Rosters**: View enrolled students with current attendance status
- **Reporting**: Generate attendance reports with statistics
- **Self Check-in**: Students can check in using student ID or QR codes

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t school-attendance-api .
docker run -p 8000:8000 school-attendance-api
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

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI Spec**: `http://localhost:8000/openapi.json`

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student (soft delete)

### Classes  
- `GET /api/v1/classes` - List classes with filtering
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `GET /api/v1/classes/{id}/roster` - Get class roster with attendance

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Create attendance record (manual)
- `PUT /api/v1/attendance/{id}` - Update attendance record
- `POST /api/v1/check-in` - Student self check-in

### Reports
- `GET /api/v1/reports/attendance` - Generate attendance reports

### Health Check
- `GET /api/v1/health` - Service health status

## Sample Data

The application includes sample data:
- **3 Teachers**: Sarah Johnson, Michael Chen, Emily Rodriguez
- **5 Students**: Alice Smith, Bob Wilson, Carol Davis, David Brown, Emma Garcia  
- **3 Classes**: Advanced Mathematics, English Literature, World History
- **Enrollments**: Each student enrolled in 2 classes
- **Attendance**: 5 days of sample attendance records

## Request/Response Examples

### Create Student
```bash
curl -X POST "http://localhost:8000/api/v1/students" \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "John",
    "last_name": "Doe", 
    "student_id": "STU123456",
    "email": "john.doe@student.edu",
    "grade_level": "11",
    "status": "active"
  }'
```

### Student Check-in
```bash
curl -X POST "http://localhost:8000/api/v1/check-in" \
  -H "Content-Type: application/json" \
  -d '{
    "method": "student_id",
    "student_id": "STU001234"
  }'
```

### Get Class Roster
```bash
curl "http://localhost:8000/api/v1/classes/{class_id}/roster?date=2024-01-15"
```

## Business Logic

### Student Management
- Student IDs must be 6-12 digits and unique
- Email addresses must be unique
- Soft delete sets status to 'inactive'

### Attendance Rules
- No duplicate attendance records per student/class/date
- Late status auto-assigned if check-in > 15 minutes after class start
- Duplicate check-ins prevented within 5-minute window
- Students must be enrolled in class to mark attendance

### Check-in Methods
- **Student ID**: Direct input of 6-12 digit student ID
- **QR Code**: QR code containing student ID
- **Manual**: Teacher/admin marks attendance

### Reporting
- Date ranges limited to 90 days maximum
- Attendance rate calculated as (present + late) / total records
- Per-student statistics include attendance percentage and status breakdowns

## Data Storage

This implementation uses in-memory storage for simplicity. Data is:
- Stored in Python dictionaries
- Persisted only for the application lifetime  
- Reset on application restart
- Seeded with sample data on startup

For production use, integrate with a persistent database like PostgreSQL.

## Configuration

Environment variables can be set via `.env` file:
- `APP_BASE_PATH`: Base path for the API (default: "")
- `HOST`: Server host (default: "0.0.0.0")  
- `PORT`: Server port (default: 8000)

## Error Handling

The API returns structured error responses:
```json
{
  "status_code": 422,
  "error_type": "validation_error", 
  "message": "Student ID already exists",
  "details": null
}
```

Common error codes:
- `400`: Bad Request - Invalid parameters
- `404`: Not Found - Resource not found
- `422`: Unprocessable Entity - Validation errors