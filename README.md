# Student Onboarding API

Complete onboarding system for student registration, verification, and profile management built with FastAPI.

## Features

- **User Registration & Authentication**
  - Email/password registration with complexity validation
  - JWT-based authentication with 30-minute expiration
  - Age verification (18+ requirement)
  - Password reset functionality

- **Multi-Factor Verification**
  - Email verification with 24-hour token expiration
  - Phone verification via SMS/voice OTP (6-digit, 15-minute expiration)
  - Rate limiting to prevent abuse

- **Progressive User Access**
  - Tier 0: Newly registered users
  - Tier 1: Email verified users
  - Tier 2: Email + phone verified users with complete profiles

- **Profile Management**
  - User profile updates with validation
  - Automatic student ID generation (INST-YYYY-NNNN format)
  - Program interest selection from active programs

- **Program Catalog**
  - Browse programs by category (undergraduate, graduate, certificate, continuing_education)
  - Search programs by name/description
  - Active program filtering

- **Progress Tracking**
  - Onboarding completion percentage
  - Step-by-step progress indicators
  - Next steps guidance

- **Dashboard Analytics**
  - Registration statistics
  - Verification completion rates
  - User engagement metrics

## Quick Start

### Prerequisites
- Python 3.11+
- pip

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd student-onboarding-api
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

### Docker Deployment

1. Build the image:
```bash
docker build -t student-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-api
```

## API Documentation

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`

## Architecture

### Data Storage
- **In-Memory Store**: Uses Python dictionaries for data persistence during runtime
- **No External Database**: All data is stored in memory and reset on restart
- **Collections**: users, programs, email_verification_tokens, phone_otps, password_reset_tokens, audit_logs

### Security Features
- **Password Hashing**: bcrypt with cost factor 12
- **Rate Limiting**: 
  - Registration: 5 attempts per IP per hour
  - Email verification: 5 attempts per user per hour  
  - Phone OTP: 3 attempts per phone per hour
- **Token Expiration**: Configurable expiration for all token types
- **Input Validation**: Comprehensive validation using Pydantic schemas

### Business Logic
- **Age Verification**: Users must be 18+ years old
- **Password Complexity**: 12+ characters with mixed case, numbers, and special characters
- **Phone Format**: E.164 international format validation
- **Profile Completion**: Requires full_name, date_of_birth, and phone_number
- **Student ID Generation**: Automatic assignment when profile is complete

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User authentication
- `POST /api/v1/auth/verify-email` - Verify email with token
- `POST /api/v1/auth/resend-verification` - Resend verification email
- `POST /api/v1/auth/reset-password` - Request password reset
- `POST /api/v1/auth/reset-password/confirm` - Confirm password reset

### User Management
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user profile
- `GET /api/v1/users/{id}/progress` - Get onboarding progress

### Phone Verification
- `POST /api/v1/phone/send-otp` - Send OTP via SMS/voice
- `POST /api/v1/phone/verify-otp` - Verify OTP code

### Programs
- `GET /api/v1/programs` - List available programs (with filtering)

### Analytics
- `GET /api/v1/dashboard/stats` - Dashboard statistics

### System
- `GET /api/v1/health` - Health check

## Configuration

Environment variables (see `.env.example`):
- `APP_BASE_PATH` - Base path for the application
- `JWT_SECRET` - Secret key for JWT token signing (change in production)
- Rate limiting and expiration settings
- Email/SMS provider configuration

## Sample Data

The application seeds with sample data on startup:
- **5 Programs**: Covering different categories and duration
- **4 Users**: With varying verification and completion levels
- **Realistic Data**: Names, emails, and programs that match the domain

## Development

### Project Structure
```
src/
├── __init__.py
├── database.py          # In-memory store management
├── models.py           # Data collection definitions
├── schemas.py          # Pydantic request/response schemas
├── main.py            # FastAPI application setup
├── routes/
│   ├── __init__.py
│   └── api.py         # API route handlers
└── services/
    ├── __init__.py
    └── core.py        # Business logic and CRUD operations
```

### Adding New Features
1. Define schemas in `schemas.py`
2. Add collection keys to `models.py`
3. Implement business logic in `services/core.py`
4. Add API routes in `routes/api.py`
5. Update seed data if needed

## Production Considerations

- **Database**: Replace in-memory store with PostgreSQL/MongoDB
- **Caching**: Add Redis for session management and rate limiting
- **Email/SMS**: Configure actual providers (AWS SES, Twilio, etc.)
- **Security**: Use environment variables for secrets
- **Monitoring**: Add logging, metrics, and health checks
- **Authentication**: Consider OAuth2/OpenID Connect integration
- **File Storage**: Add document upload capabilities
- **Background Tasks**: Use Celery for async processing

## License

MIT License - see LICENSE file for details