# ER Patient Management System API

Emergency Department patient management system with triage, bed management, and medication tracking.

## Features

- **Patient Management**: Register, triage, and track ER patients
- **Bed Management**: Track bed availability across zones (trauma, general, pediatric, isolation)
- **Medication Orders**: Create, track, and administer medication orders
- **Dashboard**: Real-time statistics for ER operations

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at http://localhost:8000

### Docker

```bash
# Build the image
docker build -t er-patient-management .

# Run the container
docker run -p 8000:8000 er-patient-management
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Patients
- `GET /api/v1/patients` - List patients (with filtering, sorting, pagination)
- `POST /api/v1/patients` - Register new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Remove patient
- `PUT /api/v1/patients/{id}/triage` - Update triage assessment

### Beds
- `GET /api/v1/beds` - List beds (filter by status, zone)
- `POST /api/v1/beds` - Add new bed
- `GET /api/v1/beds/{id}` - Get bed details
- `PUT /api/v1/beds/{id}` - Update bed
- `DELETE /api/v1/beds/{id}` - Remove bed
- `POST /api/v1/beds/{id}/assign` - Assign patient to bed
- `POST /api/v1/beds/{id}/release` - Release bed

### Medications
- `GET /api/v1/medications` - List medication orders
- `POST /api/v1/medications` - Create medication order
- `GET /api/v1/medications/{id}` - Get order details
- `PUT /api/v1/medications/{id}` - Update order
- `DELETE /api/v1/medications/{id}` - Cancel order
- `POST /api/v1/medications/{id}/administer` - Record administration

### Dashboard
- `GET /api/v1/dashboard/stats` - Get ER statistics

## Triage Levels (ESI)

1. **Level 1** - Resuscitation (immediate life-saving intervention)
2. **Level 2** - Emergent (high risk, confused/lethargic, severe pain)
3. **Level 3** - Urgent (requires 2+ resources)
4. **Level 4** - Less Urgent (requires 1 resource)
5. **Level 5** - Non-Urgent (requires no resources)

## Bed Zones

- **Trauma** - For critical/trauma patients
- **General** - Standard ER beds
- **Pediatric** - For pediatric patients
- **Isolation** - For infectious disease patients

## Sample Data

The application seeds with sample data on startup:
- 5 beds across different zones
- 5 patients with various triage levels
- 5 medication orders

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes