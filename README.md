# Hospital Management System API

API for managing patient records, appointments, and billing.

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
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List all patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Delete a patient record

### Appointments
- `GET /api/v1/appointments` - List all appointments with filtering
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update an appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel/delete an appointment

### Invoices
- `GET /api/v1/invoices` - List all invoices with filtering
- `POST /api/v1/invoices` - Create a new invoice
- `GET /api/v1/invoices/{invoice_id}` - Get invoice details
- `PUT /api/v1/invoices/{invoice_id}` - Update an invoice
- `DELETE /api/v1/invoices/{invoice_id}` - Delete an invoice

### Payments
- `POST /api/v1/invoices/{invoice_id}/payments` - Record a payment against an invoice

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Sample Data

The application automatically seeds sample data on startup including:
- 4 patients with varying information
- 4 appointments across different types
- 3 invoices with line items
- 1 payment recorded