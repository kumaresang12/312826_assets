# Hospital Appointment Management System API

API for managing hospital appointments, doctors, patients, and scheduling.

## Features

- **Doctor Management**: CRUD operations for doctors with specialties and availability
- **Patient Management**: CRUD operations for patients with medical records
- **Appointment Scheduling**: Book, update, and manage appointments
- **Availability Checking**: Check doctor availability for specific date ranges
- **Dashboard Statistics**: Get overview of system metrics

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
docker build -t hospital-appointment-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-appointment-system
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Doctors
- `GET /api/v1/doctors` - List all doctors (with filtering, sorting, pagination)
- `POST /api/v1/doctors` - Create a new doctor
- `GET /api/v1/doctors/{doctor_id}` - Get doctor by ID
- `PUT /api/v1/doctors/{doctor_id}` - Update doctor
- `DELETE /api/v1/doctors/{doctor_id}` - Delete doctor
- `GET /api/v1/doctors/{doctor_id}/availability` - Get doctor availability

### Patients
- `GET /api/v1/patients` - List all patients (with filtering, sorting, pagination)
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient

### Appointments
- `GET /api/v1/appointments` - List all appointments (with filtering, sorting, pagination)
- `POST /api/v1/appointments` - Create a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment by ID
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Delete appointment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Doctor Specialties

- general_practice
- cardiology
- dermatology
- neurology
- orthopedics
- pediatrics
- psychiatry

## Appointment Statuses

- scheduled
- confirmed
- completed
- cancelled
- no_show

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`