# Neo Student Onboarding API

API for student registration, email verification, profile creation, and authentication.

## Features

- User registration with email verification (OTP)
- Secure login with session management
- Student profile creation and management
- Education background tracking
- Notification preferences
- Dashboard statistics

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

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API documentation:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Docker

1. Build the image:
```bash
docker build -t neo-student-onboarding .
```

2. Run the container:
```bash
docker run -p 8000:8000 neo-student-onboarding
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register a new user
- `POST /api/v1/auth/verify-email` - Verify email with OTP
- `POST /api/v1/auth/resend-otp` - Resend OTP code
- `POST /api/v1/auth/login` - Login with email/password
- `POST /api/v1/auth/logout` - Logout and invalidate session

### Profiles
- `POST /api/v1/profiles` - Create a student profile
- `GET /api/v1/profiles` - List all profiles (with filtering/pagination)
- `GET /api/v1/profiles/{profile_id}` - Get a specific profile
- `PUT /api/v1/profiles/{profile_id}` - Update a profile
- `DELETE /api/v1/profiles/{profile_id}` - Delete a profile
- `POST /api/v1/profiles/{profile_id}/complete` - Complete profile setup

### Education & Preferences
- `GET /api/v1/profiles/{profile_id}/education` - Get education background
- `PUT /api/v1/profiles/{profile_id}/education` - Update education
- `GET /api/v1/profiles/{profile_id}/preferences` - Get notification preferences
- `PUT /api/v1/profiles/{profile_id}/preferences` - Update preferences

### Users
- `GET /api/v1/users/{user_id}` - Get user details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## Registration Flow

1. **Register** - Create account with email/password
2. **Verify Email** - Enter 6-digit OTP sent to email
3. **Create Profile** - Add personal information
4. **Complete Profile** - Add education details and accept terms

## Sample Credentials

The application is seeded with sample data. Use these verified accounts to test:

- Email: `alice.johnson@example.com` / Password: `SecurePass123!`
- Email: `bob.smith@example.com` / Password: `MyPassword456@`
- Email: `david.brown@example.com` / Password: `ValidPass101!`

## Password Requirements

- Minimum 12 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit
- At least one special character (!@#$%^&*(),.?":{}|<>)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for the application (for reverse proxy) | (empty) |

## Data Storage

This application uses an in-memory data store. Data is lost when the application restarts. For production use, implement persistent storage.