# Hospital Patient Management System API

HIPAA-compliant API for patient registration, appointments, and medical records management.

## Features

- **Patient Management**: Register, update, and manage patient records with MRN auto-generation
- **Provider Management**: Manage healthcare providers with specialty tracking
- **Appointment Scheduling**: Schedule appointments with conflict detection
- **Medical Records**: Create and manage clinical notes, lab results, prescriptions, and imaging records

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
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Deactivate a patient

### Providers
- `GET /api/v1/providers` - List providers with filtering
- `POST /api/v1/providers` - Add a new provider
- `GET /api/v1/providers/{provider_id}` - Get provider details
- `PUT /api/v1/providers/{provider_id}` - Update provider information
- `DELETE /api/v1/providers/{provider_id}` - Deactivate a provider

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel an appointment

### Medical Records
- `GET /api/v1/medical-records` - List medical records with filtering
- `POST /api/v1/medical-records` - Create a medical record
- `GET /api/v1/medical-records/{record_id}` - Get medical record details
- `PUT /api/v1/medical-records/{record_id}` - Update a medical record
- `DELETE /api/v1/medical-records/{record_id}` - Delete a medical record

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage for demonstration purposes. Data is seeded on startup with sample patients, providers, appointments, and medical records.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |