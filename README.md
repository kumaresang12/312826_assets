# Student Admissions Platform API

API for student registration, admissions review, and user management.

## Features

- **User Management**: Create and manage users with different roles (student, staff, admin)
- **Student Submissions**: Handle student application submissions with status tracking
- **Notes System**: Internal notes for submission review process
- **Authentication**: Login and registration with role-based access
- **Batch Operations**: Update multiple submissions at once

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t student-admissions .
docker run -p 8000:8000 student-admissions
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at http://localhost:8000

## API Documentation

Once running, visit:
- **Interactive API Docs**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Sample Data

The application starts with sample data including:

### Users
- **Admin**: admin@university.edu / admin123
- **Staff**: sarah.johnson@university.edu / staff123  
- **Staff**: michael.chen@university.edu / staff123
- **Student**: emily.davis@email.com / student123

### Submissions
- 4 sample student submissions with different statuses
- Associated internal notes for review tracking

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - User registration  

### Submissions
- `GET /api/v1/submissions` - List submissions (with filtering/search)
- `POST /api/v1/submissions` - Create new submission
- `GET /api/v1/submissions/{id}` - Get submission details
- `PUT /api/v1/submissions/{id}` - Update submission
- `PATCH /api/v1/submissions/batch-update` - Batch update statuses

### Notes  
- `POST /api/v1/notes` - Create internal note
- `GET /api/v1/notes/submission/{id}` - Get notes for submission

### Users
- `GET /api/v1/users` - List users (with filtering)
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details  
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

## Environment Variables

- `APP_BASE_PATH`: Base path for the application (default: "")

## Data Storage

This application uses in-memory storage for simplicity. All data is reset when the application restarts.