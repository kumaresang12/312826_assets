# Hospital Management System API

API for managing patients, appointments, doctors, and billing in a hospital setting.

## Features

- **Patient Management**: Create, update, delete, and search patients with filtering by gender and blood type
- **Doctor Management**: Manage doctors with specialties, consultation fees, and availability status
- **Appointment Scheduling**: Book appointments with conflict detection and status tracking
- **Billing/Invoices**: Generate and manage invoices with automatic tax calculation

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
docker build -t hospital-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-management-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Patients
- `GET /api/v1/patients` - List all patients (with filtering, sorting, pagination)
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient

### Doctors
- `GET /api/v1/doctors` - List all doctors (with filtering, sorting, pagination)
- `POST /api/v1/doctors` - Create a new doctor
- `GET /api/v1/doctors/{doctor_id}` - Get doctor by ID
- `PUT /api/v1/doctors/{doctor_id}` - Update doctor
- `DELETE /api/v1/doctors/{doctor_id}` - Delete doctor

### Appointments
- `GET /api/v1/appointments` - List all appointments (with filtering, sorting, pagination)
- `POST /api/v1/appointments` - Create a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment by ID
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Delete appointment

### Invoices
- `GET /api/v1/invoices` - List all invoices (with filtering, sorting, pagination)
- `POST /api/v1/invoices` - Create a new invoice
- `GET /api/v1/invoices/{invoice_id}` - Get invoice by ID
- `PUT /api/v1/invoices/{invoice_id}` - Update invoice
- `DELETE /api/v1/invoices/{invoice_id}` - Delete invoice

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Business Rules

- Emails must be unique across patients and doctors
- Doctors must have "active" status to accept new appointments
- Appointment times cannot overlap for the same doctor
- Invoices with "paid" status cannot be deleted
- Patients with existing appointments or invoices cannot be deleted
- Doctors with future scheduled appointments cannot be deleted
- Invoice due date must be on or after the issue date
- Tax is calculated at 10% of the subtotal