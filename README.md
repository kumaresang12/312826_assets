# Hospital Management System API

HIPAA-compliant hospital management system with clinical workflows and Epic integration.

## Features

- **Patient Management**: Complete patient records with MRN tracking
- **Medication Orders**: Electronic prescribing with barcode administration
- **Lab Orders**: Laboratory test ordering and results management
- **User Management**: Role-based access for healthcare providers
- **Clinical Workflows**: Integrated workflows for hospital operations

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t hospital-management .
docker run -p 8000:8000 hospital-management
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

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI Spec**: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient information

### Medications
- `GET /api/v1/medications` - List medication orders
- `POST /api/v1/medications` - Create medication order
- `GET /api/v1/medications/{id}` - Get medication details
- `PUT /api/v1/medications/{id}` - Update medication order
- `POST /api/v1/medications/{id}/administer` - Record medication administration

### Lab Orders
- `GET /api/v1/lab-orders` - List lab orders
- `POST /api/v1/lab-orders` - Create lab order
- `GET /api/v1/lab-orders/{id}` - Get lab order details
- `PUT /api/v1/lab-orders/{id}` - Update lab order

### Users
- `GET /api/v1/users` - List system users
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user information

## Data Models

### Patient
- Unique MRN (Medical Record Number)
- Demographics and contact information
- Insurance and emergency contacts
- Status tracking (active, inactive, admitted)

### Medication Order
- Linked to patient and prescribing physician
- Dosage, frequency, and administration route
- Start/end dates and special instructions
- Administration tracking with barcode scanning

### Lab Order
- Test specifications and priority levels
- Clinical notes and collection scheduling
- Status tracking through lab workflow
- Results storage and reporting

### User
- Role-based system (physician, nurse, lab_tech, pharmacist, admin)
- Department and license tracking
- Employee ID and contact information

## Sample Data

The system includes realistic sample data for testing:

- 4 sample patients with diverse demographics
- 5 healthcare providers across different roles
- 4 medication orders in various states
- 4 lab orders representing different priorities

## Environment Configuration

Copy `.env.example` to `.env` and configure:

```bash
# Application Configuration
APP_BASE_PATH=""  # For reverse proxy deployments

# Development Settings
DEBUG=false
LOG_LEVEL=info
```

## Data Storage

This implementation uses in-memory storage for development and testing. Data is automatically seeded on startup and persists for the lifetime of the application process.

## Security Features

- Input validation using Pydantic models
- CORS configuration for web client integration
- Error handling with appropriate HTTP status codes
- Email format validation and uniqueness constraints
- Barcode validation for medication administration

## HIPAA Compliance Features

- Audit trail with creation and update timestamps
- Role-based access control through user roles
- Secure patient identifier (MRN) generation
- Clinical workflow validation and constraints

## Development

### Project Structure

```
src/
├── __init__.py
├── main.py           # FastAPI application setup
├── database.py       # In-memory data store
├── models.py         # Data model definitions
├── schemas.py        # Pydantic request/response models
├── routes/
│   └── api.py        # API route handlers
└── services/
    └── core.py       # Business logic and data operations
```

### Adding New Features

1. Define Pydantic schemas in `src/schemas.py`
2. Add business logic functions in `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update seed data if needed

## Testing

Access the interactive API documentation at `http://localhost:8000/docs` to test all endpoints with the provided sample data.

## Production Deployment

For production deployment:

1. Replace in-memory storage with a proper database
2. Implement authentication and authorization
3. Add comprehensive logging and monitoring
4. Configure HTTPS and security headers
5. Implement backup and disaster recovery procedures

## License

This project is intended for educational and development purposes. Ensure HIPAA compliance review before production use.