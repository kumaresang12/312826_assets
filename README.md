# Hospital Patient Management System API

API for Efa Hospital Patient Management System supporting patient registration, user management, and audit logging.

## Features

- **Patient Management**: Register, update, search, and manage patients with duplicate detection
- **User Management**: Admin and registration staff roles with secure authentication
- **Audit Logging**: Complete audit trail of all system changes
- **Dashboard**: Real-time statistics and recent registrations

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Run the application:
   ```bash
   python app.py
   ```

4. Access the API at `http://localhost:8000`

### Using Docker

```bash
docker build -t hospital-api .
docker run -p 8000:8000 hospital-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@efahospital.com | Admin@123 |
| Staff | sarah.johnson@efahospital.com | Staff@123 |
| Staff | michael.chen@efahospital.com | Staff@123 |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/change-password` - Change password

### Patients
- `GET /api/v1/patients` - List patients with search and filters
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Soft delete patient
- `POST /api/v1/patients/check-duplicates` - Check for duplicate patients
- `GET /api/v1/patients/export` - Export patients to CSV

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Deactivate user

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs with filters
- `GET /api/v1/audit-logs/export` - Export audit logs to CSV

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health Check
- `GET /api/v1/health` - Service health check

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage. Data persists only for the lifetime of the process. Sample data is automatically seeded on startup.