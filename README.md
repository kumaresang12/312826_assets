# ER Patient Management System API

Emergency Department patient management with triage, bed management, handoff, and medication tracking.

## Features

- **Patient Management**: Register, triage, and track ER patients
- **Bed Management**: Assign patients to beds, track occupancy and availability
- **Medication Tracking**: Create and manage medication orders with barcode verification
- **Handoff Communication**: SBAR-format handoff records between providers
- **Dashboard Statistics**: Real-time ER metrics and patient counts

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
docker build -t er-patient-management .
```

2. Run the container:
```bash
docker run -p 8000:8000 er-patient-management
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - System health status

### Patients
- `GET /api/v1/patients` - List all patients (with filtering, sorting, pagination)
- `POST /api/v1/patients` - Register new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Delete patient record
- `PUT /api/v1/patients/{patient_id}/triage` - Update triage assessment

### Beds
- `GET /api/v1/beds` - List all beds (with filtering, pagination)
- `POST /api/v1/beds` - Create new bed
- `GET /api/v1/beds/{bed_id}` - Get bed details
- `PUT /api/v1/beds/{bed_id}` - Update bed information
- `DELETE /api/v1/beds/{bed_id}` - Delete bed
- `POST /api/v1/beds/{bed_id}/assign` - Assign patient to bed
- `POST /api/v1/beds/{bed_id}/release` - Release bed

### Medications
- `GET /api/v1/medications` - List medication orders
- `POST /api/v1/medications` - Create medication order
- `GET /api/v1/medications/{medication_id}` - Get medication order details
- `PUT /api/v1/medications/{medication_id}` - Update medication order
- `DELETE /api/v1/medications/{medication_id}` - Cancel medication order
- `POST /api/v1/medications/{medication_id}/administer` - Record administration

### Handoffs
- `GET /api/v1/handoffs` - List handoff records
- `POST /api/v1/handoffs` - Create handoff record
- `GET /api/v1/handoffs/{handoff_id}` - Get handoff details
- `PUT /api/v1/handoffs/{handoff_id}` - Update handoff record
- `POST /api/v1/handoffs/{handoff_id}/acknowledge` - Acknowledge handoff

### Dashboard
- `GET /api/v1/dashboard/stats` - Get ER dashboard statistics

## Data Model

### Patient Status
- `waiting` - Patient waiting for treatment
- `in_treatment` - Patient currently being treated
- `admitted` - Patient admitted to hospital
- `discharged` - Patient discharged

### Triage Levels (ESI)
- Level 1: Resuscitation (immediate, life-threatening)
- Level 2: Emergent (high risk, severe pain)
- Level 3: Urgent (stable, multiple resources needed)
- Level 4: Less Urgent (stable, one resource needed)
- Level 5: Non-Urgent (stable, no resources needed)

### Bed Types
- `standard` - General ER bed
- `isolation` - Isolation room
- `trauma` - Trauma bay
- `pediatric` - Pediatric bed

### Medication Routes
- `oral`, `iv`, `im`, `subcutaneous`, `topical`, `inhalation`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes