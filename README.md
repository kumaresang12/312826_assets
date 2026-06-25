# Hospital Management System API

A simplified hospital management system supporting patient registration, appointment scheduling, and provider management with basic EHR functionality.

## Features

- **Patient Management**: Register, update, and manage patient records
- **Provider Management**: Manage healthcare providers and their specialties
- **Appointment Scheduling**: Schedule, update, and track appointments
- **Medical Records**: Create and manage electronic health records (EHR)
- **Dashboard**: View statistics and upcoming appointments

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t hospital-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-management-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List all patients (with filtering and pagination)
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Delete patient record

### Providers
- `GET /api/v1/providers` - List all providers (with filtering and pagination)
- `POST /api/v1/providers` - Add a new provider
- `GET /api/v1/providers/{provider_id}` - Get provider details
- `PUT /api/v1/providers/{provider_id}` - Update provider information
- `DELETE /api/v1/providers/{provider_id}` - Delete provider record

### Appointments
- `GET /api/v1/appointments` - List all appointments (with filtering and pagination)
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel/delete appointment

### Medical Records
- `GET /api/v1/medical-records` - List medical records (with filtering and pagination)
- `POST /api/v1/medical-records` - Create a new medical record
- `GET /api/v1/medical-records/{record_id}` - Get medical record details
- `PUT /api/v1/medical-records/{record_id}` - Update medical record
- `DELETE /api/v1/medical-records/{record_id}` - Delete medical record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/upcoming-appointments` - Get upcoming appointments

## Data Storage

This application uses in-memory storage for demonstration purposes. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for the application | (empty) |