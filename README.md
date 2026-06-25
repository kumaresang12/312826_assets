# Hospital Appointment and Patient Management System API

API for managing patients, doctors, appointments, and billing in a hospital environment.

## Features

- **Patient Management**: Register, update, and manage patient records with MRN generation
- **Doctor Management**: Manage doctor profiles, specializations, and availability
- **Appointment Scheduling**: Book, reschedule, and track appointments with conflict detection
- **Billing & Invoicing**: Create invoices, process payments, and track billing status
- **Dashboard Statistics**: Real-time metrics and analytics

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
docker build -t hospital-api .

# Run the container
docker run -p 8000:8000 hospital-api
```

## API Documentation

Once running, access the interactive API documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Patients
- `GET /api/v1/patients` - List patients (with search, filter, pagination)
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient

### Doctors
- `GET /api/v1/doctors` - List doctors (with search, filter, pagination)
- `POST /api/v1/doctors` - Register a new doctor
- `GET /api/v1/doctors/{doctor_id}` - Get doctor details
- `PUT /api/v1/doctors/{doctor_id}` - Update doctor
- `DELETE /api/v1/doctors/{doctor_id}` - Delete doctor
- `GET /api/v1/doctors/{doctor_id}/availability` - Get available time slots

### Appointments
- `GET /api/v1/appointments` - List appointments (with filters)
- `POST /api/v1/appointments` - Book a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel appointment
- `POST /api/v1/appointments/{appointment_id}/check-in` - Check in patient
- `POST /api/v1/appointments/{appointment_id}/no-show` - Mark as no-show

### Invoices
- `GET /api/v1/invoices` - List invoices (with filters)
- `POST /api/v1/invoices` - Create a new invoice
- `GET /api/v1/invoices/{invoice_id}` - Get invoice details
- `PUT /api/v1/invoices/{invoice_id}` - Update invoice
- `DELETE /api/v1/invoices/{invoice_id}` - Delete invoice (draft only)
- `POST /api/v1/invoices/{invoice_id}/payments` - Record a payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Sample Data

The application comes pre-seeded with sample data including:
- 4 patients with various insurance providers
- 4 doctors with different specializations
- 4 scheduled appointments
- 3 invoices with items
- 1 partial payment

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Business Rules

- Appointments must be scheduled 1-30 days in advance
- Doctors cannot be double-booked for overlapping time slots
- No-show marking increments patient's no-show count
- Payment amount cannot exceed invoice balance due
- Only draft invoices can be deleted
- Doctors with future appointments cannot be deleted