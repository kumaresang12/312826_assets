# Patient Management System API

API for patient registration, appointment scheduling, and medical records management.

## Features

- **Patient Management**: Register, update, and manage patient records with MRN tracking
- **Provider Management**: Manage healthcare providers with specialty and department tracking
- **Appointment Scheduling**: Schedule appointments with conflict detection and status tracking
- **Medical Records**: Create and manage medical records linked to patients and providers
- **Dashboard**: Real-time statistics and today's appointments overview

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
docker build -t patient-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 patient-management-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Deactivate a patient

### Providers
- `GET /api/v1/providers` - List providers with filtering
- `POST /api/v1/providers` - Register a new provider
- `GET /api/v1/providers/{provider_id}` - Get provider by ID
- `PUT /api/v1/providers/{provider_id}` - Update provider information
- `DELETE /api/v1/providers/{provider_id}` - Deactivate a provider

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment by ID
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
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

## Data Model

### Patient
- Auto-generated MRN (MRN-NNNNNN format)
- Status: active, inactive, deceased
- Contact and insurance information

### Provider
- Auto-generated provider ID (PRV-NNNNNN format)
- Status: active, inactive, on_leave
- Specialty and department tracking

### Appointment
- Auto-generated appointment number (APT-NNNNNN format)
- Types: in_person, telehealth
- Status workflow: scheduled → confirmed → checked_in → in_progress → completed

### Medical Record
- Auto-generated record number (REC-NNNNNN format)
- Types: observation, condition, medication, procedure, note
- Links to patient, provider, and optionally appointment

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional)