# Parent Attendance Viewing System API

A FastAPI-based system for parents to securely view their child's attendance records with real-time notifications and reporting capabilities.

## Features

- **Secure Authentication**: Access code-based login with JWT tokens
- **Attendance Tracking**: View detailed attendance records with filtering and pagination
- **Summary Statistics**: Get attendance rates, punctuality metrics, and trend analysis
- **Report Generation**: Create PDF/CSV reports for different time periods
- **Notification Management**: Configure alerts for absences, tardiness, and attendance trends
- **Data Import**: Bulk import attendance data from CSV/Excel files

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t parent-attendance-viewer .
docker run -p 8000:8000 parent-attendance-viewer
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc
- **OpenAPI Schema**: http://localhost:8000/openapi.json

## Authentication

The system uses access codes for parent authentication:

1. Parents receive unique 6-8 character access codes
2. Login with access code returns a JWT token
3. Include token in Authorization header: `Bearer <token>`

## Sample Access Codes

For testing, use these pre-seeded access codes:

- `EMJ2024` - Emma Johnson (Grade 5)
- `LIS2024` - Liam Smith (Grade 4) 
- `OLB2024` - Olivia Brown (Grade 6)

## Key Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login with access code
- `POST /api/v1/auth/logout` - Logout current session

### Attendance Data
- `GET /api/v1/students/{id}/attendance` - Get attendance records
- `GET /api/v1/students/{id}/attendance/summary` - Get summary statistics
- `GET /api/v1/students/{id}/attendance/trends` - Get trend analysis

### Reports
- `POST /api/v1/students/{id}/reports` - Generate attendance report

### Notifications
- `GET /api/v1/notifications/preferences` - Get notification settings
- `PUT /api/v1/notifications/preferences` - Update notification settings

### Admin
- `POST /api/v1/admin/imports` - Import attendance data
- `GET /api/v1/admin/imports/{id}` - Check import status

## Data Model

### Student
- Unique access codes for secure parent access
- Student number, name, and grade level

### Attendance Record
- Daily attendance status: present, absent, late, excused, early_departure
- Arrival/departure times with late minutes tracking
- Optional notes for context

### Notification Preferences
- Email and SMS alert configuration
- Separate settings for absence, tardiness, and trend alerts

## Business Rules

- **Attendance Rate**: (present + late days) / (total - excused days) × 100
- **Punctuality Rate**: on-time arrivals / total present days × 100
- **Late Threshold**: Arrivals after 8:30 AM
- **Trend Analysis**: 12-week rolling window with weekly aggregation
- **Report Expiration**: Generated reports expire after 24 hours

## Security Features

- JWT token authentication with 30-minute expiration
- Rate limiting on login attempts
- Input validation and sanitization
- CORS configuration for web frontend

## Error Handling

The API returns structured error responses:

```json
{
  "status_code": 422,
  "error_type": "validation_error",
  "message": "Invalid input",
  "details": {...}
}
```

## Development

### Project Structure

```
src/
├── main.py              # FastAPI application
├── database.py          # In-memory store
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add business logic functions to `services/core.py`
3. Create API routes in `routes/api.py`
4. Update the data model in `models.py` if needed

## Deployment

The application is containerized and ready for deployment to:

- AWS ECS/Fargate
- Google Cloud Run
- Azure Container Instances
- Kubernetes clusters

Set environment variables in production:

```bash
APP_BASE_PATH="/attendance"  # Optional path prefix
JWT_SECRET="your-secure-secret-key"
```

## Support

For questions or issues, please refer to the API documentation or contact the development team.