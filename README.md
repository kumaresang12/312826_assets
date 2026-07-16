# Student Learning Platform API

A FastAPI-based backend for student registration, onboarding, and course management with OAuth support.

## Features

- User registration with email/password
- OAuth authentication (Google, Microsoft, Apple)
- Email verification system
- Multi-stage onboarding process
- Course catalog with search and filtering
- Course enrollment management
- In-memory data storage for demo purposes

## Quick Start

### Using Python

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

### Using Docker

1. Build the image:
```bash
docker build -t student-learning-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-learning-platform
```

## API Documentation

Once the server is running, visit:
- Interactive docs: http://localhost:8000/docs
- OpenAPI spec: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `GET /api/v1/auth/oauth/{provider}/authorize` - OAuth authorization
- `POST /api/v1/auth/oauth/{provider}/callback` - OAuth callback
- `POST /api/v1/auth/verify-email` - Email verification

### Users
- `GET /api/v1/users/{id}` - Get user profile
- `PUT /api/v1/users/{id}` - Update user profile

### Onboarding
- `GET /api/v1/onboarding/progress` - Get onboarding progress
- `POST /api/v1/onboarding/stage/{stage_number}` - Complete onboarding stage
- `POST /api/v1/onboarding/complete` - Complete onboarding

### Courses
- `GET /api/v1/courses` - List courses with filtering
- `GET /api/v1/courses/{id}` - Get course details

### Enrollments
- `GET /api/v1/enrollments` - List user enrollments
- `POST /api/v1/enrollments` - Enroll in course
- `PUT /api/v1/enrollments/{id}` - Update enrollment status
- `DELETE /api/v1/enrollments/{id}` - Delete enrollment

## Data Models

### User Account States
- `registered` - User registered but email not verified
- `verified` - Email verified but onboarding not started
- `onboarding` - In progress with onboarding
- `active` - Fully onboarded and active

### Course Categories
- `programming` - Programming and software development
- `design` - UI/UX design and graphics
- `business` - Business and management
- `science` - Science and research
- `language` - Language learning

### Enrollment Status
- `active` - Currently enrolled and learning
- `completed` - Successfully completed the course
- `dropped` - Dropped out of the course

## Sample Data

The application seeds itself with:
- 3 sample users with different account states
- 5 sample courses across different categories and levels
- Realistic data for testing all endpoints

## Architecture

- **Framework**: FastAPI with Pydantic v2
- **Storage**: In-memory dictionary (for demo purposes)
- **Authentication**: Password hashing with Argon2
- **Validation**: Pydantic models with comprehensive validation
- **CORS**: Enabled for all origins (development setup)

## Development

The application uses an in-memory store that resets on restart. For production, replace the storage layer with a proper database while keeping the same service interface.

## Environment Variables

Copy `.env.example` to `.env` and customize:
- `APP_BASE_PATH` - Base URL path for deployment
- `DEBUG` - Enable debug mode
- `ENVIRONMENT` - Environment setting