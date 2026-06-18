# Student Onboarding Platform API

API for student registration, profile creation, and administrative review.

## Features

- Student account registration and email verification
- Multi-step profile creation with wizard support
- Emergency contact management
- Document upload and verification
- Administrative review workflow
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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t student-onboarding-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List all students with filtering and pagination
- `POST /api/v1/students` - Register a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student
- `POST /api/v1/students/{student_id}/verify` - Verify student email

### Profiles
- `GET /api/v1/profiles` - List all profiles with filtering
- `POST /api/v1/profiles` - Create a new profile
- `GET /api/v1/profiles/{profile_id}` - Get profile by ID
- `PUT /api/v1/profiles/{profile_id}` - Update profile
- `DELETE /api/v1/profiles/{profile_id}` - Delete profile
- `POST /api/v1/profiles/{profile_id}/submit` - Submit profile for review
- `POST /api/v1/profiles/{profile_id}/review` - Approve or reject profile

### Emergency Contacts
- `GET /api/v1/emergency-contacts` - List emergency contacts
- `POST /api/v1/emergency-contacts` - Create emergency contact
- `GET /api/v1/emergency-contacts/{contact_id}` - Get contact by ID
- `PUT /api/v1/emergency-contacts/{contact_id}` - Update contact
- `DELETE /api/v1/emergency-contacts/{contact_id}` - Delete contact

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{document_id}` - Get document by ID
- `DELETE /api/v1/documents/{document_id}` - Delete document
- `POST /api/v1/documents/{document_id}/verify` - Verify or reject document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage for demonstration purposes. Data will be reset when the application restarts.

## Sample Data

The application is seeded with sample data on startup:
- 3 students (2 verified, 1 pending)
- 2 profiles (1 approved, 1 submitted)
- 3 emergency contacts
- 4 documents (2 verified, 2 pending)