# Hospital Management System API

API for managing patients, appointments, and clinical workflows in a hospital setting.

## Features

- **Patient Management**: Create, read, update, and delete patient records
- **Doctor Management**: Manage doctor profiles and specializations
- **Appointment Scheduling**: Schedule and manage patient appointments with conflict detection
- **Medical Records**: Maintain comprehensive medical records for patients
- **Dashboard Statistics**: View summary statistics and recent activity

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository and navigate to the project directory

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
docker build -t hospital-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Patients
- `GET /api/v1/patients` - List all patients (with filtering, sorting, pagination)
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient

### Doctors
- `GET /api/v1/doctors` - List all doctors (with filtering, sorting, pagination)
- `POST /api/v1/doctors` - Create a new doctor
- `GET /api/v1/doctors/{doctor_id}` - Get doctor details
- `PUT /api/v1/doctors/{doctor_id}` - Update doctor
- `DELETE /api/v1/doctors/{doctor_id}` - Delete doctor

### Appointments
- `GET /api/v1/appointments` - List all appointments (with filtering, sorting, pagination)
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel/delete appointment

### Medical Records
- `GET /api/v1/medical-records` - List all medical records (with filtering, sorting, pagination)
- `POST /api/v1/medical-records` - Create a new medical record
- `GET /api/v1/medical-records/{record_id}` - Get medical record details
- `PUT /api/v1/medical-records/{record_id}` - Update medical record
- `DELETE /api/v1/medical-records/{record_id}` - Delete medical record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This application uses an in-memory data store. All data is lost when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## License

MIT License