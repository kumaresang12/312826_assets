# Patient Management System API

API for patient registration, appointment scheduling, and medical records management.

## Features

- **Patient Management**: Register, update, and manage patient records with MRN auto-generation
- **Provider Management**: Manage healthcare providers with NPI validation
- **Appointment Scheduling**: Schedule appointments with conflict detection
- **Medical Records**: Create and manage various types of medical records
- **Dashboard**: View statistics and today's appointments

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd patient-management-system
```

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t patient-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 patient-management-system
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
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Deactivate patient

### Providers
- `GET /api/v1/providers` - List providers
- `POST /api/v1/providers` - Add a new provider
- `GET /api/v1/providers/{provider_id}` - Get provider by ID
- `PUT /api/v1/providers/{provider_id}` - Update provider
- `DELETE /api/v1/providers/{provider_id}` - Deactivate provider

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment by ID
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel appointment

### Medical Records
- `GET /api/v1/medical-records` - List medical records
- `POST /api/v1/medical-records` - Create a medical record
- `GET /api/v1/medical-records/{record_id}` - Get record by ID
- `PUT /api/v1/medical-records/{record_id}` - Update record
- `DELETE /api/v1/medical-records/{record_id}` - Delete record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/today-appointments` - Get today's appointments

## Data Storage

This application uses an in-memory data store. All data is reset when the application restarts. Sample seed data is automatically loaded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)