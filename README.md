# Registration Platform API

Full-stack registration platform with profile creation, validation, and management.

## Features

- User registration with validation (name, email, phone, date of birth)
- GDPR-compliant consent tracking
- Email and phone uniqueness checks
- Registration status management (pending, verified, rejected)
- Audit logging for compliance tracking
- Dashboard statistics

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t registration-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 registration-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Registrations
- `GET /api/v1/registrations` - List all registrations (with pagination and filters)
- `POST /api/v1/registrations` - Create a new registration
- `GET /api/v1/registrations/{id}` - Get a specific registration
- `PUT /api/v1/registrations/{id}` - Update a registration
- `DELETE /api/v1/registrations/{id}` - Delete a registration (GDPR erasure)

### Availability Checks
- `GET /api/v1/registrations/check-email?email=...` - Check email availability
- `GET /api/v1/registrations/check-phone?phone=...` - Check phone availability

### Status Management
- `POST /api/v1/registrations/{id}/verify` - Verify a registration
- `POST /api/v1/registrations/{id}/reject` - Reject a registration

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs (with filters)

### Dashboard
- `GET /api/v1/dashboard/stats` - Get registration statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Validation Rules

### Name
- 2-100 characters
- Letters, spaces, hyphens, and apostrophes only

### Email
- Valid RFC 5322 format
- Maximum 254 characters
- Case-insensitive uniqueness check

### Phone
- E.164 format (10-15 digits, optional leading +)
- Uniqueness check

### Date of Birth
- Age must be between 13 and 120 years

### Consent
- Must be `true` to complete registration
- Cannot be changed after registration

## Data Storage

This application uses in-memory storage for simplicity. Data will be reset when the application restarts. For production use, consider integrating a persistent database.