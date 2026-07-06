# Student Check-In System API

REST API for student attendance tracking and check-in management with authentication.

## Features

- Student registration and management
- JWT-based authentication
- Check-in/check-out tracking
- Real-time dashboard statistics
- Current status monitoring
- Search and filtering capabilities
- Pagination support

## Quick Start

### Using Docker

1. Build and run the container:
```bash
docker build -t student-checkin-system .
docker run -p 8000:8000 student-checkin-system
```

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## Sample Data

The application includes sample student accounts for testing:

- **Student ID**: `STU001`, **Password**: `password123` (Alice Johnson)
- **Student ID**: `STU002`, **Password**: `password123` (Bob Smith)
- **Student ID**: `STU003`, **Password**: `password123` (Carol Davis)
- **Student ID**: `STU004`, **Password**: `password123` (David Wilson)
- **Student ID**: `STU005`, **Password**: `password123` (Eva Brown)

## Key Endpoints

### Authentication
- `POST /api/v1/auth/login` - Student login

### Student Management
- `GET /api/v1/students` - List students with filtering
- `POST /api/v1/students` - Register new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Check-in Management
- `GET /api/v1/checkins` - List check-in records
- `POST /api/v1/checkins` - Create check-in
- `PUT /api/v1/checkins/{id}/checkout` - Check-out student

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/students/current-status` - Currently checked-in students

## Data Storage

This implementation uses in-memory storage for simplicity. All data is reset when the application restarts. For production use, integrate with a persistent database system.

## Security Notes

- Default JWT secret key is for development only
- Change `JWT_SECRET_KEY` environment variable in production
- Passwords are hashed using bcrypt
- CORS is configured for development (allow all origins)

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional)
- `JWT_SECRET_KEY` - Secret key for JWT token signing