# Aju Student Registration API

A FastAPI-based REST API for student registration, course enrollment, and profile management.

## Features

- **Student Registration** - Register new students with course enrollment
- **Email Verification** - Email verification system for new accounts
- **Authentication** - JWT-based authentication with refresh tokens
- **Course Management** - CRUD operations for courses with filtering
- **Enrollment Management** - Track student course enrollments
- **Profile Management** - Update student profiles

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t aju-student-api .
docker run -p 8000:8000 aju-student-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once the server is running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Student Management
- `POST /api/v1/students/register` - Register new student
- `GET /api/v1/students/verify-email` - Verify student email
- `GET /api/v1/students/{id}` - Get student profile
- `PUT /api/v1/students/{id}` - Update student profile

### Authentication
- `POST /api/v1/auth/login` - Student login
- `POST /api/v1/auth/refresh` - Refresh JWT token

### Course Management
- `GET /api/v1/courses` - List courses with filters
- `POST /api/v1/courses` - Create new course
- `GET /api/v1/courses/{id}` - Get course details
- `PUT /api/v1/courses/{id}` - Update course
- `DELETE /api/v1/courses/{id}` - Delete course

### Enrollment Management
- `GET /api/v1/enrollments` - List enrollments with filters

## Sample Data

The application includes sample data for testing:

### Students
- Sarah Johnson (sarah.johnson@email.com) - Password: `SecurePass123!`
- Michael Chen (michael.chen@email.com) - Password: `MyPassword456!`

### Courses
- Full Stack Web Development (Technology, Intermediate)
- Python for Beginners (Technology, Beginner)
- Digital Marketing Mastery (Marketing, Intermediate)
- UX/UI Design Fundamentals (Design, Beginner)

## Business Rules

### Student Registration
- Must be at least 16 years old
- Email must be unique
- Password must contain: 8+ chars, uppercase, lowercase, number, special character
- Terms and conditions must be accepted
- Student is automatically enrolled in the specified course

### Course Management
- Course status is automatically computed based on start/end dates:
  - `upcoming`: start_date > today
  - `active`: start_date <= today <= end_date
  - `archived`: end_date < today
- Cannot delete courses with active enrollments
- Cannot reduce max_students below current enrollment count

### Enrollment Rules
- One enrollment per student per course
- Course enrollment limited by max_students
- When enrollment status changes to 'completed', completed_at is set

## Data Storage

This application uses in-memory storage for simplicity. Data is lost when the application restarts. In production, you would integrate with a persistent database like PostgreSQL.

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
APP_BASE_PATH=          # Base path for deployment (optional)
JWT_SECRET_KEY=         # Secret key for JWT tokens (production)
SMTP_HOST=             # Email server configuration (production)
# ... see .env.example for full list
```

## Development

### Project Structure

```
src/
├── __init__.py
├── database.py         # In-memory store setup
├── models.py          # Data model definitions
├── schemas.py         # Pydantic request/response models
├── main.py           # FastAPI application setup
├── routes/
│   └── api.py        # API route handlers
└── services/
    └── core.py       # Business logic and data operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add business logic functions to `core.py`
3. Create API routes in `api.py`
4. Update the data model in `models.py` if needed

## Testing

Test the API using the interactive documentation at `/docs` or with tools like curl or Postman.

Example student registration:

```bash
curl -X POST "http://localhost:8000/api/v1/students/register" \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.doe@email.com",
    "password": "SecurePass123!",
    "date_of_birth": "1995-01-15",
    "phone": "+1234567890",
    "course_id": "course-id-here",
    "terms_accepted": true
  }'
```

## Production Considerations

For production deployment, consider:

- Replace in-memory storage with PostgreSQL/MySQL
- Implement proper JWT token management with secret rotation
- Add rate limiting and request validation
- Configure HTTPS/TLS encryption
- Set up proper logging and monitoring
- Implement email sending for verification
- Add input sanitization and security headers
- Use environment-specific configuration