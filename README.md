# SchoolAlert API

Student attendance monitoring and notification system with dispute handling and alert preferences.

## Features

- **Student Management**: Create, read, update student records with contact information
- **Attendance Tracking**: Record and monitor student attendance with various statuses (present, absent, tardy, excused)
- **Dispute System**: Handle attendance disputes with approval workflow
- **Notification Preferences**: Configure alert preferences for different notification types and channels
- **Real-time Monitoring**: Query attendance patterns and generate reports

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t schoolalert-api .
docker run -p 8000:8000 schoolalert-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API docs**: http://localhost:8000/docs
- **OpenAPI spec**: http://localhost:8000/openapi.json

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student information
- `GET /api/v1/students/{student_id}/attendance` - Get student attendance history

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Create attendance record
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record

### Disputes
- `GET /api/v1/disputes` - List attendance disputes
- `POST /api/v1/disputes` - Create attendance dispute
- `GET /api/v1/disputes/{dispute_id}` - Get dispute details
- `PUT /api/v1/disputes/{dispute_id}` - Update dispute status

### Notification Preferences
- `GET /api/v1/notification-preferences` - List notification preferences
- `POST /api/v1/notification-preferences` - Create notification preference
- `GET /api/v1/notification-preferences/{preference_id}` - Get preference details
- `PUT /api/v1/notification-preferences/{preference_id}` - Update preference
- `DELETE /api/v1/notification-preferences/{preference_id}` - Delete preference

## Sample Data

The application automatically creates sample data on startup:
- 4 sample students across 2 schools
- Recent attendance records with various statuses
- Sample dispute record
- Notification preferences for demonstration

## Configuration

Environment variables can be set via `.env` file:
- `APP_BASE_PATH`: Base path for the application (default: empty)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)
- `CORS_ORIGINS`: CORS allowed origins (default: *)

## Data Storage

This application uses in-memory storage for simplicity. All data is reset when the application restarts. For production use, integrate with a persistent database.

## Business Logic

### Student Management
- Student numbers must be unique across the system
- Students can be active or inactive
- Emergency contact information is optional but recommended

### Attendance Rules
- One attendance record per student per date per period
- Attendance dates cannot be in the future
- Status options: present, absent, tardy, excused

### Dispute Workflow
- One dispute allowed per attendance record
- Disputes start in "pending" status
- Can be approved, rejected, or closed
- Resolution timestamp is automatically set for final states

### Notification Preferences
- One preference per student per notification type
- Supports SMS, email, or both channels
- Quiet hours and delay settings available
- Four notification types: absence_alert, tardy_alert, attendance_confirmation, weekly_summary

## Development

The application follows a clean architecture with:
- **FastAPI** for the web framework
- **Pydantic** for data validation
- **In-memory storage** for data persistence
- **Modular structure** with separate routes, services, and schemas

Key files:
- `src/main.py` - Application setup and configuration
- `src/routes/api.py` - API route handlers
- `src/services/core.py` - Business logic and data operations
- `src/schemas.py` - Request/response models
- `src/database.py` - In-memory storage management