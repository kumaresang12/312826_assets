# Student Registration & Profile Management API

API for student registration, email verification, authentication, and profile management.

## Features

- Student registration with email verification
- Email verification with 24-hour expiring tokens
- Secure login with account lockout (5 failed attempts = 30 min lock)
- Session management with httpOnly cookies
- Profile management (view, update)
- Password change functionality
- Login history tracking

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t student-registration-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-registration-api
```

## API Documentation

Once running, access:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Default Test Users

The application seeds with sample data:

| Email | Password | Status |
|-------|----------|--------|
| john.doe@university.edu | Password123 | Verified, Active |
| jane.smith@university.edu | SecurePass1 | Unverified |
| bob.wilson@university.edu | TestPass99 | Verified, Locked |

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new student
- `POST /api/v1/auth/verify-email` - Verify email with token
- `POST /api/v1/auth/resend-verification` - Resend verification email
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/session` - Get current session

### Profile Management
- `GET /api/v1/students/profile` - Get profile
- `PUT /api/v1/students/profile` - Update profile
- `GET /api/v1/students/profile/exists` - Check if email exists
- `POST /api/v1/students/profile/change-password` - Change password
- `GET /api/v1/students/login-history` - Get login history

### Health
- `GET /api/v1/health` - Health check

## Password Requirements

- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number

## Security Features

- Passwords hashed with PBKDF2-SHA256
- Account lockout after 5 failed login attempts (30 min)
- Email verification tokens expire after 24 hours
- Session tokens in httpOnly cookies (30 min expiry)
- Rate limiting on verification email resend (3 per hour)