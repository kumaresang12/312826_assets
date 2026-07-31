# Student Onboarding Platform API

API for student registration, email verification, and profile management.

## Features

- Student registration with email verification
- Email verification with token-based authentication
- Student profile management
- Academic program management (CRUD)
- Student enrollment in programs
- Filtering, sorting, and pagination support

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

Or using uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t student-onboarding-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-platform
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Authentication
- `POST /api/v1/auth/register` - Register a new student
- `GET /api/v1/auth/verify?token={token}` - Verify email address
- `POST /api/v1/auth/resend-verification` - Resend verification email

### Students
- `GET /api/v1/students` - List all students (with filtering/pagination)
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student profile

### Programs
- `GET /api/v1/programs` - List all programs (with filtering/pagination)
- `POST /api/v1/programs` - Create a new program
- `GET /api/v1/programs/{id}` - Get program details
- `PUT /api/v1/programs/{id}` - Update program
- `DELETE /api/v1/programs/{id}` - Delete program

### Enrollments
- `GET /api/v1/enrollments` - List all enrollments (with filtering/pagination)
- `POST /api/v1/enrollments` - Create enrollment
- `GET /api/v1/enrollments/{id}` - Get enrollment details
- `PUT /api/v1/enrollments/{id}` - Update enrollment
- `DELETE /api/v1/enrollments/{id}` - Delete enrollment

## Query Parameters

### Student List
- `search` - Search by email, first name, or last name
- `status` - Filter by status (pending, verified, suspended)
- `sort_by` - Sort field (email, created_at, first_name, last_name)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Program List
- `search` - Search by name, code, or description
- `department` - Filter by department
- `degree_type` - Filter by degree type (bachelor, master, doctorate, certificate)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Enrollment List
- `student_id` - Filter by student ID
- `program_id` - Filter by program ID
- `status` - Filter by status (pending, active, completed, withdrawn)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Sample Data

The application comes pre-seeded with sample data including:
- 4 students (3 verified, 1 pending)
- 5 academic programs
- 4 enrollments

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## License

MIT