# Campus Attendance API

Comprehensive attendance tracking system with QR code and biometric verification capabilities.

## Features

- **Student Management** - Create, update, and manage student records
- **Class Management** - Schedule and manage classes with instructor assignments
- **Attendance Tracking** - Multiple check-in methods (QR code, biometric, manual)
- **QR Code Generation** - Time-limited QR codes for class attendance
- **Reporting** - Attendance summaries and daily breakdowns
- **RESTful API** - Complete OpenAPI 3.0 specification

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t campus-attendance-api .
docker run -p 8000:8000 campus-attendance-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py

# Or use uvicorn directly
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

## API Documentation

Once running, visit:
- **API Documentation**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Health
- `GET /api/v1/health` - Service health check

### Attendance
- `POST /api/v1/attendance/checkin` - Record attendance check-in
- `GET /api/v1/attendance` - List attendance records (with filters)
- `GET /api/v1/attendance/{id}` - Get specific attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance record

### Students
- `GET /api/v1/students` - List students (with search and filters)
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student (soft delete)

### Classes
- `GET /api/v1/classes` - List classes (with search and filters)
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class by ID
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class (soft delete)
- `POST /api/v1/classes/{id}/qr-code` - Generate QR code for class

### Reports
- `GET /api/v1/reports/attendance-summary` - Attendance summary report

## Key Features

### Attendance Check-in Methods
- **QR Code**: Generate time-limited QR codes for classes
- **Biometric**: Support for biometric verification data
- **Manual**: Administrative manual entry

### Data Validation
- Prevents duplicate daily attendance records
- Validates QR token expiration and class association
- Ensures unique student emails and student numbers
- Validates class time constraints

### Filtering & Search
- Student search by name, email, or student number
- Class search by name or course code
- Attendance filtering by student, class, status, and date range
- Pagination support on all list endpoints

### Business Logic
- QR tokens expire after 15 minutes
- Soft deletes for students and classes
- Enrollment counting for capacity management
- Comprehensive attendance reporting

## Architecture

### In-Memory Storage
The application uses an in-memory dictionary for data persistence, making it:
- **Lightweight** - No external database dependencies
- **Fast** - All operations are in-memory
- **Stateless** - Data resets on application restart
- **Development-friendly** - Easy to test and develop

### Project Structure
```
src/
├── main.py          # FastAPI application and configuration
├── database.py      # In-memory store management
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response schemas
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and data operations
```

## Sample Data

The application includes seed data with:
- 4 sample students (3 active, 1 inactive)
- 3 sample classes with different schedules
- Historical attendance records across multiple days
- Realistic names, locations, and schedules

## Environment Variables

Configure using `.env` file:
- `APP_BASE_PATH` - Base path for API routes (default: empty)
- `DEBUG` - Enable debug mode (default: false)
- `ENVIRONMENT` - Application environment (default: production)

## Development

### Adding New Features
1. Update schemas in `src/schemas.py`
2. Add business logic to `src/services/core.py`  
3. Create API routes in `src/routes/api.py`
4. Update seed data if needed

### Testing
The API includes comprehensive validation and error handling:
- Pydantic schema validation for all inputs
- Business rule enforcement
- Proper HTTP status codes
- Detailed error messages

## Production Considerations

This implementation uses in-memory storage and is suitable for:
- Development and testing
- Demonstrations and prototypes  
- Small-scale deployments with acceptable data loss

For production use, consider:
- Implementing persistent storage (PostgreSQL, MongoDB, etc.)
- Adding authentication and authorization
- Implementing proper logging and monitoring
- Adding backup and recovery mechanisms
- Rate limiting and security headers