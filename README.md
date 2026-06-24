# Hospital Management System API

RESTful API for hospital appointment scheduling and doctor allocation.

## Features

- **Doctor Management**: Create, read, update, delete doctors with specialization tracking
- **Patient Management**: Register and manage patient records
- **Appointment Scheduling**: Schedule, confirm, complete, or cancel appointments
- **Dashboard**: View statistics and today's appointments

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

### Using Docker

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
- `GET /api/v1/health` - Check service health

### Doctors
- `GET /api/v1/doctors` - List all doctors (with filtering and pagination)
- `POST /api/v1/doctors` - Create a new doctor
- `GET /api/v1/doctors/{doctor_id}` - Get doctor by ID
- `PUT /api/v1/doctors/{doctor_id}` - Update doctor
- `DELETE /api/v1/doctors/{doctor_id}` - Delete doctor

### Patients
- `GET /api/v1/patients` - List all patients (with filtering and pagination)
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient

### Appointments
- `GET /api/v1/appointments` - List all appointments (with filtering and pagination)
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment by ID
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Delete appointment
- `PATCH /api/v1/appointments/{appointment_id}/status` - Update appointment status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/today-appointments` - Get today's appointments

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data persists only during the application's runtime and is seeded with sample data on startup.