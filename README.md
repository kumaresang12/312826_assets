# Student Onboarding System API

API for student registration, profile management, and admin review workflows.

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

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:

```bash
docker build -t student-onboarding-system .
docker run -p 8000:8000 student-onboarding-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Credentials

### Admin User
- Email: `admin@university.edu`
- Password: `Admin123!`

### Sample Student Users
- Email: `john.smith@student.edu` (Approved)
- Email: `sarah.johnson@student.edu` (Pending Review)
- Email: `michael.chen@student.edu` (Rejected)
- Email: `emily.davis@student.edu` (Draft)
- Password for all: `Student123!`

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new student
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/refresh-token` - Refresh access token

### Student Profile
- `GET /api/v1/profiles` - Get own profile
- `POST /api/v1/profiles` - Create/update profile
- `POST /api/v1/profiles/submit` - Submit for review
- `GET /api/v1/profiles/status` - Get profile status

### Admin
- `GET /api/v1/admin/profiles` - List profiles for review
- `GET /api/v1/admin/profiles/{id}` - Get profile details
- `POST /api/v1/admin/profiles/{id}/approve` - Approve profile
- `POST /api/v1/admin/profiles/{id}/reject` - Reject profile
- `GET /api/v1/admin/audit-logs` - List audit logs
- `GET /api/v1/admin/dashboard/stats` - Dashboard statistics

### Health
- `GET /api/v1/health` - Health check

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for reverse proxy | (empty) |

## Password Requirements

- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 number
- At least 1 special character (!@#$%^&*)