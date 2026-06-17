# Hospital Patient Management System API

HIPAA-compliant API for patient registration, appointments, and medical records management.

## Features

- **Patient Management**: Register, update, and manage patient records with MRN auto-generation
- **Provider Management**: Maintain healthcare provider information and specialties
- **Appointment Scheduling**: Book, reschedule, and track appointment status
- **Medical Records**: Create and manage encounter documentation with SOAP notes
- **Dashboard**: Real-time statistics and today's appointment overview

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t hospital-api .

# Run the container
docker run -p 8000:8000 hospital-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Deactivate patient record

### Providers
- `GET /api/v1/providers` - List healthcare providers
- `POST /api/v1/providers` - Add a new provider
- `GET /api/v1/providers/{provider_id}` - Get provider details
- `PUT /api/v1/providers/{provider_id}` - Update provider information
- `DELETE /api/v1/providers/{provider_id}` - Deactivate provider

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel appointment
- `PATCH /api/v1/appointments/{appointment_id}/status` - Update appointment status

### Medical Records
- `GET /api/v1/medical-records` - List medical records with filtering
- `POST /api/v1/medical-records` - Create a new medical record
- `GET /api/v1/medical-records/{record_id}` - Get medical record details
- `PUT /api/v1/medical-records/{record_id}` - Update medical record
- `DELETE /api/v1/medical-records/{record_id}` - Delete medical record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/todays-appointments` - Get today's appointments

## Data Model

### Patient
- Auto-generated MRN (Medical Record Number) in format MRN-XXXXXX
- Status: active, inactive, deceased
- Includes demographics, contact info, insurance, and emergency contact

### Provider
- Healthcare provider with specialty
- Status: active, inactive, on_leave
- Includes license and NPI numbers

### Appointment
- Links patient and provider
- Types: initial_visit, follow_up, annual_physical, urgent, telehealth
- Status workflow: scheduled → confirmed → checked_in → in_progress → completed

### Medical Record
- SOAP notes format (Subjective, Objective, Assessment, Plan)
- Vitals tracking (BP, pulse, temperature, weight, height)
- ICD-10 diagnosis codes support

## Sample Data

The application seeds sample data on startup including:
- 3 healthcare providers (Family Medicine, Internal Medicine, Cardiology)
- 4 patients with complete demographics
- 4 appointments (including today's appointments)
- 3 medical records with clinical documentation