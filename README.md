# Student Onboarding Platform API

API for student registration, profile management, course enrollment, and onboarding workflows.

## Features

- **Student Management**: Registration, profile updates, email verification
- **Course Management**: Course catalog with categories, levels, and prerequisites  
- **Enrollment System**: Course enrollment with prerequisite validation and waitlist support
- **Document Management**: Upload and verification of student documents
- **Search & Filtering**: Advanced filtering and pagination across all entities

## Quick Start

### Local Development

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Server**
   ```bash
   python app.py
   ```
   
   Server starts at: http://localhost:8000

3. **API Documentation**
   - Swagger UI: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc

### Docker Deployment

```bash
docker build -t student-onboarding-platform .
docker run -p 8000:8000 student-onboarding-platform
```

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering
- `POST /api/v1/students` - Register new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student profile
- `POST /api/v1/students/{id}/verify-email` - Send email verification

### Courses
- `GET /api/v1/courses` - List courses with filtering
- `POST /api/v1/courses` - Create new course
- `GET /api/v1/courses/{id}` - Get course details
- `PUT /api/v1/courses/{id}` - Update course

### Enrollments
- `GET /api/v1/enrollments` - List enrollments with filtering
- `POST /api/v1/enrollments` - Enroll student in course
- `GET /api/v1/enrollments/{id}` - Get enrollment details
- `PUT /api/v1/enrollments/{id}` - Update enrollment status
- `DELETE /api/v1/enrollments/{id}` - Cancel enrollment

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update verification status

## Data Model

### Student
- Auto-generated student number (STU-NNNNNN)
- Email verification workflow
- Profile completion tracking
- Status management (pending, active, inactive, suspended)

### Course
- Unique course codes
- Category and level classification
- Prerequisites validation
- Enrollment capacity management

### Enrollment
- Auto-generated enrollment number (ENR-NNNNNN)
- Status tracking (pending, enrolled, waitlisted, completed, dropped)
- Prerequisite validation before enrollment
- Automatic waitlist when course is full

### Document
- File upload with metadata
- Verification workflow (pending, verified, rejected, expired)
- Document type classification

## Business Rules

- **Email Uniqueness**: Each student must have a unique email address
- **Course Prerequisites**: Students must complete prerequisites before enrolling
- **Enrollment Limits**: Courses with max_enrollment automatically waitlist excess students
- **Profile Completion**: Calculated based on filled optional fields
- **Document Verification**: Uploaded documents require verification before acceptance

## Sample Data

The application includes sample data:
- 4 students with various profile completion levels
- 4 courses across different categories and levels
- 5 enrollments demonstrating different scenarios
- Realistic names and course information

## Environment Variables

- `APP_BASE_PATH`: Base path for API routes (default: empty)
- `ENVIRONMENT`: Application environment (development/production)

## Technology Stack

- **Framework**: FastAPI with Pydantic v2
- **Storage**: In-memory data store
- **Documentation**: Auto-generated OpenAPI/Swagger
- **Validation**: Pydantic models with comprehensive validation rules