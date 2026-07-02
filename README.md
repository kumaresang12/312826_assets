# YCCE Clinic Management System

A simplified clinic management system for YCCE College single-specialty clinic with patient management, appointments, and basic billing.

## Features

- **Patient Management**: Register, update, and manage patient records
- **Appointment Scheduling**: Schedule, reschedule, and track appointments
- **Billing & Invoicing**: Create invoices, track payments, and manage billing
- **Dashboard**: View clinic statistics and today's appointments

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

The API will be available at `http://localhost:8000`

### Using Docker

Build and run:
```bash
docker build -t ycce-clinic .
docker run -p 8000:8000 ycce-clinic
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Patients
- `GET /api/v1/patients` - List all patients (with filtering and pagination)
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Deactivate a patient record

### Appointments
- `GET /api/v1/appointments` - List appointments (with filtering)
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel appointment
- `PATCH /api/v1/appointments/{appointment_id}/status` - Update appointment status

### Invoices
- `GET /api/v1/invoices` - List invoices (with filtering)
- `POST /api/v1/invoices` - Create a new invoice
- `GET /api/v1/invoices/{invoice_id}` - Get invoice details
- `PUT /api/v1/invoices/{invoice_id}` - Update invoice
- `DELETE /api/v1/invoices/{invoice_id}` - Cancel invoice
- `POST /api/v1/invoices/{invoice_id}/payments` - Record a payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/today-appointments` - Get today's appointments
- `GET /api/v1/dashboard/recent-patients` - Get recently registered patients

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional, defaults to empty)