# Inpatient Care Management API

API for bed management, medication administration, nurse rounds documentation, and discharge planning.

## Features

- **Bed Management**: Track bed status, ward assignments, isolation rooms, and occupancy
- **Patient Management**: Admit patients, assign beds, track status and medical information
- **Medication Administration**: Schedule and record medication administrations
- **Nurse Rounds**: Document patient assessments with vital signs and findings
- **Discharge Planning**: Create and manage patient discharge plans
- **Dashboard**: Real-time statistics on bed occupancy, patients, and care metrics

## Quick Start

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t inpatient-care-management .

# Run the container
docker run -p 8000:8000 inpatient-care-management
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Beds
- `GET /api/v1/beds` - List all beds (with filtering and pagination)
- `POST /api/v1/beds` - Create a new bed
- `GET /api/v1/beds/{bed_id}` - Get bed by ID
- `PUT /api/v1/beds/{bed_id}` - Update bed
- `DELETE /api/v1/beds/{bed_id}` - Delete bed

### Patients
- `GET /api/v1/patients` - List all patients (with filtering and pagination)
- `POST /api/v1/patients` - Admit a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Discharge patient

### Medication Administrations
- `GET /api/v1/medication-administrations` - List medication records
- `POST /api/v1/medication-administrations` - Record medication administration
- `GET /api/v1/medication-administrations/{administration_id}` - Get by ID
- `PUT /api/v1/medication-administrations/{administration_id}` - Update record
- `DELETE /api/v1/medication-administrations/{administration_id}` - Delete record

### Nurse Rounds
- `GET /api/v1/nurse-rounds` - List nurse round records
- `POST /api/v1/nurse-rounds` - Record a nurse round
- `GET /api/v1/nurse-rounds/{round_id}` - Get round by ID
- `PUT /api/v1/nurse-rounds/{round_id}` - Update round record
- `DELETE /api/v1/nurse-rounds/{round_id}` - Delete round record

### Discharge Plans
- `GET /api/v1/discharge-plans` - List discharge plans
- `POST /api/v1/discharge-plans` - Create a discharge plan
- `GET /api/v1/discharge-plans/{plan_id}` - Get plan by ID
- `PUT /api/v1/discharge-plans/{plan_id}` - Update plan
- `DELETE /api/v1/discharge-plans/{plan_id}` - Delete plan

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for reverse proxy setups | (empty) |

## Sample Data

The application is pre-seeded with sample data including:
- 5 hospital beds across ICU, Medical, and Surgical wards
- 3 patients with various conditions
- 4 medication administration records
- 3 nurse round records
- 2 discharge plans