# Hospital Management System API

A simplified hospital management system with patient registration, appointments, and medical records.

## Features

- **Patient Management**: Register, update, and manage patient records with MRN generation
- **Doctor Management**: Manage doctor profiles with department assignments
- **Appointment Scheduling**: Schedule and track appointments between patients and doctors
- **Medical Records**: Create and manage patient medical records
- **Dashboard Statistics**: View system-wide statistics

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

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List all patients (with filtering, sorting, pagination)
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Delete patient record

### Doctors
- `GET /api/v1/doctors` - List all doctors (with filtering, sorting, pagination)
- `POST /api/v1/doctors` - Add a new doctor
- `GET /api/v1/doctors/{doctor_id}` - Get doctor details
- `PUT /api/v1/doctors/{doctor_id}` - Update doctor information
- `DELETE /api/v1/doctors/{doctor_id}` - Remove a doctor

### Appointments
- `GET /api/v1/appointments` - List all appointments (with filtering, sorting, pagination)
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel/delete appointment

### Medical Records
- `GET /api/v1/medical-records` - List medical records (with filtering, sorting, pagination)
- `POST /api/v1/medical-records` - Create a new medical record
- `GET /api/v1/medical-records/{record_id}` - Get medical record details
- `PUT /api/v1/medical-records/{record_id}` - Update medical record
- `DELETE /api/v1/medical-records/{record_id}` - Delete medical record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data persists only while the application is running and will be reset on restart. Sample data is automatically seeded on startup.