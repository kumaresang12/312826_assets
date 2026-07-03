# Student Onboarding API

A complete FastAPI application for student registration, profile management, and onboarding workflow management.

## Features

- **Student Registration & Authentication**
  - User registration with email verification
  - Secure password hashing and authentication
  - JWT-like token-based sessions
  - Password reset functionality

- **Profile Management**
  - Complete student profile with academic information
  - Profile picture upload with validation
  - Profile completion tracking
  - Password change functionality

- **Onboarding Workflow**
  - Multi-step onboarding process
  - Progress tracking and completion percentage
  - Required and optional steps
  - Custom completion data storage

- **Audit Logging**
  - Comprehensive activity tracking
  - Filtered log retrieval
  - Security event monitoring
  - IP address and user agent tracking

## Tech Stack

- **Backend**: FastAPI with Python 3.11+
- **Storage**: In-memory dictionary (no database required)
- **Authentication**: Password hashing with secure tokens
- **File Upload**: Multipart form data with validation
- **Documentation**: Auto-generated OpenAPI/Swagger docs

## Quick Start

### Using Docker

```bash
# Build and run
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

The API will be available at:
- **API**: http://localhost:8000/api/v1
- **Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new student
- `POST /api/v1/auth/login` - Login student
- `POST /api/v1/auth/verify-email` - Verify email with token
- `POST /api/v1/auth/password/forgot` - Request password reset
- `POST /api/v1/auth/password/reset` - Reset password with token

### Student Management
- `GET /api/v1/students/{id}` - Get student profile
- `PUT /api/v1/students/{id}` - Update student profile
- `POST /api/v1/students/{id}/profile-picture` - Upload profile picture
- `PUT /api/v1/students/{id}/password` - Change password

### Onboarding
- `GET /api/v1/onboarding/steps` - Get onboarding steps
- `POST /api/v1/onboarding/steps/{step_id}/complete` - Complete step

### Audit Logs
- `GET /api/v1/audit-logs` - Get filtered audit logs

## Sample Data

The application automatically seeds sample data on startup:

- **Students**: 3 sample students with different academic programs
- **Onboarding Steps**: Default 5-step onboarding process
- **Audit Logs**: Sample activity logs for each student

## Configuration

Copy `.env.example` to `.env` and configure as needed:

```bash
cp .env.example .env
```

Key configuration options:
- `APP_BASE_PATH`: Base path for the API (for deployment behind reverse proxy)
- File upload limits and allowed types
- Email configuration (for production use)

## Data Models

### Student Profile
Complete student information including:
- Personal details (name, email, phone, date of birth)
- Academic information (program, year, GPA)
- Address information
- Profile completion tracking
- Email verification status

### Onboarding Steps
Configurable multi-step process with:
- Step ordering and descriptions
- Required vs optional steps
- Completion tracking with timestamps
- Custom completion data storage

### Audit Logging
Comprehensive activity tracking:
- All authentication events
- Profile updates and changes
- Security-sensitive actions
- IP addresses and user agents

## Security Features

- **Password Security**: SHA-256 hashing with random salts
- **Token-based Authentication**: Secure random tokens for sessions
- **Input Validation**: Pydantic models with comprehensive validation
- **File Upload Security**: Type and size validation for uploads
- **Audit Trail**: Complete logging of security events
- **Rate Limiting Ready**: Structure supports rate limiting implementation

## Development

### Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI app and configuration
├── database.py          # In-memory store management
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Adding New Features

1. **Add new endpoints**: Define in `src/routes/api.py`
2. **Add business logic**: Implement in `src/services/core.py`
3. **Add data models**: Update `src/schemas.py`
4. **Update collections**: Add to `src/models.py` ENTITY_KEYS

### Testing

Access the interactive API documentation at `/docs` to test all endpoints with sample data.

## Production Deployment

The application is production-ready with:
- Docker containerization
- Environment-based configuration
- Comprehensive error handling
- Security best practices
- Static file serving for frontend integration

For production use, consider adding:
- Database integration (PostgreSQL recommended)
- Redis for session storage
- Email service integration
- File storage service (AWS S3)
- Rate limiting middleware
- Monitoring and logging services