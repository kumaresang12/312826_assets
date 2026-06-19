# Attendance Tracking API

API for facial recognition and geofencing-based attendance tracking system.

## Features

- User management (students, teachers, administrators)
- Class session management with geofencing
- Attendance tracking with multiple verification methods (facial, manual, geofence)
- Dashboard statistics and reporting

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
docker build -t attendance-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 attendance-api
```

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Authentication
- `POST /api/v1/auth/login` - User login

### Users
- `GET /api/v1/users` - List users with filtering
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user details
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user

### Sessions
- `GET /api/v1/sessions` - List sessions with filtering
- `POST /api/v1/sessions` - Create a new session
- `GET /api/v1/sessions/{session_id}` - Get session details
- `PUT /api/v1/sessions/{session_id}` - Update session
- `DELETE /api/v1/sessions/{session_id}` - Delete session

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Mark attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance details
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance

### Geofences
- `GET /api/v1/geofences` - List geofences
- `POST /api/v1/geofences` - Create a new geofence
- `GET /api/v1/geofences/{geofence_id}` - Get geofence details
- `PUT /api/v1/geofences/{geofence_id}` - Update geofence
- `DELETE /api/v1/geofences/{geofence_id}` - Delete geofence

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Sample Credentials

| Role | Email | Password |
|------|-------|----------|
| Administrator | admin@university.edu | admin123 |
| Teacher | john.smith@university.edu | teacher123 |
| Teacher | maria.garcia@university.edu | teacher123 |
| Student | alice.johnson@university.edu | student123 |
| Student | bob.williams@university.edu | student123 |
| Student | carol.davis@university.edu | student123 |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for the application | (empty) |