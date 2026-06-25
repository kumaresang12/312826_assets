# Hospital Management System API

A simplified hospital management system with patient registration, appointment scheduling, and doctor management.

## Features

- **Patient Management**: Register, update, and manage patient records
- **Doctor Management**: Add and manage doctors with specialties
- **Appointment Scheduling**: Schedule, update, and track appointments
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

3. Access the API at `http://localhost:8000`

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

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List all patients (with filtering, sorting, pagination)
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Delete a patient

### Doctors
- `GET /api/v1/doctors` - List all doctors (with filtering, sorting, pagination)
- `POST /api/v1/doctors` - Add a new doctor
- `GET /api/v1/doctors/{doctor_id}` - Get doctor by ID
- `PUT /api/v1/doctors/{doctor_id}` - Update doctor information
- `DELETE /api/v1/doctors/{doctor_id}` - Delete a doctor

### Appointments
- `GET /api/v1/appointments` - List all appointments (with filtering, sorting, pagination)
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment by ID
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment information
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel/delete an appointment
- `PATCH /api/v1/appointments/{appointment_id}/status` - Update appointment status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/upcoming-appointments` - Get today's upcoming appointments

## Data Storage

This application uses in-memory storage for simplicity. Data persists only for the lifetime of the application process. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)