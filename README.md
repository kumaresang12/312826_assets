# Hospital Management System API

A comprehensive hospital management system API built with FastAPI for managing patients, doctors, appointments, and billing.

## Features

- **Patient Management**: Create, read, update, and delete patient records with MRN generation
- **Doctor Management**: Manage doctor profiles with NPI validation and department categorization
- **Appointment Scheduling**: Schedule and manage appointments with status tracking
- **Billing System**: Create and track bills with insurance and patient amount calculations
- **Search & Filtering**: Advanced filtering and search capabilities across all entities
- **Pagination**: Efficient pagination for all list endpoints

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t hospital-management-system .
docker run -p 8000:8000 hospital-management-system
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

- **API Documentation**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with search and filtering
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Soft delete patient (set to inactive)

### Doctors
- `GET /api/v1/doctors` - List doctors with search and filtering
- `POST /api/v1/doctors` - Create a new doctor
- `GET /api/v1/doctors/{id}` - Get doctor by ID
- `PUT /api/v1/doctors/{id}` - Update doctor

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Create a new appointment
- `GET /api/v1/appointments/{id}` - Get appointment by ID
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Delete appointment

### Bills
- `GET /api/v1/bills` - List bills with filtering
- `POST /api/v1/bills` - Create a new bill
- `GET /api/v1/bills/{id}` - Get bill by ID
- `PUT /api/v1/bills/{id}` - Update bill

## Data Features

### Auto-Generated Identifiers
- **MRN**: Medical Record Numbers generated as `MRN-0001`, `MRN-0002`, etc.
- **Appointment Numbers**: Generated as `APT-0001`, `APT-0002`, etc.
- **Bill Numbers**: Generated as `BILL-0001`, `BILL-0002`, etc.

### Business Logic
- **Email Uniqueness**: Patient and doctor emails must be unique
- **NPI Validation**: Doctor NPI must be exactly 10 characters and unique
- **Soft Delete**: Patient deletion sets status to 'inactive'
- **Overdue Calculation**: Bills automatically marked as overdue when due date passes
- **Foreign Key Validation**: Appointments validate patient and doctor existence
- **Related Data**: Appointments and bills include patient/doctor names for easy display

### Sample Data

The application includes realistic sample data:
- 3 sample patients with complete profiles
- 3 sample doctors across different departments
- 3 sample appointments with different statuses
- 3 sample bills with varying payment statuses

## Architecture

- **FastAPI**: Modern, fast web framework for building APIs
- **Pydantic**: Data validation using Python type annotations
- **In-Memory Storage**: Uses Python dictionaries for data persistence
- **Docker Ready**: Production-ready containerization
- **CORS Enabled**: Cross-origin resource sharing for frontend integration

## Environment Variables

- `APP_BASE_PATH`: Optional base path for API routes (default: empty)

## Development

The application uses an in-memory data store that persists for the lifetime of the process. Data is automatically seeded on startup and includes realistic sample records for testing.

For production use, consider integrating with a persistent database like PostgreSQL or MongoDB.