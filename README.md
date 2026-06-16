# Authentication & User Management API

API for user authentication, registration, password management, and role-based access control.

## Features

- User registration and authentication with JWT tokens
- Email verification flow
- Password reset functionality
- Role-based access control (RBAC)
- Session management
- User management (CRUD operations)
- Role and permission management

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Create and activate a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

Build and run:
```bash
docker build -t auth-api .
docker run -p 8000:8000 auth-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Users

The application seeds with default users for testing:

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | admin123 | Admin |
| john.doe@example.com | password123 | User |
| jane.smith@example.com | password123 | Manager |
| pending.user@example.com | password123 | User (pending) |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/verify-email` - Verify email
- `POST /api/v1/auth/resend-verification` - Resend verification email
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/change-password` - Change password

### Users
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update current user profile
- `GET /api/v1/users` - List all users (admin)
- `POST /api/v1/users` - Create user (admin)
- `GET /api/v1/users/{user_id}` - Get user by ID (admin)
- `PUT /api/v1/users/{user_id}` - Update user (admin)
- `DELETE /api/v1/users/{user_id}` - Delete user (admin)

### Roles
- `GET /api/v1/roles` - List all roles
- `POST /api/v1/roles` - Create role (admin)
- `GET /api/v1/roles/{role_id}` - Get role by ID
- `PUT /api/v1/roles/{role_id}` - Update role (admin)
- `DELETE /api/v1/roles/{role_id}` - Delete role (admin)

### Permissions
- `GET /api/v1/permissions` - List all permissions

### Sessions
- `GET /api/v1/sessions` - List active sessions
- `DELETE /api/v1/sessions/{session_id}` - Revoke session

### Health
- `GET /api/v1/health` - Health check

## Authentication

Use JWT Bearer token authentication. Include the access token in the Authorization header:

```
Authorization: Bearer <access_token>
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |