# Hospital Management System API

A comprehensive hospital management system API built with FastAPI for managing doctors, appointments, and billing operations.

## Features

- **Doctor Management**: Create, update, and manage doctor profiles with specializations
- **Appointment Scheduling**: Schedule, update, and track patient appointments
- **Billing System**: Generate bills, process payments, and track payment status
- **Search & Filtering**: Advanced filtering and search capabilities across all entities
- **RESTful API**: Complete OpenAPI 3.0 compliant REST API
- **In-Memory Storage**: Fast, lightweight in-memory data storage

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t hospital-management-api .
docker run -p 8000:8000 hospital-management-api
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

Once running, visit:
- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc
- **OpenAPI Spec**: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Doctors
- `GET /api/v1/doctors` - List doctors with filtering and pagination
- `POST /api/v1/doctors` - Create a new doctor
- `GET /api/v1/doctors/{id}` - Get doctor by ID
- `PUT /api/v1/doctors/{id}` - Update doctor
- `DELETE /api/v1/doctors/{id}` - Delete doctor (soft delete)

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering and pagination
- `POST /api/v1/appointments` - Create a new appointment
- `GET /api/v1/appointments/{id}` - Get appointment by ID
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Bills
- `GET /api/v1/bills` - List bills with filtering and pagination
- `POST /api/v1/bills` - Create a new bill
- `GET /api/v1/bills/{id}` - Get bill by ID
- `PUT /api/v1/bills/{id}` - Update bill
- `POST /api/v1/bills/{id}/pay` - Process bill payment

## Sample Data

The application comes with pre-seeded sample data including:
- 4 sample doctors with different specializations
- 3 sample appointments (scheduled and completed)
- 2 sample bills with different statuses

## Data Models

### Doctor
- Personal information (name, email, phone)
- Professional details (specialization, license number, experience)
- Consultation fees and availability status

### Appointment
- Patient information and contact details
- Appointment scheduling (date, time)
- Medical details (reason, notes)
- Status tracking (scheduled, completed, cancelled, no_show)

### Bill
- Linked to specific appointments
- Itemized charges (consultation fee, additional charges, discounts)
- Payment tracking (total amount, paid amount, balance)
- Due dates and payment status

## Business Logic

### Doctor Management
- Email and license number uniqueness validation
- Soft delete functionality (status change to inactive)
- Active status filtering for availability

### Appointment Scheduling
- Doctor availability validation
- Auto-generated appointment numbers (APT-001, APT-002, etc.)
- Status progression tracking

### Billing System
- Automatic bill number generation (BILL-001, BILL-002, etc.)
- Dynamic amount calculations (total, paid, balance)
- Overdue detection based on due dates
- Payment processing with balance validation

## Configuration

The application supports environment-based configuration through `.env` file:

```env
APP_BASE_PATH=          # Base path for API deployment
API_HOST=0.0.0.0       # API host binding
API_PORT=8000          # API port
```

## Technology Stack

- **FastAPI**: Modern, fast web framework for building APIs
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server for production deployment
- **Python 3.11+**: Modern Python runtime

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application and configuration
├── schemas.py           # Pydantic models for validation
├── database.py          # In-memory storage management
├── models.py            # Data model definitions
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add collection keys to `models.py`
3. Implement business logic in `services/core.py`
4. Create API routes in `routes/api.py`
5. Update seed data if needed

## Production Deployment

The application is ready for production deployment with:
- Docker containerization
- Configurable CORS settings
- Health check endpoints
- Proper error handling and validation
- OpenAPI documentation

For production use, consider:
- Adding authentication and authorization
- Implementing persistent storage (database)
- Adding logging and monitoring
- Setting up load balancing and scaling

## License

This project is built for demonstration and educational purposes. Modify and extend as needed for your specific use case.