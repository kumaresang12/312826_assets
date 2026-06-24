# Umbrella Corporation Student Onboarding Platform

API for student self-registration, email verification, authentication, and profile management.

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
docker build -t umbrella-onboarding .
docker run -p 8000:8000 umbrella-onboarding
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Authentication
- `POST /api/v1/auth/register` - Register a new student
- `POST /api/v1/auth/verify-email` - Verify email with OTP
- `POST /api/v1/auth/resend-otp` - Resend OTP
- `POST /api/v1/auth/login` - Student login
- `POST /api/v1/auth/logout` - Student logout

### Students
- `GET /api/v1/students/{student_id}` - Get student profile
- `PATCH /api/v1/students/{student_id}` - Update student profile
- `POST /api/v1/students/{student_id}/upload-photo` - Upload profile photo

### Departments
- `GET /api/v1/departments` - List all departments

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs (with optional filters)

## Sample Data

The application is pre-seeded with sample data:

### Verified Students (can login)
| Email | Password | Department |
|-------|----------|------------|
| alice.johnson@umbrella.com | Password123! | IT |
| bob.smith@umbrella.com | Secure456! | HR |
| carol.white@umbrella.com | Finance789! | Finance |

### Pending Verification
| Email | Test OTP |
|-------|----------|
| david.brown@umbrella.com | 123456 |

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Registration Flow

1. `POST /api/v1/auth/register` with student details
2. Check console/logs for OTP (simulated email)
3. `POST /api/v1/auth/verify-email` with email and OTP
4. `POST /api/v1/auth/login` to get access token

## Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (!@#$%^&*(),.?":{}|<>)

## Phone Format

Phone numbers must be in E.164 format: `+14155551234`