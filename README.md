# Student Registration System API

API for student registration, document upload, and admin review system.

## Features

- Student registration with personal information and address validation
- Document upload with virus scanning simulation
- Document checklist tracking for required and optional documents
- Submission finalization and review workflow
- Admin authentication with JWT tokens
- Admin dashboard with submission management
- File download capabilities for document review

## Getting Started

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

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:

```bash
docker build -t student-registration-api .
docker run -p 8000:8000 student-registration-api
```

## API Documentation

Visit `http://localhost:8000/docs` for the interactive Swagger UI documentation.

## Sample Credentials

Default admin credentials for testing:
- Email: `admin@example.com`
- Password: `admin123`

## Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI application entry point
├── database.py          # In-memory store configuration
├── models.py            # Entity collection keys
├── schemas.py           # Pydantic request/response models
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py
    └── core.py          # Business logic and CRUD operations
```

## Environment Variables

Create a `.env` file based on `.env.example`:

- `APP_BASE_PATH`: Base path prefix for the application (optional)
- `JWT_SECRET`: Secret key for JWT token signing (change in production)
- `CORS_ORIGINS`: Allowed CORS origins (default: *)

## Document Types

### Required Documents
- `government_id`: Government-issued photo ID
- `proof_of_address`: Proof of current address
- `academic_transcript`: Official academic records
- `emergency_contact_form`: Emergency contact information

### Optional Documents
- `health_insurance_info`: Health insurance documentation
- `proof_of_enrollment`: Proof of current enrollment status

## Submission Workflow

1. **Registration**: Student registers with personal information
2. **Document Upload**: Student uploads required documents
3. **Checklist Review**: System tracks completion status
4. **Finalization**: Student finalizes submission when all required documents are uploaded
5. **Admin Review**: Admin reviews submission and makes decision
6. **Completion**: Submission marked as approved, rejected, or revision requested

## Security Features

- Email uniqueness validation
- File size limits (10MB per file)
- Document type validation
- Virus scan simulation
- JWT-based admin authentication
- Input validation with Pydantic models

## Development

The application uses an in-memory data store for simplicity. All data is reset when the application restarts. In production, integrate with a persistent database like PostgreSQL.

For development, the API includes sample data that is automatically seeded on startup.