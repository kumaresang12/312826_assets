# Hospital Consultation System API

API for managing hospital consultations, patients, and prescriptions.

## Features

- **Patient Management**: Create, read, update, and delete patient records with MRN tracking
- **Consultation Management**: Schedule and manage medical consultations with SOAP notes
- **Vital Signs**: Record and track patient vital signs during consultations
- **Prescription Management**: Create and track prescriptions with refill management
- **Medication Database**: Maintain a database of medications with drug information
- **Dashboard Statistics**: View summary statistics and recent activity

## Quick Start

### Running Locally

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Running with Docker

1. Build the image:
```bash
docker build -t hospital-consultation-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-consultation-system
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Delete a patient
- `GET /api/v1/patients/{patient_id}/summary` - Get patient summary dashboard

### Consultations
- `GET /api/v1/consultations` - List consultations with filtering
- `POST /api/v1/consultations` - Create a new consultation
- `GET /api/v1/consultations/{consultation_id}` - Get consultation details
- `PUT /api/v1/consultations/{consultation_id}` - Update consultation
- `DELETE /api/v1/consultations/{consultation_id}` - Delete a consultation
- `POST /api/v1/consultations/{consultation_id}/vitals` - Add vital signs

### Prescriptions
- `GET /api/v1/prescriptions` - List prescriptions with filtering
- `POST /api/v1/prescriptions` - Create a new prescription
- `GET /api/v1/prescriptions/{prescription_id}` - Get prescription details
- `PUT /api/v1/prescriptions/{prescription_id}` - Update prescription
- `DELETE /api/v1/prescriptions/{prescription_id}` - Delete a prescription

### Medications
- `GET /api/v1/medications` - Search medications database
- `POST /api/v1/medications` - Add a new medication
- `GET /api/v1/medications/{medication_id}` - Get medication details
- `PUT /api/v1/medications/{medication_id}` - Update medication
- `DELETE /api/v1/medications/{medication_id}` - Soft delete a medication

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This application uses in-memory storage. All data is reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)