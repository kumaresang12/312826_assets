# MedClinic Patient Management API

A simplified clinic management system for patient registration, appointment scheduling, and medical records.

## Features

- **Patient Management**: Register, update, and manage patient records with MRN auto-generation
- **Doctor Management**: Maintain doctor profiles with specialties and availability status
- **Appointment Scheduling**: Book, update, and track appointments with status management
- **Dashboard**: View clinic statistics and upcoming appointments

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
docker build -t medclinic-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 medclinic-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Delete patient

### Doctors
- `GET /api/v1/doctors` - List doctors with filtering
- `POST /api/v1/doctors` - Add new doctor
- `GET /api/v1/doctors/{id}` - Get doctor details
- `PUT /api/v1/doctors/{id}` - Update doctor
- `DELETE /api/v1/doctors/{id}` - Remove doctor

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Book new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Delete appointment
- `PATCH /api/v1/appointments/{id}/status` - Update appointment status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get clinic statistics
- `GET /api/v1/dashboard/upcoming-appointments` - Get today's upcoming appointments

## API Documentation

Once running, access interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data persists only while the application is running. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)