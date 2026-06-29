# Student Onboarding Platform API

FERPA-compliant student onboarding platform with account provisioning, identity verification, and consent management.

## Features

- **Student Management**: Create, update, and manage student accounts with onboarding status tracking
- **Identity Verification**: Support for KBA, photo ID, and in-person verification methods
- **Consent Management**: FERPA-compliant third-party data sharing consent records
- **Audit Logging**: Comprehensive audit trail for all operations
- **Dashboard Statistics**: Real-time metrics for onboarding progress

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t student-onboarding-platform .

# Run the container
docker run -p 8000:8000 student-onboarding-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student information
- `DELETE /api/v1/students/{id}` - Delete student account
- `POST /api/v1/students/{id}/send-activation` - Send activation email

### Verifications
- `GET /api/v1/verifications` - List verifications
- `POST /api/v1/verifications` - Submit a verification request
- `GET /api/v1/verifications/{id}` - Get verification by ID
- `PUT /api/v1/verifications/{id}` - Update verification status

### Consents
- `GET /api/v1/consents` - List consent records
- `POST /api/v1/consents` - Create a consent record
- `GET /api/v1/consents/{id}` - Get consent by ID
- `PUT /api/v1/consents/{id}` - Update consent record
- `POST /api/v1/consents/{id}/revoke` - Revoke an active consent

### Audit Logs
- `GET /api/v1/audit-logs` - List audit log entries
- `GET /api/v1/audit-logs/{id}` - Get audit log entry by ID

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`