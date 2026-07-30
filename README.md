# Hospital Patient Management System API

REST API for Efa Hospital Patient Management System - handles patient registration, search, user management, and audit logging.

## Features

- **Patient Management**: Register, search, update, and soft-delete patients
- **Duplicate Detection**: Fuzzy matching using Levenshtein distance to find potential duplicate patients
- **User Management**: Admin can create, update, and deactivate users
- **Authentication**: Login/logout with JWT tokens, password change functionality
- **Audit Logging**: Complete audit trail of all actions with export capability
- **Dashboard Statistics**: Real-time stats on patients and users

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
docker build -t hospital-patient-management .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-patient-management
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Credentials

The system is seeded with the following test accounts:

| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | Admin |
| jsmith | password123 | Registration Staff |
| mjohnson | password123 | Registration Staff |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/change-password` - Change password

### Patients
- `GET /api/v1/patients` - List/search patients
- `POST /api/v1/patients` - Register new patient
- `POST /api/v1/patients/check-duplicates` - Check for duplicate patients
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Soft delete patient

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Deactivate user
- `POST /api/v1/users/{id}/reset-password` - Reset user password

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs
- `GET /api/v1/audit-logs/export` - Export audit logs to CSV
- `GET /api/v1/audit-logs/{id}` - Get audit log by ID

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This application uses an in-memory data store for simplicity. Data is seeded on startup and will be reset when the application restarts.