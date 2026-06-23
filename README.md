# Hospital Management System API

API for managing patients, encounters, medications, and vital signs in a clinical environment.

## Features

- **Patient Management**: Create, read, update, and delete patient records with MRN auto-generation
- **Allergy Tracking**: Record and manage patient allergies with severity levels
- **Encounter Management**: Track inpatient, outpatient, emergency, and telehealth visits
- **Vital Signs Recording**: Capture and monitor patient vital signs with automatic BMI calculation
- **Medication Orders**: Create, verify, and manage medication orders with allergy alerts
- **Dashboard Statistics**: Real-time overview of hospital operations

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t hospital-management-api .

# Run the container
docker run -p 8000:8000 hospital-management-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Patients
- `GET /api/v1/patients` - List patients (with search, filter, sort, pagination)
- `POST /api/v1/patients` - Create patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient

### Allergies
- `GET /api/v1/patients/{patient_id}/allergies` - List patient allergies
- `POST /api/v1/patients/{patient_id}/allergies` - Add allergy to patient
- `DELETE /api/v1/allergies/{allergy_id}` - Delete allergy

### Encounters
- `GET /api/v1/encounters` - List encounters (with filters, sort, pagination)
- `POST /api/v1/encounters` - Create encounter
- `GET /api/v1/encounters/{encounter_id}` - Get encounter by ID
- `PUT /api/v1/encounters/{encounter_id}` - Update encounter
- `DELETE /api/v1/encounters/{encounter_id}` - Delete encounter

### Vital Signs
- `GET /api/v1/encounters/{encounter_id}/vital-signs` - List vital signs for encounter
- `POST /api/v1/encounters/{encounter_id}/vital-signs` - Record vital signs

### Medication Orders
- `GET /api/v1/medication-orders` - List medication orders (with filters, sort, pagination)
- `POST /api/v1/medication-orders` - Create medication order
- `GET /api/v1/medication-orders/{order_id}` - Get medication order by ID
- `PUT /api/v1/medication-orders/{order_id}` - Update medication order
- `DELETE /api/v1/medication-orders/{order_id}` - Delete medication order
- `POST /api/v1/medication-orders/{order_id}/verify` - Verify medication order

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Sample Data

The application is pre-seeded with sample data including:
- 4 patients with various demographics
- Patient allergies (Penicillin, Sulfa drugs, Latex, Aspirin)
- 5 encounters across different types (outpatient, emergency, inpatient, telehealth)
- Vital signs for active encounters
- 5 medication orders with different statuses

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory (no database required)