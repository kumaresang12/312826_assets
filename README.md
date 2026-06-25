# Admin Dashboard API

API for the Admin Dashboard module - part of Angular-to-React migration Wave 1.

## Features

- **User Management**: Create, read, update, and delete users with role-based access
- **System Configurations**: Manage application settings with category-based organization
- **Audit Logging**: Track all system activities with comprehensive filtering
- **Dashboard Statistics**: Real-time overview of system metrics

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
docker build -t admin-dashboard-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 admin-dashboard-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Users
- `GET /api/v1/users` - List all users (with pagination and filtering)
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update a user
- `DELETE /api/v1/users/{id}` - Delete a user

### Configurations
- `GET /api/v1/configurations` - List all configurations
- `POST /api/v1/configurations` - Create a new configuration
- `GET /api/v1/configurations/{id}` - Get configuration by ID
- `PUT /api/v1/configurations/{id}` - Update a configuration
- `DELETE /api/v1/configurations/{id}` - Delete a configuration

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs (with pagination and filtering)
- `GET /api/v1/audit-logs/{id}` - Get audit log by ID

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Users List
- `search` - Search by name or email
- `role` - Filter by role (admin, manager, user, viewer)
- `status` - Filter by status (active, inactive, suspended)
- `sort_by` - Sort field (name, email, created_at, last_login_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Configurations List
- `category` - Filter by category (general, security, notification, integration)
- `search` - Search by key or description
- `page` - Page number
- `page_size` - Items per page (max 100)

### Audit Logs List
- `user_id` - Filter by user ID
- `action` - Filter by action (create, read, update, delete, login, logout)
- `entity_type` - Filter by entity type (user, configuration, system)
- `date_from` - Filter from date (YYYY-MM-DD)
- `date_to` - Filter to date (YYYY-MM-DD)
- `sort_by` - Sort field (created_at, action, entity_type)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

## Data Storage

This API uses in-memory storage for demonstration purposes. Data persists only for the lifetime of the application process.

## Sample Data

The application seeds sample data on startup:
- 5 sample users with different roles
- 6 configuration settings across categories
- Initial audit log entries

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`