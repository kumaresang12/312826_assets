# ER Patient Management System

Emergency Department patient management system with triage, bed management, and medication tracking.

## Features

- **Patient Management**: Register, update, and track patients through the ED workflow
- **Triage Assessment**: ESI-based triage with vital signs tracking
- **Bed Management**: Track bed availability, assignments, and status across zones
- **Medication Orders**: CPOE with barcode verification and administration tracking
- **Dashboard**: Real-time statistics and patient counts by status

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Run the application:
   ```bash
   python app.py
   ```

4. Access the API at `http://localhost:8000`

### Docker

Build and run with Docker:

```bash
docker build -t er-patient-management .
docker run -p 8000:8000 er-patient-management
```

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient information
- `DELETE /api/v1/patients/{id}` - Discharge and archive patient
- `POST /api/v1/patients/{id}/triage` - Perform triage assessment

### Beds
- `GET /api/v1/beds` - List beds with status and zone filtering
- `POST /api/v1/beds` - Add a new bed
- `GET /api/v1/beds/{id}` - Get bed details
- `PUT /api/v1/beds/{id}` - Update bed status
- `DELETE /api/v1/beds/{id}` - Remove bed from system
- `POST /api/v1/beds/{id}/assign` - Assign patient to bed
- `POST /api/v1/beds/{id}/release` - Release bed for cleaning

### Medications
- `GET /api/v1/medications` - List medication orders
- `POST /api/v1/medications` - Create medication order
- `GET /api/v1/medications/{id}` - Get order details
- `PUT /api/v1/medications/{id}` - Update order
- `DELETE /api/v1/medications/{id}` - Cancel order
- `POST /api/v1/medications/{id}/administer` - Record administration

### Dashboard
- `GET /api/v1/dashboard/stats` - Get ER statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## Data Model

### Patient Statuses
- `waiting` - In waiting room
- `in_treatment` - Assigned to bed
- `admitted` - Being admitted to hospital
- `discharged` - Left ED

### ESI Triage Levels
- Level 1: Immediate (resuscitation)
- Level 2: Emergent
- Level 3: Urgent
- Level 4: Less urgent
- Level 5: Non-urgent

### Bed Zones
- `trauma` - Trauma bay
- `critical` - Critical care
- `general` - General treatment
- `pediatric` - Pediatric area
- `isolation` - Isolation rooms

### Bed Statuses
- `available` - Ready for patient
- `occupied` - Patient assigned
- `cleaning` - Being cleaned
- `maintenance` - Out of service

### Medication Routes
- `oral` - By mouth
- `iv` - Intravenous
- `im` - Intramuscular
- `subcutaneous` - Under skin
- `topical` - On skin
- `inhalation` - Breathed in

## Sample Data

The application starts with sample data including:
- 9 beds across different zones
- 5 patients at various stages
- Triage assessments for 4 patients
- 5 medication orders

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes