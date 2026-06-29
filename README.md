# Hospital Patient Management System API

API for managing patients, appointments, and billing in a hospital setting.

## Features

- **Patient Management**: Register, update, and manage patient records with comprehensive medical information
- **Appointment Scheduling**: Book, reschedule, and track appointments across multiple departments
- **Billing & Invoicing**: Create invoices, record payments, and track outstanding balances
- **Dashboard Statistics**: Real-time overview of hospital operations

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

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t hospital-patient-management .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-patient-management
```

## API Documentation

Once running, access:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient information
- `DELETE /api/v1/patients/{id}` - Deactivate patient record

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Book a new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Invoices
- `GET /api/v1/invoices` - List invoices with filtering
- `POST /api/v1/invoices` - Create a new invoice
- `GET /api/v1/invoices/{id}` - Get invoice details
- `PUT /api/v1/invoices/{id}` - Update invoice
- `DELETE /api/v1/invoices/{id}` - Delete draft invoice
- `POST /api/v1/invoices/{id}/payments` - Record payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Sample Data

The application is seeded with sample data including:
- 4 patients with varying medical histories
- 4 appointments across different departments
- 4 invoices in various statuses (draft, pending, overdue, partially paid)