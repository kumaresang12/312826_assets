# Authentication & User Management API

API for user authentication, registration, password management, session handling, and role-based access control.

## Features

- User authentication with JWT tokens
- User registration with email verification
- Password management (forgot, reset, change)
- Session management with refresh tokens
- Role-based access control (RBAC)
- Permission management
- Audit logging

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
docker build -t auth-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 auth-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Users

The application seeds with sample users:

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | admin123 | Administrator |
| manager@example.com | manager123 | Manager |
| john.doe@example.com | password123 | User |
| pending@example.com | pending123 | User (pending verification) |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/verify-email` - Verify email
- `POST /api/v1/auth/resend-verification` - Resend verification email
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password
- `POST /api/v1/auth/change-password` - Change password
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/me` - Get current user

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{user_id}` - Get user
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user
- `GET /api/v1/users/{user_id}/sessions` - Get user sessions
- `DELETE /api/v1/users/{user_id}/sessions/{session_id}` - Revoke session

### Roles
- `GET /api/v1/roles` - List roles
- `POST /api/v1/roles` - Create role
- `GET /api/v1/roles/{role_id}` - Get role
- `PUT /api/v1/roles/{role_id}` - Update role
- `DELETE /api/v1/roles/{role_id}` - Delete role

### Permissions
- `GET /api/v1/permissions` - List permissions

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs

## Health Check

`GET /api/v1/health` - Returns API health status