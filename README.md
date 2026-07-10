# Student Registration Platform API

A FastAPI-based student registration and profile management platform with authentication and onboarding features.

## Features

- **Student Registration**: Email-based registration with verification codes
- **Authentication**: Login/logout with JWT tokens  
- **Profile Management**: Complete student profiles with personal info, education, and preferences
- **Photo Upload**: S3-compatible photo upload with presigned URLs
- **Admin Dashboard**: Student management with filtering and status updates
- **Profile Completion Tracking**: Percentage-based completion system

## Quick Start

### Using Docker

1. Build and run the container:
```bash
docker build -t student-registration .
docker run -p 8000:8000 student-registration
```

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

## API Documentation

- **Interactive API Docs**: `http://localhost:8000/docs`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`

## Sample Data

The application comes pre-seeded with sample data:

### Admin Account
- **Email**: admin@university.edu
- **Password**: admin123

### Student Accounts  
- **Email**: john.doe@student.edu (Password: student123)
- **Email**: maria.garcia@student.edu (Password: student123)
- **Email**: alex.chen@student.edu (Password: student123)
- **Email**: sarah.johnson@student.edu (Password: student123)

## Key Endpoints

### Authentication
- `POST /api/v1/auth/register` - Initiate registration
- `POST /api/v1/auth/verify-email` - Verify email with code
- `POST /api/v1/auth/set-password` - Set password after verification
- `POST /api/v1/auth/login` - Login with credentials
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/refresh` - Refresh JWT token

### Profile Management
- `GET /api/v1/profile` - Get current user's profile
- `PUT /api/v1/profile` - Update profile information
- `GET /api/v1/profile/completion` - Get completion status
- `PATCH /api/v1/profile/preferences` - Update user preferences

### Photo Upload
- `POST /api/v1/profile/photo/upload-url` - Get upload URL
- `POST /api/v1/profile/photo/confirm` - Confirm upload completion

### Admin Functions
- `GET /api/v1/students` - List students with filtering
- `GET /api/v1/students/{id}` - Get student details
- `PATCH /api/v1/students/{id}` - Update student status

## Data Model

The application uses an in-memory data store with the following entities:

- **Users**: Authentication and basic user info
- **Profiles**: Detailed student profiles and preferences
- **EmailVerifications**: Email verification codes and status
- **StatusHistories**: Audit trail of status changes
- **UploadUrls**: Temporary photo upload URLs

## Profile Completion

The system tracks profile completion based on:
- **Personal Info** (40%): Name, date of birth, country
- **Contact Info** (20%): Phone number
- **Education** (30%): Education level, institution, field of study
- **Profile Photo** (10%): Uploaded photo

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for API endpoints (default: empty)

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Dict-based storage for demo purposes
- **JWT Authentication**: Token-based authentication (simplified)
- **RESTful API**: Following OpenAPI 3.0 specification

## Development Notes

This is a demonstration application using in-memory storage. For production use, consider:

- Replace in-memory storage with a proper database (PostgreSQL, MongoDB)
- Implement proper JWT handling with secrets and expiration
- Add email service integration for verification codes
- Set up proper S3 or cloud storage for file uploads
- Add comprehensive logging and monitoring
- Implement rate limiting and security measures