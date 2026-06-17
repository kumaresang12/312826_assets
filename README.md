# Student Onboarding API

API for managing student onboarding with registration, document uploads, orientation scheduling, and admin dashboards.

## Features

- **Student Registration**: Create, update, and manage student records
- **Document Management**: Upload and review student documents (ID proof, transcripts, photos, medical forms)
- **Orientation Scheduling**: Create orientation sessions and manage student enrollments
- **Admin Dashboard**: View aggregated statistics and recent registrations

## Quick Start

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t student-onboarding-api .

# Run the container
docker run -p 8000:8000 student-onboarding-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Students
- `GET /api/v1/students` - List all students (with filtering, sorting, pagination)
- `POST /api/v1/students` - Register a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student information
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{document_id}` - Get document details
- `PUT /api/v1/documents/{document_id}` - Update document status
- `DELETE /api/v1/documents/{document_id}` - Delete a document

### Orientation Sessions
- `GET /api/v1/orientation-sessions` - List orientation sessions
- `POST /api/v1/orientation-sessions` - Create an orientation session
- `GET /api/v1/orientation-sessions/{session_id}` - Get session details
- `PUT /api/v1/orientation-sessions/{session_id}` - Update orientation session
- `DELETE /api/v1/orientation-sessions/{session_id}` - Delete orientation session

### Enrollments
- `POST /api/v1/orientation-sessions/{session_id}/enrollments` - Enroll student in orientation
- `PUT /api/v1/enrollments/{enrollment_id}` - Update enrollment status
- `DELETE /api/v1/enrollments/{enrollment_id}` - Remove enrollment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once the application is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Data Model

### Student Status Flow
1. `pending` - Initial registration
2. `documents_submitted` - All required documents uploaded
3. `orientation_scheduled` - Enrolled in an orientation session
4. `completed` - Onboarding complete

### Document Types
- `id_proof` - Government ID or passport
- `transcript` - Academic transcripts
- `photo` - Student photo
- `medical_form` - Medical history form
- `other` - Other documents

### Document Review Status
- `pending_review` - Awaiting review
- `approved` - Document approved
- `rejected` - Document rejected

### Orientation Session Status
- `scheduled` - Session is scheduled
- `in_progress` - Session currently ongoing
- `completed` - Session has ended
- `cancelled` - Session was cancelled

### Enrollment Attendance Status
- `enrolled` - Student is enrolled
- `attended` - Student attended the session
- `no_show` - Student did not attend