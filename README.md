# Student Onboarding Platform API

Complete student registration, verification, and admin review system built with FastAPI.

## Features

- **Student Registration**: Email-based registration with password security
- **Email Verification**: Secure token-based email verification with rate limiting
- **Admin Review System**: Comprehensive student application review workflow
- **Audit Logging**: Complete audit trail for all admin actions
- **Dashboard Analytics**: Real-time statistics for administrative oversight
- **Institution Management**: Support for multiple educational institutions

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t student-onboarding-platform .
docker run -p 8000:8000 student-onboarding-platform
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

- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## Core Workflows

### Student Registration Flow
1. Student submits registration with email, name, institution, and credentials
2. System validates uniqueness and generates secure verification token
3. Verification email sent with 24-hour expiration
4. Student verifies email to activate account
5. Admin reviews verified applications for approval/rejection

### Admin Review Process
- Filter students by status (pending, verified, approved, rejected)
- Search by name or email with full-text capabilities
- View detailed student profiles with complete audit history
- Approve/reject with administrative notes and reasons
- Dashboard provides real-time statistics and recent activity

### Security Features
- **Password Security**: Bcrypt hashing with configurable salt rounds
- **Token Security**: Cryptographically secure tokens with SHA-256 hashing
- **Rate Limiting**: Email verification limited to 3 requests per hour
- **Audit Trail**: Complete logging of all administrative actions
- **Input Validation**: Comprehensive request/response validation with Pydantic

## Data Model

### Student
- Registration details (email, name, institution, student ID)
- Status tracking (pending → verified → approved/rejected)
- Administrative notes and rejection reasons
- Timestamp tracking for all state changes

### Verification Tokens
- Secure token generation with SHA-256 hashing
- 24-hour expiration with automatic cleanup
- One-time use with constant-time verification

### Audit Logs
- Complete action history per student
- Admin identification and IP tracking
- Structured details for compliance reporting

## Configuration

Environment variables can be set via `.env` file:

```bash
APP_BASE_PATH=/student-portal  # Optional path prefix
ENVIRONMENT=production         # Environment identifier
```

## Architecture

- **FastAPI**: Modern async web framework with automatic OpenAPI documentation
- **In-Memory Storage**: Development-ready data persistence with full CRUD operations
- **Pydantic V2**: Request/response validation with enhanced type safety
- **Modular Design**: Clean separation of routes, services, and data models

## Production Considerations

For production deployment, consider:

- Database integration (PostgreSQL recommended)
- Email service integration (SendGrid, AWS SES)
- Authentication/authorization system
- Rate limiting middleware
- Monitoring and logging infrastructure
- Container orchestration (Kubernetes)

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application and static file serving
├── database.py          # In-memory data store
├── models.py           # Data model definitions
├── schemas.py          # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Testing

The application includes sample data for testing:
- 4 students across different institutions and statuses
- Complete audit trail with realistic timestamps
- Institution database with major universities

### API Coverage

All OpenAPI 3.0.3 endpoints implemented:
- ✅ Student registration and email verification
- ✅ Admin student management with filtering/pagination
- ✅ Dashboard statistics and analytics
- ✅ Institution directory
- ✅ Comprehensive error handling
- ✅ Full audit logging system