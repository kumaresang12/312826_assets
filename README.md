# Hospital Patient Admission & Discharge API

A FastAPI-based REST API for managing hospital patient admission, clinical assessment, and discharge workflows.

## Features

- **Patient Management**: Register, update, search, and verify patient identities
- **Admission Workflow**: Create and manage patient admissions with bed assignment
- **Clinical Assessments**: Document initial, ongoing, and discharge assessments
- **Discharge Planning**: Create and track discharge plans with status workflows
- **Search & Filtering**: Full-text search and multi-parameter filtering
- **Identity Verification**: 3-point patient identity verification system

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t hospital-api .
docker run -p 8000:8000 hospital-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## Core Endpoints

### Patients
- `GET /api/v1/patients` - List patients with search/filtering
- `POST /api/v1/patients` - Register new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient information
- `DELETE /api/v1/patients/{id}` - Delete patient record
- `POST /api/v1/patients/verify` - Verify patient identity

### Admissions
- `GET /api/v1/admissions` - List admissions
- `POST /api/v1/admissions` - Create new admission
- `GET /api/v1/admissions/{id}` - Get admission details
- `PUT /api/v1/admissions/{id}` - Update admission

### Clinical Assessments
- `GET /api/v1/clinical-assessments` - List assessments
- `POST /api/v1/clinical-assessments` - Create new assessment
- `GET /api/v1/clinical-assessments/{id}` - Get assessment details
- `PUT /api/v1/clinical-assessments/{id}` - Update assessment

### Discharge Plans
- `GET /api/v1/discharge-plans` - List discharge plans
- `POST /api/v1/discharge-plans` - Create new discharge plan
- `GET /api/v1/discharge-plans/{id}` - Get plan details
- `PUT /api/v1/discharge-plans/{id}` - Update discharge plan

## Key Features

### Patient Identity Verification
The API includes a 3-point identity verification system that matches patients based on:
- Name similarity (fuzzy matching)
- Date of birth (exact match)
- Address similarity (fuzzy matching)

### Bed Management
- Automatic validation of bed availability
- Ward and bed number uniqueness for active admissions
- Bed conflict prevention during updates

### Clinical Data Validation
- Vital signs range validation (temperature, heart rate, blood pressure, etc.)
- Allergy constraint enforcement
- Fall risk scoring (0-10 scale)

### Discharge Workflow
Status progression: `draft` → `in_progress` → `ready` → `completed`
- Prevents backward status transitions
- Tracks target discharge dates and barriers
- Equipment and medication tracking

### Data Model

#### Patient
- Auto-generated MRN (PAT-00001 format)
- Computed admission status from active admissions
- PII fields for contact and insurance information

#### Admission
- Links to patient with bed assignment
- Tracks admission source and attending physician
- Status tracking (active/pending_discharge/discharged)

#### Clinical Assessment
- Vital signs and medical history documentation
- Assessment types: initial, ongoing, discharge
- Allergy and medication tracking

#### Discharge Plan
- Destination planning with barrier tracking
- Equipment and follow-up coordination
- Status workflow management

## Sample Data

The application comes pre-populated with realistic sample data including:
- 5 sample patients with diverse demographics
- 3 active admissions across different wards
- Clinical assessments and discharge plans
- Realistic medical scenarios and data

## Environment Configuration

Copy `.env.example` to `.env` to configure:
```bash
APP_BASE_PATH=  # Optional base path for deployment
```

## Architecture

- **FastAPI**: Modern async web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: No external database required
- **Docker Ready**: Production containerization included

The API uses an in-memory data store making it perfect for development, testing, and demo purposes without requiring database setup.