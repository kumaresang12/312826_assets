# Patient Registration System

A FastAPI-based patient registration system with role-based access control and comprehensive audit tracking.

## Features

- **Patient Management**: Complete CRUD operations for patient records
- **User Management**: Role-based user system (admin, doctor, nurse, receptionist)
- **Authentication**: JWT-based authentication system
- **Duplicate Detection**: Smart duplicate patient detection
- **Audit Trail**: Complete audit logging for all patient changes
- **Search & Filter**: Advanced search and filtering capabilities
- **Pagination**: Efficient pagination for large datasets

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t patient-registration .
docker run -p 8000:8000 patient-registration
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json

## Authentication

The system includes pre-seeded users for testing:

| Username | Password | Role | Email |
|----------|----------|------|-------|
| admin | admin123 | admin | admin@hospital.com |
| dr.smith | doctor123 | doctor | dr.smith@hospital.com |
| nurse.johnson | nurse123 | nurse | nurse.johnson@hospital.com |

### Login Example

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

## Key Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Authentication
- `POST /api/v1/auth/login` - User authentication

### Patients
- `GET /api/v1/patients` - List patients (with search, filtering, sorting)
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient
- `POST /api/v1/patients/validate-duplicate` - Check for duplicates
- `GET /api/v1/patients/{id}/registration-history` - Patient audit history

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Deactivate user

## Data Models

### Patient
- Comprehensive demographic information
- Medical record number (MRN) auto-generation
- Insurance and emergency contact details
- Status tracking (active/inactive/discharged)
- Version control for optimistic locking

### User
- Role-based access (admin, doctor, nurse, receptionist)
- Secure password hashing
- Department assignment
- Status management

### Audit Log
- Complete change tracking
- User attribution
- Timestamp and IP logging
- Field-level change details

## Business Rules

- **MRN Generation**: Sequential format "MRN-XXXXXX"
- **Duplicate Detection**: Matches on name + DOB combination
- **Version Control**: Optimistic locking for concurrent updates
- **Audit Trail**: Immutable audit logs for all changes
- **Soft Delete**: Users are deactivated, not permanently deleted

## Configuration

Environment variables can be set in `.env` file:

```bash
APP_BASE_PATH=          # Application base path for deployment
JWT_SECRET=your-secret  # JWT signing secret (change in production)
JWT_ALGORITHM=HS256     # JWT algorithm
JWT_EXPIRATION_HOURS=24 # Token expiration time
```

## Development

The application uses an in-memory data store for simplicity. Data persists only for the lifetime of the application process.

### Project Structure

```
src/
├── main.py           # FastAPI application setup
├── database.py       # In-memory store management
├── models.py         # Entity collection keys
├── schemas.py        # Pydantic request/response models
├── routes/
│   └── api.py        # API endpoint handlers
└── services/
    └── core.py       # Business logic and data operations
```

## Production Considerations

For production deployment:

1. **Database**: Replace in-memory store with PostgreSQL/MySQL
2. **Security**: Use strong JWT secrets and HTTPS
3. **Authentication**: Implement proper password policies
4. **Logging**: Add structured logging and monitoring
5. **Validation**: Enhanced input validation and sanitization
6. **Backup**: Regular database backups and disaster recovery

## License

This project is provided as-is for educational and development purposes.