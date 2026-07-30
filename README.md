# Hospital Patient Management System API

API for Efa Hospital Patient Management System - handles patient registration, user management, and audit logging.

## Features

- **Patient Management**: Register, search, update, and soft-delete patients
- **Duplicate Detection**: Fuzzy matching to prevent duplicate patient records
- **User Management**: Admin and registration staff roles
- **Authentication**: JWT-based login with session management
- **Audit Logging**: Track all system actions with before/after values
- **Dashboard Statistics**: Real-time registration metrics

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
docker build -t hospital-pms .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-pms
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Users

The system seeds with sample users for testing:

| Email | Password | Role |
|-------|----------|------|
| admin@efahospital.com | Admin123! | admin |
| mary.johnson@efahospital.com | Staff123! | registration_staff |
| james.wilson@efahospital.com | Staff123! | registration_staff |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/change-password` - Change password

### Patients
- `GET /api/v1/patients` - List/search patients
- `POST /api/v1/patients` - Register new patient
- `POST /api/v1/patients/check-duplicates` - Check for duplicates
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Soft delete patient

### Users
- `GET /api/v1/users` - List users (admin only)
- `POST /api/v1/users` - Create user (admin only)
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs (admin only)
- `GET /api/v1/audit-logs/export` - Export logs as CSV

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## Data Storage

This application uses in-memory storage for demonstration purposes. All data is lost when the application restarts.

## Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit

## Phone Number Format

All phone numbers must be in E.164 format (e.g., +12025551234).