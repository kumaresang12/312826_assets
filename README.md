# User Management Application API

API for managing users, settings, and user profiles.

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t user-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 user-management-api
```

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## Endpoints

### Health
- `GET /api/v1/health` - Health check

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Users
- `GET /api/v1/users` - List users (with pagination, filtering, sorting)
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Profile
- `GET /api/v1/profile` - Get current user profile
- `PUT /api/v1/profile` - Update current user profile

### Settings
- `GET /api/v1/settings` - Get user settings
- `PUT /api/v1/settings` - Update user settings

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout

## Query Parameters for User List

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search by name or email |
| status | string | Filter by status (active, inactive, pending) |
| role | string | Filter by role (admin, manager, user) |
| sort_by | string | Sort field (name, email, created_at, last_login) |
| order | string | Sort order (asc, desc) |
| page | integer | Page number (default: 1) |
| page_size | integer | Items per page (default: 20, max: 100) |

## Sample Data

The application comes pre-seeded with 5 sample users:
- Alice Anderson (admin, active)
- Bob Brown (manager, active)
- Carol Chen (user, active)
- David Davis (user, inactive)
- Emma Edwards (user, pending)