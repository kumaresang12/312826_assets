# Enterprise Dashboard API

API for the React dashboard application supporting user management, dashboard analytics, and system settings.

## Features

- **User Management**: Create, read, update, delete users with role-based access
- **Dashboard Analytics**: View aggregated statistics and recent activity
- **Activity Logging**: Track all user actions in the system
- **System Settings**: Manage application configuration with category grouping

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
docker build -t enterprise-dashboard-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 enterprise-dashboard-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Users
- `GET /api/v1/users` - List all users (with filtering, sorting, pagination)
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update a user
- `DELETE /api/v1/users/{user_id}` - Delete a user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activity` - List recent activity

### Activity Logs
- `GET /api/v1/activity-logs` - List activity logs (with filtering, pagination)

### Settings
- `GET /api/v1/settings` - List all settings (by category)
- `GET /api/v1/settings/{setting_id}` - Get setting by ID
- `PUT /api/v1/settings/{setting_id}` - Update a setting

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory store for data persistence. Data will be reset when the application restarts. Sample data is seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |