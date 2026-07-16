# Attendance Management System API

API for managing class attendance with real-time capture and reporting using QR codes and GPS location.

## Features

- **User Management**: Admin, teachers, students, and department heads with role-based access
- **Department Management**: Organize classes and users by department
- **Class Management**: Create and manage academic classes with enrollment
- **Session Management**: Schedule class sessions with location and timing
- **Attendance Tracking**: Multiple methods for marking attendance:
  - QR Code scanning for quick check-in
  - GPS location verification with geofencing
  - Manual entry by teachers/admins
- **Real-time Reporting**: Attendance summaries and class reports
- **Export Functionality**: Generate PDF and CSV reports

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t attendance-system .
docker run -p 8000:8000 attendance-system
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

- **API Documentation**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Core Resources
- `GET /api/v1/users` - List users with filtering by role, department, status
- `POST /api/v1/users` - Create new user
- `GET/PUT/DELETE /api/v1/users/{id}` - Manage individual users

- `GET /api/v1/departments` - List departments
- `POST /api/v1/departments` - Create new department
- `GET/PUT/DELETE /api/v1/departments/{id}` - Manage departments

- `GET /api/v1/classes` - List classes with filtering
- `POST /api/v1/classes` - Create new class
- `GET/PUT/DELETE /api/v1/classes/{id}` - Manage classes

- `GET /api/v1/sessions` - List sessions with filtering by class, status, date range
- `POST /api/v1/sessions` - Create new session
- `GET/PUT /api/v1/sessions/{id}` - Manage sessions
- `POST /api/v1/sessions/{id}/start` - Start a session (activates attendance)
- `POST /api/v1/sessions/{id}/end` - End a session (marks absent students)
- `GET /api/v1/sessions/{id}/qr-code` - Get QR code for session attendance

### Attendance Management
- `POST /api/v1/attendance/mark-qr` - Mark attendance via QR code scan
- `POST /api/v1/attendance/mark-gps` - Mark attendance via GPS location
- `POST /api/v1/attendance/mark-manual` - Manual attendance entry
- `GET /api/v1/attendance` - List attendance records with filtering

### Reports and Analytics
- `GET /api/v1/reports/attendance-summary` - Get attendance statistics
- `GET /api/v1/reports/class-attendance` - Get detailed class attendance report
- `GET /api/v1/reports/export` - Export reports as PDF or CSV

## Sample Data

The application includes sample data for testing:

- **Departments**: Computer Science, Mathematics, Physics
- **Users**: Admin, teachers (John Smith, Jane Doe), students (Alice, Bob, Carol)
- **Classes**: Data Structures (CS301), Linear Algebra (MATH201)
- **Sessions**: Past, current, and future sessions for testing different scenarios

## Authentication & Security

- Password hashing using SHA-256
- Input validation with Pydantic models
- CORS enabled for web client integration
- Role-based access control (admin, teacher, student, department_head)

## Business Rules

### Attendance Status Logic
- **Present**: Check-in within 5 minutes of session start
- **Late**: Check-in 6-15 minutes after start
- **Absent**: No check-in or check-in >15 minutes late

### GPS Geofencing
- Location accuracy must be ≤50 meters
- Must be within configured geofence radius of session location
- Default geofence radius: 50 meters (configurable 10-500m)

### QR Code Security
- Auto-regenerates every 60 seconds for active sessions
- Session must be in "active" status for QR scanning
- One-time use per student per session

### Data Integrity
- Unique constraints on email, enrollment ID, department codes, class codes
- Prevent duplicate attendance records per session/student
- Cascade rules for department/class relationships
- Soft delete for users with attendance history

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **In-Memory Storage**: Dict-based storage for development/testing
- **Pydantic**: Data validation and serialization
- **Modular Design**: Separation of routes, services, and data models

## Development

The codebase follows clean architecture principles:

- `src/routes/` - API endpoint definitions
- `src/services/` - Business logic and data operations  
- `src/schemas.py` - Request/response models with validation
- `src/database.py` - In-memory data store management
- `src/models.py` - Data model definitions

## Environment Variables

Create a `.env` file for configuration:

```env
APP_BASE_PATH=""  # Optional API path prefix
```

## Production Deployment

For production deployment:

1. Replace in-memory storage with persistent database (PostgreSQL recommended)
2. Implement proper authentication/authorization (JWT tokens)
3. Add proper logging and monitoring
4. Configure reverse proxy (nginx) for static file serving
5. Set up SSL/TLS certificates
6. Configure environment-specific settings