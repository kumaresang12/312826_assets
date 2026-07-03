# Student Portal API

A FastAPI application for student registration, profile management, and academic services.

## Features

- **User Authentication**: Registration, email verification, and login
- **Profile Management**: Complete student profiles with personal and academic information
- **User Preferences**: Customizable notifications, theme, and accessibility settings
- **Course Management**: Browse and search available courses by department and semester
- **Enrollment System**: Enroll in courses, view enrollment history, and track academic progress
- **Student Dashboard**: Centralized view of course stats, recent enrollments, and upcoming deadlines

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user account
- `POST /api/v1/auth/verify-email` - Verify email address with token
- `POST /api/v1/auth/login` - User login

### Profile Management
- `GET /api/v1/users/{id}/profile` - Get user profile
- `PUT /api/v1/users/{id}/profile` - Update user profile
- `GET /api/v1/users/{id}/preferences` - Get user preferences
- `PUT /api/v1/users/{id}/preferences` - Update user preferences

### Course Management
- `GET /api/v1/courses` - Get available courses (with filtering and pagination)
- `GET /api/v1/courses/{id}` - Get course details

### Enrollment System
- `GET /api/v1/enrollments` - Get user course enrollments
- `POST /api/v1/enrollments` - Enroll in a course
- `DELETE /api/v1/enrollments/{id}` - Drop course enrollment

### Dashboard
- `GET /api/v1/dashboard` - Get dashboard data for user

### System
- `GET /api/v1/health` - Health check endpoint

## Quick Start

### Prerequisites
- Python 3.11+
- pip

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd student-portal-api
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the Docker image:
```bash
docker build -t student-portal-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-portal-api
```

## Data Storage

This application uses in-memory storage for simplicity. All data is stored in Python dictionaries and will be reset when the application restarts. The following collections are used:

- **users**: User accounts and authentication data
- **user_profiles**: Extended user profile information
- **user_preferences**: User notification and display preferences  
- **courses**: Available academic courses
- **enrollments**: Student course enrollments

## Sample Data

The application automatically seeds sample data on startup, including:

- 3 sample users with complete profiles and preferences
- 5 courses across different departments (Computer Science, Mathematics, English, Physics, History)
- Various enrollment records demonstrating different statuses (enrolled, completed, waitlisted)

### Sample User Accounts

You can test the login functionality with these accounts:

- **Email**: `john.doe@university.edu`, **Password**: `SecurePassword123!`
- **Email**: `jane.smith@university.edu`, **Password**: `MySecretPass456@`
- **Email**: `mike.johnson@university.edu`, **Password**: `StrongPassword789#`

## API Documentation

Once the application is running, you can access:

- **Interactive API Documentation**: `http://localhost:8000/docs` (Swagger UI)
- **Alternative API Documentation**: `http://localhost:8000/redoc` (ReDoc)
- **OpenAPI JSON Schema**: `http://localhost:8000/openapi.json`

## Business Logic

### Password Requirements
- Minimum 12 characters
- Must contain uppercase, lowercase, number, and special character

### Email Verification
- Verification tokens expire after 24 hours
- Account must be verified before full access

### Account Security
- Account locks for 15 minutes after 5 failed login attempts
- Password hashing using SHA-256

### Course Enrollment
- Cannot enroll in the same course twice
- Cannot enroll if course is at maximum capacity
- Enrollment affects course capacity counters

### Profile Completeness
Profile is considered complete when these fields are filled:
- Phone number
- Date of birth  
- Academic program
- Major

## Environment Variables

Optional environment variables (see `.env.example`):

- `APP_BASE_PATH`: Base path prefix for the application (default: empty)
- `HOST`: Server host (default: 0.0.0.0)
- `PORT`: Server port (default: 8000)

## Development

### Project Structure

```
src/
├── __init__.py           # Package initialization
├── database.py           # In-memory data store
├── models.py            # Data model constants  
├── schemas.py           # Pydantic request/response models
├── main.py              # FastAPI application setup
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py
    └── core.py          # Business logic and data operations
```

### Adding New Features

1. Define request/response schemas in `src/schemas.py`
2. Add route handlers in `src/routes/api.py`  
3. Implement business logic in `src/services/core.py`
4. Update the data model constants in `src/models.py` if needed

## License

This project is licensed under the MIT License.