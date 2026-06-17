# Inpatient Care Management API

API for bed management, medication administration, nurse rounds, and discharge planning.

## Features

- **Bed Management**: Track bed availability, status, and assignments across wards
- **Patient Management**: Admit, track, and discharge patients
- **Medication Administration**: Create medication orders and record administration
- **Nurse Rounds**: Document vital signs and patient assessments
- **Discharge Planning**: Manage discharge plans and complete discharges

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

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t inpatient-care-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 inpatient-care-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Beds
- `GET /api/v1/beds` - List all beds with filtering
- `POST /api/v1/beds` - Create a new bed
- `GET /api/v1/beds/stats` - Get bed occupancy statistics
- `GET /api/v1/beds/{bed_id}` - Get bed by ID
- `PUT /api/v1/beds/{bed_id}` - Update bed
- `DELETE /api/v1/beds/{bed_id}` - Delete bed

### Patients
- `GET /api/v1/patients` - List all patients
- `POST /api/v1/patients` - Admit a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient

### Medications
- `GET /api/v1/medications` - List all medications
- `POST /api/v1/medications` - Create medication order
- `GET /api/v1/medications/{medication_id}` - Get medication by ID
- `PUT /api/v1/medications/{medication_id}` - Update medication
- `DELETE /api/v1/medications/{medication_id}` - Delete medication
- `POST /api/v1/medications/{medication_id}/administer` - Record administration

### Nurse Rounds
- `GET /api/v1/rounds` - List nurse rounds
- `POST /api/v1/rounds` - Create nurse round
- `GET /api/v1/rounds/{round_id}` - Get round by ID
- `PUT /api/v1/rounds/{round_id}` - Update round
- `DELETE /api/v1/rounds/{round_id}` - Delete round

### Discharge Planning
- `GET /api/v1/discharges` - List discharge plans
- `POST /api/v1/discharges` - Create discharge plan
- `GET /api/v1/discharges/{discharge_id}` - Get discharge by ID
- `PUT /api/v1/discharges/{discharge_id}` - Update discharge plan
- `DELETE /api/v1/discharges/{discharge_id}` - Delete discharge plan
- `POST /api/v1/discharges/{discharge_id}/complete` - Complete discharge

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage for demonstration purposes. Data will be reset when the application restarts. Sample data is seeded on startup including:

- 5 hospital beds across ICU, Medical, and Surgical wards
- 3 patients with various conditions
- 4 medication orders
- 3 nurse round records
- 1 discharge plan