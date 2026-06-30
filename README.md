# Student Onboarding API

API for student registration and onboarding management.

## Features

- Multi-step student registration workflow
- Email verification with token/code
- Program management
- Admin dashboard with statistics
- Student export to CSV
- Admissions push management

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t student-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-api
```

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Registration Flow

- `POST /api/v1/registrations/initiate` - Start registration with email and CAPTCHA
- `POST /api/v1/registrations/verify-email` - Verify email with token or code
- `GET /api/v1/registrations/{session_id}` - Get registration session state
- `PUT /api/v1/registrations/{session_id}/personal-info` - Update personal info (Step 2)
- `PUT /api/v1/registrations/{session_id}/education` - Update education (Step 3)
- `PUT /api/v1/registrations/{session_id}/program-interest` - Update program interest (Step 4)
- `POST /api/v1/registrations/{session_id}/submit` - Submit registration (Step 5)

### Programs

- `GET /api/v1/programs` - List programs
- `POST /api/v1/programs` - Create program
- `GET /api/v1/programs/{program_id}` - Get program
- `PUT /api/v1/programs/{program_id}` - Update program
- `DELETE /api/v1/programs/{program_id}` - Delete program

### Admin

- `GET /api/v1/admin/students` - List students (paginated, filterable)
- `GET /api/v1/admin/students/{student_id}` - Get student details
- `DELETE /api/v1/admin/students/{student_id}` - Delete student (GDPR)
- `POST /api/v1/admin/students/{student_id}/retry-push` - Retry admissions push
- `GET /api/v1/admin/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/admin/failed-submissions` - List failed submissions
- `GET /api/v1/admin/students/export` - Export students to CSV

### Health

- `GET /api/v1/health` - Health check

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Sample Data

The application automatically seeds sample data on startup including:
- 5 programs (Computer Science, Business Administration, etc.)
- 3 students in various registration states
- 1 pending registration session

## Registration Workflow

1. **Initiate** - User provides email and CAPTCHA token
2. **Verify Email** - User enters verification code or clicks token link
3. **Personal Info** - User fills personal details (age >= 16 required)
4. **Education** - User provides educational background
5. **Program Interest** - User selects up to 3 programs
6. **Submit** - Registration is finalized, student record created

## Business Rules

- Email must be unique across sessions and students
- Applicant must be at least 16 years old
- Maximum 3 program interests per student
- Verification has 10 attempt limit
- Session expires after 24 hours
- Admissions push has 3 retry attempts maximum