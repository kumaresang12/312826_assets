# School Attendance System API

A comprehensive multi-campus attendance tracking system with real-time synchronization capabilities.

## Features

- **Multi-campus Support**: Manage attendance across multiple school campuses
- **Class Management**: Create and manage classes with teacher assignments
- **Student Management**: Track student information and enrollment
- **Attendance Tracking**: Mark and monitor student attendance with multiple status types
- **Dashboard Analytics**: Real-time statistics and attendance trends
- **Parent Notifications**: Automated notifications for absences
- **Comprehensive Reporting**: Detailed attendance reports and analytics

## Quick Start

### Prerequisites
- Python 3.11+
- Docker (optional)

### Local Development

1. **Clone and setup**:
```bash
git clone <repository-url>
cd school-attendance-api
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

2. **Run the application**:
```bash
python app.py
```

3. **Access the API**:
- API Documentation: http://localhost:8000/docs
- Health Check: http://localhost:8000/api/v1/health

### Docker Deployment

```bash
docker build -t school-attendance-api .
docker run -p 8000:8000 school-attendance-api
```

## API Endpoints

### Dashboard
- `GET /api/v1/dashboard/stats` - Get attendance statistics and trends

### Classes
- `GET /api/v1/classes` - List all classes with filtering
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class information
- `DELETE /api/v1/classes/{id}` - Delete a class
- `GET /api/v1/classes/{id}/attendance` - Get attendance for a specific class
- `POST /api/v1/classes/{id}/attendance` - Mark attendance for a class

### Students
- `GET /api/v1/students` - List students with filtering and search
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student information
- `DELETE /api/v1/students/{id}` - Delete a student
- `GET /api/v1/students/{id}/attendance` - Get student attendance history

### Attendance
- `GET /api/v1/attendance` - List all attendance records
- `PUT /api/v1/attendance/{id}` - Update an attendance record

### Notifications
- `GET /api/v1/notifications` - List notification history

## Sample Data

The application includes sample data for testing:

### Campuses
- Lincoln Elementary - Elementary school with 3rd grade classes
- Washington Middle School - Middle school with 6th grade classes  
- Roosevelt High School - High school with 9th grade classes

### Students
- 5 sample students enrolled across the three campuses
- Realistic student numbers (LINC-0001, WASH-0001, etc.)
- Complete contact information including parent emails and phones

### Attendance Records
- 7 days of sample attendance data
- Mix of present, absent, tardy, and excused statuses
- Realistic attendance patterns

## Data Models

### Core Entities
- **Campus**: School locations with district information
- **User**: Teachers, administrators, and staff
- **Class**: Academic classes with schedules and capacity
- **Student**: Student records with enrollment status
- **ClassEnrollment**: Student-class relationships
- **Attendance**: Daily attendance records
- **Notification**: Parent communication history

### Business Rules
- Attendance can only be marked for current or past dates
- Students can be enrolled in multiple classes
- Parent notifications are automatically generated for absences
- Chronic absenteeism is calculated at 90% attendance threshold
- Class capacity is limited to 50 students maximum

## Architecture

### Technology Stack
- **Backend**: FastAPI with Python 3.11+
- **Data Storage**: In-memory dictionary store
- **Validation**: Pydantic v2 models
- **API Documentation**: OpenAPI 3.0 with Swagger UI

### Project Structure
```
src/
├── database.py      # In-memory data store
├── models.py        # Entity collection keys
├── schemas.py       # Pydantic request/response models
├── main.py          # FastAPI application setup
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and CRUD operations
```

## Configuration

### Environment Variables
- `APP_BASE_PATH`: Base path prefix for the API (default: "")
- `TZ`: Timezone for the application (default: "UTC")

### Attendance Status Types
- `present`: Student was present in class
- `absent`: Student was not present (triggers notifications)
- `tardy`: Student arrived late
- `excused`: Approved absence

## Development

### Adding New Features
1. Update OpenAPI schema in the contract
2. Add Pydantic models in `schemas.py`
3. Implement business logic in `services/core.py`
4. Add API routes in `routes/api.py`
5. Update seed data if needed

### Testing
The API includes comprehensive sample data for testing all endpoints. Use the Swagger UI at `/docs` to interact with the API.

## Deployment Notes

- The application uses in-memory storage and will reset data on restart
- For production use, replace the in-memory store with a persistent database
- Configure proper authentication and authorization
- Set up monitoring and logging
- Use environment-specific configuration files

## Support

For questions or issues, please refer to the API documentation at `/docs` or check the application logs.