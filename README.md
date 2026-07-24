# Kitty Hospital Patient Management System API

A comprehensive veterinary hospital management system API built with FastAPI for managing patients, appointments, and medical records.

## Features

- **Patient Management**: Complete patient records with owner information, medical history, and microchip tracking
- **Appointment Scheduling**: Doctor scheduling with conflict detection and appointment status tracking
- **Medical Records**: Comprehensive medical records with examinations, treatments, and follow-up tracking
- **Doctor Management**: Active doctor listings for appointment scheduling

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t kitty-hospital-api .
docker run -p 8000:8000 kitty-hospital-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI Spec**: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Patient Management
- `GET /api/v1/patients` - List patients with search and filtering
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient

### Appointment Management
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Create new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment

### Medical Records
- `GET /api/v1/medical-records` - List medical records with filtering
- `POST /api/v1/medical-records` - Create new medical record
- `GET /api/v1/medical-records/{id}` - Get medical record details
- `PUT /api/v1/medical-records/{id}` - Update medical record

### Doctor Management
- `GET /api/v1/doctors` - List active doctors

## Key Features

### Patient Management
- Comprehensive patient profiles with species, breed, and owner information
- Microchip ID tracking with uniqueness validation
- Search functionality across patient names and owner names
- Active/inactive status management

### Appointment Scheduling
- Doctor availability checking with conflict detection
- Multiple appointment types (consultation, follow-up, surgery, vaccination, emergency)
- Appointment status tracking through the care process
- Date range and doctor-specific filtering

### Medical Records
- Detailed examination records with vital signs
- Treatment and medication tracking
- Follow-up scheduling and management
- Comprehensive search and filtering by patient, type, and date

### Data Validation
- Microchip ID uniqueness enforcement
- Scheduling conflict prevention
- Follow-up date validation
- Comprehensive input validation using Pydantic

## Sample Data

The application includes realistic sample data:
- 4 veterinarians with different specializations
- 4 sample patients (cats, dogs, birds)
- Upcoming appointments
- Medical history records

## Architecture

- **FastAPI**: Modern, fast web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development/testing
- **Docker Ready**: Production-ready containerization

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
APP_BASE_PATH=""  # Base path for deployment (e.g., "/api" for proxy scenarios)
ENVIRONMENT="development"
DEBUG=true
```

## Development

The application uses an in-memory store that's perfect for development and testing. Data is seeded automatically on startup and persists for the lifetime of the application process.

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI app and routing
├── database.py          # In-memory store management
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

## Production Considerations

For production deployment:
1. Replace in-memory storage with a proper database (PostgreSQL recommended)
2. Add authentication and authorization
3. Implement proper logging and monitoring
4. Add rate limiting and security headers
5. Use environment-specific configurations

## License

This project is available under the MIT License.