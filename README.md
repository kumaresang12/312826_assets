# Student Onboarding Platform API

REST API for student and guardian registration, document management, payments, and course enrollment.

## Features

- **User Management**: Student, guardian, and admin user registration and management
- **Document Management**: Upload and verification of academic documents (transcripts, ID, medical records, guardian consent)
- **Course Management**: Course creation, enrollment capacity tracking, and prerequisite management
- **Enrollment System**: Student course enrollment with approval workflow and capacity limits
- **Payment Processing**: Tuition, application fees, and payment tracking with multiple payment methods

## Quick Start

### Using Docker

```bash
# Build and run the application
docker build -t student-onboarding-api .
docker run -p 8000:8000 student-onboarding-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI/Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Users
- `GET /api/v1/users` - List users with filtering by role and status
- `POST /api/v1/users` - Create new user (student, guardian, or admin)
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user information
- `DELETE /api/v1/users/{id}` - Delete user

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload new document (multipart/form-data)
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document status/verification
- `DELETE /api/v1/documents/{id}` - Delete document

### Courses
- `GET /api/v1/courses` - List courses with filtering by category, level, availability
- `POST /api/v1/courses` - Create new course
- `GET /api/v1/courses/{id}` - Get course details
- `PUT /api/v1/courses/{id}` - Update course information
- `DELETE /api/v1/courses/{id}` - Deactivate course

### Enrollments
- `GET /api/v1/enrollments` - List enrollments with filtering
- `POST /api/v1/enrollments` - Create new enrollment
- `GET /api/v1/enrollments/{id}` - Get enrollment details
- `PUT /api/v1/enrollments/{id}` - Update enrollment status
- `DELETE /api/v1/enrollments/{id}` - Cancel enrollment

### Payments
- `GET /api/v1/payments` - List payments with filtering
- `POST /api/v1/payments` - Create new payment
- `GET /api/v1/payments/{id}` - Get payment details
- `PUT /api/v1/payments/{id}` - Update payment status

## Data Models

### User
- Supports student, guardian, and admin roles
- Guardian relationships for students under 18
- Email verification and status tracking

### Document
- Four document types: transcript, id_document, medical_record, guardian_consent
- Verification workflow with admin approval
- File upload with expiry date tracking

### Course
- Categorized by subject (mathematics, science, language, arts, elective)
- Three difficulty levels (beginner, intermediate, advanced)
- Prerequisite system and enrollment capacity management

### Enrollment
- Multi-step approval process
- Automatic enrollment number generation (ENR-YYYYMMDD-NNN)
- Capacity validation and prerequisite checking

### Payment
- Multiple payment types (tuition, application fees, material fees, late fees)
- Payment method tracking (credit card, bank transfer, etc.)
- Automatic payment number generation (PAY-YYYYMMDD-NNN)

## Sample Data

The application includes seed data with:
- 1 admin user
- 1 guardian user  
- 2 student users (one linked to guardian)
- 3 sample courses (Math, Chemistry, English)
- Sample enrollments and payments

## Business Rules

- Students under 18 require guardian approval for enrollments
- Course enrollment validates prerequisites and capacity limits
- Document verification requires admin role
- Payment processing includes transaction fee tracking
- Enrollment numbers and payment numbers are auto-generated with date prefixes

## Environment Variables

Create a `.env` file for configuration:

```
APP_BASE_PATH=""
DEBUG=false
LOG_LEVEL=info
```

## Technology Stack

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **Uvicorn** - ASGI server
- **In-Memory Storage** - No external database dependencies

## Development

The application uses in-memory storage for simplicity. All data is reset when the application restarts. For production use, integrate with a proper database system.