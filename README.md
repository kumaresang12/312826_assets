# Student Onboarding Platform API

A FastAPI-based student registration, profile management, and course enrollment system.

## Features

- **Student Management**: Create and manage student profiles with comprehensive information
- **Program Administration**: Handle different program types (undergraduate, graduate, professional, certificate)
- **Course Enrollment**: Course search, registration, and waitlist management
- **Document Management**: Upload and verify student documents with status tracking
- **Dashboard Analytics**: Real-time statistics and completion tracking

## Quick Start

### Prerequisites

- Python 3.11+
- Docker (optional)

### Local Development

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd student-onboarding-platform
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the API:**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker Deployment

```bash
docker build -t student-onboarding-platform .
docker run -p 8000:8000 student-onboarding-platform
```

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and search
- `POST /api/v1/students` - Create new student profile
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student profile

### Programs
- `GET /api/v1/programs` - List available programs
- `GET /api/v1/programs/{id}` - Get program details

### Courses
- `GET /api/v1/courses` - Search and filter courses by term

### Registrations
- `GET /api/v1/registrations` - List student registrations
- `POST /api/v1/registrations` - Register for a course
- `DELETE /api/v1/registrations/{id}` - Drop a course

### Documents
- `GET /api/v1/documents` - List student documents
- `POST /api/v1/documents` - Upload document
- `PATCH /api/v1/documents/{id}/verify` - Verify or reject document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Model

### Student Profile
- Personal information (name, DOB, contact details)
- Academic program association
- Profile completion tracking
- Status management (pending, active, complete, hold)

### Course Registration
- Enrollment with capacity management
- Automatic waitlist handling
- Prerequisites validation
- Term-based organization

### Document Verification
- Multi-type document support (identity, transcript, diploma, etc.)
- Upload with file validation
- Verification workflow with approval/rejection

## Business Rules

- **Email Uniqueness**: Each student must have a unique email address
- **Registration Limits**: Students cannot register for the same course twice
- **Capacity Management**: Automatic waitlist when courses reach capacity
- **Profile Completion**: Calculated based on required field completion
- **Document Validation**: File size (10MB max) and type restrictions (PDF, JPG, PNG)

## Sample Data

The application includes seed data with:
- 4 academic programs across different types
- 4 courses with realistic scheduling
- 4 student profiles with varying completion status
- Proper relationships between students, programs, and courses

## Environment Configuration

Create a `.env` file for customization:
```bash
APP_BASE_PATH=/student-portal
PORT=8080
```

## Development Notes

- Uses in-memory storage for simplicity (data resets on restart)
- Implements full pagination for list endpoints
- Includes comprehensive error handling and validation
- Supports file upload with multipart/form-data
- CORS enabled for frontend integration

For production deployment, consider implementing persistent storage and authentication mechanisms.