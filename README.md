# Hospital Management System API

API for managing patients, clinical encounters, and prescriptions in a hospital setting.

## Features

- **Patient Management**: Register, update, and manage patient records with MRN auto-generation
- **Clinical Encounters**: Document patient visits with vitals, SOAP notes, and ICD-10 codes
- **Prescriptions**: Create and manage prescriptions linked to encounters
- **Dashboard**: View aggregate statistics and recent activity
- **Audit Logging**: Track all CRUD operations for compliance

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
4. View API documentation at `http://localhost:8000/docs`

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
- `GET /api/v1/health` - Service health check

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Delete patient record
- `GET /api/v1/patients/{patient_id}/encounters` - List patient's encounters

### Encounters
- `GET /api/v1/encounters` - List encounters with filtering
- `POST /api/v1/encounters` - Create a new encounter
- `GET /api/v1/encounters/{encounter_id}` - Get encounter details
- `PUT /api/v1/encounters/{encounter_id}` - Update encounter
- `DELETE /api/v1/encounters/{encounter_id}` - Delete encounter
- `GET /api/v1/encounters/{encounter_id}/prescriptions` - List encounter prescriptions

### Prescriptions
- `GET /api/v1/prescriptions` - List prescriptions with filtering
- `POST /api/v1/prescriptions` - Create a new prescription
- `GET /api/v1/prescriptions/{prescription_id}` - Get prescription details
- `PUT /api/v1/prescriptions/{prescription_id}` - Update prescription
- `DELETE /api/v1/prescriptions/{prescription_id}` - Delete prescription

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs with filtering

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. The application is pre-seeded with sample data on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Status Transitions

### Encounter Status
- Draft → In Progress → Completed → Signed
- Backward transitions are not allowed

### Prescription Status
- Active → Completed, Cancelled, or Expired
- No other transitions allowed once changed from Active