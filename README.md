# Patient Management System API

API for managing patients, appointments, medical records, and billing.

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t patient-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 patient-management-system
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
- `DELETE /api/v1/patients/{patient_id}` - Deactivate a patient

### Providers
- `GET /api/v1/providers` - List providers
- `POST /api/v1/providers` - Create a new provider
- `GET /api/v1/providers/{provider_id}` - Get provider details
- `PUT /api/v1/providers/{provider_id}` - Update provider information
- `DELETE /api/v1/providers/{provider_id}` - Deactivate a provider

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel appointment
- `PATCH /api/v1/appointments/{appointment_id}/status` - Update appointment status

### Medical Records
- `GET /api/v1/medical-records` - List medical records
- `POST /api/v1/medical-records` - Create a medical record
- `GET /api/v1/medical-records/{record_id}` - Get record details
- `PUT /api/v1/medical-records/{record_id}` - Update record
- `DELETE /api/v1/medical-records/{record_id}` - Delete record

### Invoices
- `GET /api/v1/invoices` - List invoices
- `POST /api/v1/invoices` - Create an invoice
- `GET /api/v1/invoices/{invoice_id}` - Get invoice details
- `PUT /api/v1/invoices/{invoice_id}` - Update invoice
- `DELETE /api/v1/invoices/{invoice_id}` - Cancel invoice
- `POST /api/v1/invoices/{invoice_id}/payments` - Record a payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Sample Data

The application comes pre-loaded with sample data including:
- 3 patients
- 3 healthcare providers
- 3 appointments
- 3 medical records
- 3 invoices with various statuses