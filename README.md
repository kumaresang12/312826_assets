# Apex Corp Enterprise Dashboard API

Backend API for the Angular enterprise dashboard application with user management, dashboard statistics, and settings.

## Features

- User authentication (login/logout)
- User management (CRUD operations)
- Dashboard statistics and recent activities
- Application settings management
- Notification preferences

## Quick Start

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

### Docker

1. Build the image:
```bash
docker build -t apex-dashboard-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 apex-dashboard-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `GET /api/v1/auth/me` - Get current user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activities` - Get recent activities

### Users
- `GET /api/v1/users` - List all users (with filtering, sorting, pagination)
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user

### Settings
- `GET /api/v1/settings` - Get application settings
- `PUT /api/v1/settings` - Update application settings
- `GET /api/v1/settings/notifications` - Get notification preferences
- `PUT /api/v1/settings/notifications` - Update notification preferences

## Sample Credentials

For testing purposes:
- **Admin**: admin@apexcorp.com / admin123456
- **Manager**: j.martinez@apexcorp.com / manager12345

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`