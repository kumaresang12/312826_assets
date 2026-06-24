# Student Onboarding Platform API

API for student registration, email verification, authentication, and onboarding management.

## Quick Start

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

Build and run with Docker:

```bash
docker build -t student-onboarding-api .
docker run -p 8000:8000 student-onboarding-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Authentication
- `POST /api/v1/auth/register` - Register a new student
- `POST /api/v1/auth/verify-email` - Verify email address
- `POST /api/v1/auth/resend-verification` - Resend verification email
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password

### Profile
- `GET /api/v1/profile/me` - Get current user profile
- `PUT /api/v1/profile/me` - Update current user profile

### Onboarding
- `GET /api/v1/onboarding/checklist` - Get onboarding checklist
- `POST /api/v1/onboarding/tasks/{task_id}/complete` - Complete onboarding task

### Notifications
- `GET /api/v1/notifications` - Get user notifications
- `POST /api/v1/notifications/{notification_id}/read` - Mark notification as read
- `POST /api/v1/notifications/read-all` - Mark all notifications as read

## Sample Users

The application seeds with sample users for testing:

| Email | Password | Status |
|-------|----------|--------|
| john.smith@university.edu | password123 | Verified, 50% onboarding |
| jane.doe@university.edu | securepass456 | Not verified |
| mike.johnson@university.edu | mypassword789 | Verified, 100% complete |

## Authentication

After logging in, include the access token in the Authorization header:

```
Authorization: Bearer <access_token>
```

Sessions expire after 30 minutes of inactivity.

## Rate Limiting

- Registration: 5 attempts per IP per hour