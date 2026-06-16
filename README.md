# Authentication & User Management API

API for Angular authentication module with user management, role-based access control, and session management.

## Features

- User authentication (login, register, logout)
- Email verification
- Password reset and change
- JWT token-based authentication with refresh tokens
- Role-based access control (RBAC)
- User management (CRUD operations)
- Session management
- Permission management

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

### Using Docker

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

The application seeds with the following test users:

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | Admin123! | Admin |
| manager@example.com | Manager123! | Manager |
| john.doe@example.com | User1234! | User |
| pending@example.com | Pending123! | User (pending) |
| inactive@example.com | Inactive123! | User (inactive) |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/verify-email` - Verify email
- `POST /api/v1/auth/resend-verification` - Resend verification email
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password
- `POST /api/v1/auth/change-password` - Change password (authenticated)
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/me` - Get current user
- `PUT /api/v1/auth/me` - Update current user profile

### Users
- `GET /api/v1/users` - List users (paginated)
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user
- `PATCH /api/v1/users/{id}/status` - Update user status

### Roles
- `GET /api/v1/roles` - List roles (paginated)
- `POST /api/v1/roles` - Create role
- `GET /api/v1/roles/{id}` - Get role
- `PUT /api/v1/roles/{id}` - Update role
- `DELETE /api/v1/roles/{id}` - Delete role

### Permissions
- `GET /api/v1/permissions` - List permissions

### Sessions
- `GET /api/v1/sessions` - List user sessions
- `DELETE /api/v1/sessions/{id}` - Revoke session
- `POST /api/v1/sessions/revoke-all` - Revoke all sessions

### Health
- `GET /api/v1/health` - Health check

## Authentication

Use the Bearer token authentication:

```bash
# Login to get tokens
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "Admin123!"}'

# Use the access_token in subsequent requests
curl http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer <access_token>"
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |