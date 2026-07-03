# SchoolAlert API

Real-time attendance monitoring and notification system for schools.

## Overview

SchoolAlert API provides a complete backend solution for tracking student attendance, managing disputes, and sending automated notifications to parents and guardians. The system supports multiple schools, students, and flexible notification preferences.

## Features

- **Student Management**: Create and manage student profiles with contact information
- **Attendance Tracking**: Record daily attendance with multiple status options (present, absent, tardy, excused)
- **Dispute Resolution**: Allow disputes on attendance records with approval workflow
- **Smart Notifications**: Automated alerts for absences and tardiness with customizable preferences
- **Multi-School Support**: Handle multiple schools within a single system
- **Real-time Monitoring**: Track attendance patterns and notification delivery status

## Quick Start

### Using Docker (Recommended)

1. **Build and run the container**:
   ```bash
   docker build -t schoolalert-api .
   docker run -p 8000:8000 schoolalert-api
   ```

2. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and search
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student information
- `GET /api/v1/students/{id}/attendance` - Get student attendance history

### Attendance Records
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Create attendance record
- `GET /api/v1/attendance/{id}` - Get specific attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance record

### Disputes
- `GET /api/v1/disputes` - List attendance disputes
- `POST /api/v1/disputes` - Create new dispute
- `GET /api/v1/disputes/{id}` - Get dispute details
- `PUT /api/v1/disputes/{id}` - Update dispute status

### Notifications
- `GET /api/v1/notifications` - List notification history
- `GET /api/v1/notifications/{id}` - Get notification details

### Notification Preferences
- `GET /api/v1/preferences/{student_id}` - Get student notification preferences
- `PUT /api/v1/preferences/{student_id}` - Update notification preferences

## Sample Data

The application includes sample data for demonstration:

- **5 Students** across 2 schools with realistic contact information
- **5 Attendance Records** showing different attendance statuses
- **2 Disputes** demonstrating the dispute resolution workflow
- **Notification Preferences** automatically created for each student
- **Automated Notifications** triggered by absence and tardy records

## Data Models

### Student
- Basic information (name, student number, grade level)
- Contact details (email, phone)
- Parent/guardian contact information
- School association and enrollment status

### Attendance Record
- Daily attendance status (present, absent, tardy, excused)
- Check-in times for present/tardy students
- Optional notes for context
- Automatic timestamp tracking

### Attendance Dispute
- Reference to disputed attendance record
- Dispute reason and requested status change
- Approval workflow with resolution tracking
- Automatic attendance record updates when approved

### Notifications
- Automated alerts for absences and tardiness
- Support for email and SMS channels
- Delivery status tracking
- Error handling and retry logic

### Notification Preferences
- Per-student customizable alert settings
- Channel preferences (email, SMS, or both)
- Weekly summary options
- Granular control over notification types

## Business Logic

### Attendance Recording
- Prevents duplicate records for same student/date
- Automatically triggers notifications for absences and tardiness
- Supports flexible status categories with optional check-in times

### Dispute Resolution
- Validates existence of referenced attendance records and students
- Prevents duplicate disputes for the same attendance record
- Automatically updates original attendance records when disputes are approved
- Maintains audit trail with resolution notes and timestamps

### Notification System
- Respects individual student notification preferences
- Falls back to student contact info if parent info unavailable
- Tracks delivery status and error conditions
- Supports both immediate alerts and scheduled summaries

## Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Base path for API deployment
APP_BASE_PATH=

# For subdirectory deployment (e.g., behind reverse proxy)
# APP_BASE_PATH=/schoolalert
```

### Deployment Notes

- **In-Memory Storage**: Uses RAM-based storage suitable for development and small deployments
- **Docker Ready**: Includes production-ready Dockerfile
- **CORS Enabled**: Configured for frontend integration
- **Static File Serving**: Ready for React/Vue.js frontend deployment
- **Health Checks**: Built-in endpoint for monitoring and load balancers

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application and static file serving
├── database.py          # In-memory store configuration
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API endpoint handlers
└── services/
    └── core.py         # Business logic and data operations
```

### Adding New Features

1. **Define Schemas**: Add Pydantic models in `schemas.py`
2. **Implement Logic**: Add business functions in `services/core.py`
3. **Create Routes**: Add API endpoints in `routes/api.py`
4. **Update Models**: Add collection keys in `models.py`

### API Testing

Use the interactive documentation at `/docs` or tools like curl:

```bash
# Create a student
curl -X POST http://localhost:8000/api/v1/students \
  -H "Content-Type: application/json" \
  -d '{
    "school_id": "550e8400-e29b-41d4-a716-446655440001",
    "student_number": "2024999",
    "first_name": "Test",
    "last_name": "Student",
    "grade_level": "10"
  }'

# Record attendance
curl -X POST http://localhost:8000/api/v1/attendance \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "STUDENT_ID_FROM_ABOVE",
    "date": "2024-01-15",
    "status": "present",
    "check_in_time": "08:30:00"
  }'
```

## License

This project is provided as-is for educational and development purposes.