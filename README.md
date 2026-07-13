# Student Onboarding Platform API

A FastAPI-based REST API for student registration, authentication, and progressive onboarding.

## Features

- **User Registration & Authentication**: Email-based registration with verification
- **Student Profiles**: Comprehensive student information management
- **Progressive Onboarding**: 4-phase guided onboarding process
- **User Preferences**: Customizable learning preferences and communication settings
- **Email Verification**: Secure token-based email verification system

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t student-onboarding .
docker run -p 8000:8000 student-onboarding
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

Once running, visit:
- **Interactive API docs**: http://localhost:8000/docs
- **ReDoc documentation**: http://localhost:8000/redoc
- **OpenAPI schema**: http://localhost:8000/openapi.json

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/verify-email` - Verify email with token
- `POST /api/v1/auth/login` - User login

### Users
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user information

### Student Profiles
- `POST /api/v1/student-profiles` - Create student profile
- `GET /api/v1/student-profiles/{id}` - Get student profile
- `PUT /api/v1/student-profiles/{id}` - Update student profile

### Onboarding Progress
- `GET /api/v1/onboarding-progress/{user_id}` - Get onboarding progress
- `PUT /api/v1/onboarding-progress/{user_id}` - Update onboarding progress

### User Preferences
- `GET /api/v1/user-preferences/{user_id}` - Get user preferences
- `PUT /api/v1/user-preferences/{user_id}` - Update user preferences

### Health Check
- `GET /api/v1/health` - Service health status

## Sample Data

The application includes sample data for testing:

### Users
1. **alice.student@university.edu** (password: `SecurePass123!`)
   - Fully onboarded college student
   - Email verified, all onboarding phases completed

2. **bob.learner@college.edu** (password: `MyPassword456@`)
   - Partially onboarded student
   - Email verified, completed phases 1-2

3. **charlie.new@school.edu** (password: `NewStudent789#`)
   - New unverified user
   - Has pending email verification token

## Data Model

### Entities
- **User**: Basic user account with authentication
- **EmailVerificationToken**: Temporary tokens for email verification
- **StudentProfile**: Detailed student information
- **OnboardingProgress**: Tracks 4-phase onboarding completion
- **UserPreferences**: Learning style and communication preferences

### Onboarding Phases
1. **Welcome & Account Setup**
2. **Profile Creation**
3. **Preferences Configuration**
4. **Final Setup & Completion**

## Business Rules

- Password must contain 12+ characters with uppercase, lowercase, number, and special character
- Email verification required before creating student profile
- Onboarding phases must be completed sequentially
- Phase 4 completion automatically marks onboarding as complete
- Email updates require re-verification

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **bcrypt**: Secure password hashing
- **In-Memory Storage**: Dict-based storage for development/testing
- **Docker**: Containerized deployment

## Environment Variables

See `.env.example` for configuration options:
- `APP_BASE_PATH`: Base path for API routes
- JWT and email settings for production use

## Development

The application uses an in-memory data store for simplicity. All data is reset when the server restarts. For production use, integrate with a proper database system.

### Adding New Features

1. Define Pydantic schemas in `src/schemas.py`
2. Add business logic functions to `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update entity keys in `src/models.py` if adding new collections

### Testing

Use the interactive docs at `/docs` to test API endpoints with the provided sample data.