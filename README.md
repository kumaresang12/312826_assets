# Hospital Appointment Management System API

API for managing hospital appointments, providers, patients, and resources.

## Features

- **Provider Management**: Create, update, delete, and list healthcare providers with specialization, working hours, and status tracking
- **Patient Management**: Full CRUD operations for patient records with insurance and emergency contact information
- **Appointment Scheduling**: Book, reschedule, and cancel appointments with availability checking
- **Dashboard Statistics**: Real-time statistics on appointments, patients, and providers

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

### Providers
- `GET /api/v1/providers` - List all providers (with filtering and pagination)
- `POST /api/v1/providers` - Create a new provider
- `GET /api/v1/providers/{provider_id}` - Get provider details
- `PUT /api/v1/providers/{provider_id}` - Update provider
- `DELETE /api/v1/providers/{provider_id}` - Delete provider
- `GET /api/v1/providers/{provider_id}/availability` - Get provider availability slots

### Patients
- `GET /api/v1/patients` - List all patients (with search and pagination)
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient

### Appointments
- `GET /api/v1/appointments` - List all appointments (with filtering)
- `POST /api/v1/appointments` - Create a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Delete appointment
- `POST /api/v1/appointments/{appointment_id}/cancel` - Cancel appointment
- `POST /api/v1/appointments/{appointment_id}/reschedule` - Reschedule appointment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/todays-appointments` - Get today's appointments

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data is persisted only for the lifetime of the process and will be reset on restart. Sample data is automatically seeded on startup.