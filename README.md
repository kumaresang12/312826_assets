# Hospital Patient Management System API

HIPAA-compliant API for patient registration, appointments, and medical records management.

## Features

- **Patient Management**: Register, update, and manage patient records with unique MRN generation
- **Provider Management**: Manage healthcare providers with NPI validation
- **Appointment Scheduling**: Schedule, update, and track appointments with status management
- **Medical Records**: Create and manage medical records linked to patients and providers
- **Dashboard**: Real-time statistics and today's appointments overview

## Quick Start

### Using Python

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t hospital-api .

# Run the container
docker run -p 8000:8000 hospital-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Deactivate a patient record

### Providers
- `GET /api/v1/providers` - List healthcare providers
- `POST /api/v1/providers` - Add a new provider
- `GET /api/v1/providers/{provider_id}` - Get provider by ID
- `PUT /api/v1/providers/{provider_id}` - Update provider information
- `DELETE /api/v1/providers/{provider_id}` - Deactivate a provider

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment by ID
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment details
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel an appointment
- `PATCH /api/v1/appointments/{appointment_id}/status` - Update appointment status

### Medical Records
- `GET /api/v1/medical-records` - List medical records with filtering
- `POST /api/v1/medical-records` - Create a new medical record
- `GET /api/v1/medical-records/{record_id}` - Get medical record by ID
- `PUT /api/v1/medical-records/{record_id}` - Update medical record
- `DELETE /api/v1/medical-records/{record_id}` - Delete medical record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/todays-appointments` - Get today's appointments

## Data Storage

This application uses in-memory storage for demonstration purposes. Data persists for the lifetime of the application process but is reset on restart.

## Sample Data

The application is pre-seeded with sample data including:
- 4 patients with complete demographic information
- 4 healthcare providers across different specialties
- 5 appointments (past and upcoming)
- 4 medical records of various types

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |