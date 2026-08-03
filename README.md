# PACE Onboarding Platform API

API for student registration, document uploads, program selection, and admin management.

## Features

- **User Authentication**: Student and admin registration, login, email verification
- **Student Profiles**: Complete profile management with educational background
- **Program Management**: Browse available programs with filtering and search
- **Application System**: Create, update, submit applications with status tracking
- **Document Upload**: Secure document upload and verification system
- **Admin Dashboard**: Application review, decision making, and analytics
- **Analytics**: Comprehensive reporting on applications and programs

## Quick Start

### Using Docker

1. Build and run the container:
```bash
docker build -t pace-onboarding .
docker run -p 8000:8000 pace-onboarding
```

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Start the development server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API docs**: http://localhost:8000/docs
- **ReDoc documentation**: http://localhost:8000/redoc
- **Health check**: http://localhost:8000/api/v1/health

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Storage**: Dictionary-based data persistence
- **Pydantic**: Data validation and serialization
- **JWT Authentication**: Secure token-based auth (planned)

## Sample Data

The application starts with pre-seeded sample data:
- Admin user: `admin@pace.edu` / `admin123`
- Student users: `john.doe@student.pace.edu` / `student123`
- Sample programs in various categories
- Example applications and documents

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/verify-email` - Verify email address

### Student Operations
- `GET/POST/PUT /api/v1/students/profile` - Profile management
- `GET/POST /api/v1/students/applications` - Application management
- `POST /api/v1/students/applications/{id}/submit` - Submit application
- `GET/POST /api/v1/students/documents` - Document upload/management

### Programs
- `GET /api/v1/programs` - Browse available programs
- `GET /api/v1/programs/{id}` - Get program details

### Admin Operations
- `GET /api/v1/admin/applications` - Review applications
- `POST /api/v1/admin/applications/{id}/decision` - Make decisions
- `GET/POST/PUT/DELETE /api/v1/admin/programs` - Program management
- `GET /api/v1/admin/analytics` - Application analytics

## Data Models

### Core Entities
- **User**: Authentication and basic user info
- **StudentProfile**: Detailed student information
- **Program**: Available academic programs
- **Application**: Student program applications
- **Document**: Uploaded supporting documents

### Business Rules
- Students can only edit draft applications
- Required documents must be uploaded before submission
- Applications have status workflow: draft → submitted → under_review → approved/rejected
- Programs must have unique names within categories
- Email verification required before profile creation

## Development

The application uses an in-memory dictionary for data storage, making it perfect for development and testing. All data is seeded automatically on startup.

For production deployment, consider:
- Database integration (PostgreSQL recommended)
- JWT authentication implementation
- File storage service (S3, etc.)
- Email service integration
- Proper environment variable management

## Environment Variables

Copy `.env.example` to `.env` and configure:
- `APP_BASE_PATH`: Base path for the application
- JWT settings for authentication
- Email settings for notifications
- File upload constraints

## License

MIT License - see LICENSE file for details.