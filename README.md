# AJU Student Onboarding Platform API

API for student registration, document upload, course enrollment, and admin review workflow.

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t aju-onboarding .
```

2. Run the container:
```bash
docker run -p 8000:8000 aju-onboarding
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Health Check: `http://localhost:8000/api/v1/health`

## Default Credentials

### Admin User
- Email: `admin@aju.edu`
- Password: `Admin@123`

### Sample Students
- Email: `ahmed.rashid@student.aju.edu` / Password: `Student@123`
- Email: `fatima.hassan@student.aju.edu` / Password: `Student@123`
- Email: `mohammed.zahrani@student.aju.edu` / Password: `Student@123`

## Authentication

The API uses Bearer token authentication. After login, include the token in requests:

```bash
curl -H "Authorization: Bearer user_<user_id>" http://localhost:8000/api/v1/users/me
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new student
- `POST /api/v1/auth/login` - Login and get tokens
- `POST /api/v1/auth/refresh` - Refresh access token

### Users
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update current user profile

### Courses
- `GET /api/v1/courses` - List all courses
- `POST /api/v1/courses` - Create course (admin only)
- `GET /api/v1/courses/{id}` - Get course details
- `PUT /api/v1/courses/{id}` - Update course (admin only)
- `DELETE /api/v1/courses/{id}` - Delete course (admin only)

### Documents
- `GET /api/v1/documents` - List user's documents
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `DELETE /api/v1/documents/{id}` - Delete document

### Applications
- `GET /api/v1/applications` - List applications
- `POST /api/v1/applications` - Create application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `POST /api/v1/applications/{id}/submit` - Submit application
- `POST /api/v1/applications/{id}/review` - Review application (admin only)

### Admin
- `GET /api/v1/admin/users` - List all users
- `GET /api/v1/admin/users/{id}` - Get user details
- `GET /api/v1/admin/audit-logs` - List audit logs
- `GET /api/v1/admin/dashboard/stats` - Get dashboard statistics

## Password Policy

Passwords must contain:
- At least 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (!@#$%^&*(),.?":{}|<>)

## Application Workflow

1. Student registers account
2. Student uploads required documents (ID_PROOF, ADDRESS_PROOF, EDUCATIONAL_CERTIFICATE)
3. Student creates application selecting a course
4. Student submits application (requires all 3 document types)
5. Admin reviews and approves/rejects application
6. If approved, enrollment is created automatically