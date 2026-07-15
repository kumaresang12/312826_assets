# Hospital Patient Management System API

Complete hospital management system with patient registration, appointments, admissions, billing, prescriptions, and diagnostics.

## Features

- **Patient Management**: Register patients, manage patient information, search and filter patients
- **Doctor Management**: View doctor profiles with specializations
- **Appointment Scheduling**: Create, update, and track appointments with conflict detection
- **Hospital Admissions**: Admit patients, manage bed assignments, track discharge
- **Bed Management**: Monitor bed availability across different wards
- **Prescription Management**: Create and track prescriptions with medication details

## Quick Start

### Using Docker

1. **Build and run**:
   ```bash
   docker build -t hospital-management .
   docker run -p 8000:8000 hospital-management
   ```

2. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with search and filtering
- `POST /api/v1/patients` - Register new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient information

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment

### Doctors
- `GET /api/v1/doctors` - List all doctors with specialization filtering

### Admissions
- `GET /api/v1/admissions` - List patient admissions
- `POST /api/v1/admissions` - Admit patient
- `GET /api/v1/admissions/{id}` - Get admission details
- `PUT /api/v1/admissions/{id}` - Update admission (transfers, discharge)

### Beds
- `GET /api/v1/beds` - List hospital beds with availability

### Prescriptions
- `GET /api/v1/prescriptions` - List prescriptions
- `POST /api/v1/prescriptions` - Create new prescription
- `GET /api/v1/prescriptions/{id}` - Get prescription details
- `PUT /api/v1/prescriptions/{id}` - Update prescription

## Data Models

### Patient
- Personal information (name, DOB, gender, contact)
- Insurance details
- Medical history
- Emergency contact
- Status tracking (active/inactive/deceased)

### Appointment
- Patient and doctor assignment
- Scheduling with conflict detection
- Status tracking (scheduled → confirmed → completed)
- Reason and notes

### Admission
- Bed assignment and ward tracking
- Admission and discharge dates
- Doctor assignment
- Transfer capabilities

### Prescription
- Medication details (name, dosage, frequency)
- Duration and instructions
- Status tracking (active/completed/cancelled)

## Business Rules

- **Email Uniqueness**: Patient emails must be unique across the system
- **Appointment Conflicts**: Doctors cannot have overlapping scheduled appointments
- **Bed Availability**: Beds can only be assigned to one patient at a time
- **Auto-numbering**: Patients get sequential numbers (PAT-000001), prescriptions get RX numbers
- **Status Management**: Patient status changes cascade to appointments and prescriptions

## Sample Data

The application starts with sample data including:
- 4 doctors across different specializations
- 20 hospital beds across different wards
- 4 sample patients with realistic information
- Sample appointments and prescriptions

## Environment Configuration

Copy `.env.example` to `.env` and customize:

```bash
# Application base path (for reverse proxy deployment)
APP_BASE_PATH=

# Development mode
DEBUG=false
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **In-Memory Storage**: Simple dict-based storage for development and testing
- **Pydantic**: Data validation and serialization
- **CORS Enabled**: Ready for frontend integration

This system provides a complete foundation for hospital management with room for extension to include billing, lab results, and other healthcare workflows.