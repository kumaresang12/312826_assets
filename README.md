# Inpatient Care Management API

API for bed management, medication administration, nurse rounds, and discharge planning.

## Features

- **Bed Management**: Track bed availability, status, and patient assignments across wards
- **Patient Management**: Admit, track, and manage inpatient records with acuity levels
- **Medication Administration**: Schedule and track medication administration with controlled substance support
- **Nurse Rounds**: Document vital signs and assessments with automatic alert generation
- **Discharge Planning**: Manage discharge workflows including checklists and coordination

## Quick Start

### Using Docker

```bash
docker build -t inpatient-care-api .
docker run -p 8000:8000 inpatient-care-api
```

### Using Python directly

```bash
pip install -r requirements.txt
python app.py
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Beds
- `GET /api/v1/beds` - List all beds with filtering
- `POST /api/v1/beds` - Create a new bed
- `GET /api/v1/beds/stats` - Get bed occupancy statistics
- `GET /api/v1/beds/{bed_id}` - Get a specific bed
- `PUT /api/v1/beds/{bed_id}` - Update a bed
- `DELETE /api/v1/beds/{bed_id}` - Delete a bed

### Patients
- `GET /api/v1/patients` - List all patients with filtering
- `POST /api/v1/patients` - Admit a new patient
- `GET /api/v1/patients/{patient_id}` - Get a specific patient
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Remove patient record

### Medications
- `GET /api/v1/medications` - List medication administrations
- `POST /api/v1/medications` - Schedule a medication
- `GET /api/v1/medications/{medication_id}` - Get a specific medication
- `PUT /api/v1/medications/{medication_id}` - Update medication record
- `DELETE /api/v1/medications/{medication_id}` - Cancel a scheduled medication

### Rounds
- `GET /api/v1/rounds` - List nurse rounds
- `POST /api/v1/rounds` - Document a nurse round
- `GET /api/v1/rounds/{round_id}` - Get a specific round
- `PUT /api/v1/rounds/{round_id}` - Update a round record
- `DELETE /api/v1/rounds/{round_id}` - Delete a round record

### Discharges
- `GET /api/v1/discharges` - List discharge plans
- `POST /api/v1/discharges` - Create a discharge plan
- `GET /api/v1/discharges/{discharge_id}` - Get a specific discharge plan
- `PUT /api/v1/discharges/{discharge_id}` - Update a discharge plan
- `DELETE /api/v1/discharges/{discharge_id}` - Cancel a discharge plan

## Alert Thresholds

The system automatically generates alerts for vital sign abnormalities:
- Temperature > 101°F
- Heart Rate > 120 or < 50 bpm
- Systolic Blood Pressure > 180 or < 90 mmHg
- Oxygen Saturation < 92%

## Sample Data

The API is pre-populated with sample data including:
- 5 beds across ICU, Medical, Surgical, and Pediatrics wards
- 4 patients with various conditions and acuity levels
- Scheduled and administered medications
- Documented nurse rounds with vitals
- An active discharge plan

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)