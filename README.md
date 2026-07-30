# Hospital Patient Management System API

MVP API for patient registration, demographics management, and appointment scheduling.

## Features

- **Patient Management**: Register, update, and manage patient demographics
- **Provider Management**: Manage healthcare providers and their specialties
- **Appointment Scheduling**: Book, update, and cancel appointments with conflict detection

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
docker build -t hospital-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List/search patients
- `POST /api/v1/patients` - Register new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient contact info
- `DELETE /api/v1/patients/{id}` - Delete patient record

### Providers
- `GET /api/v1/providers` - List providers
- `POST /api/v1/providers` - Add new provider
- `GET /api/v1/providers/{id}` - Get provider details
- `PUT /api/v1/providers/{id}` - Update provider info
- `GET /api/v1/providers/{id}/availability` - Get availability slots

### Appointments
- `GET /api/v1/appointments` - List/filter appointments
- `POST /api/v1/appointments` - Book new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment
- `POST /api/v1/appointments/{id}/cancel` - Cancel appointment

## Business Rules

- Appointments only on weekdays (Monday-Friday)
- Maximum 3 appointments per patient per day
- No double-booking for providers
- 30-minute appointment slots (09:00-17:00)

## API Documentation

Interactive API documentation available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`