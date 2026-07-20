# Hospital Management System API

Complete hospital operations management system with role-based access control.

## Features

- **Patient Management**: Register and manage patient records with medical record numbers (MRN)
- **Appointment Scheduling**: Schedule and track appointments with doctor availability checking
- **Billing System**: Generate and manage invoices with overdue tracking
- **Inventory Management**: Track medications with low stock alerts and expiry monitoring
- **User Management**: Manage hospital staff with role-based access control

## Quick Start

### Using Docker

```bash
docker build -t hospital-management-api .
docker run -p 8000:8000 hospital-management-api
```

### Local Development

```bash
pip install -r requirements.txt
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: `http://localhost:8000/docs`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`
- **Health Check**: `http://localhost:8000/api/v1/health`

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

### Billing
- `GET /api/v1/billing/invoices` - List invoices with filtering
- `POST /api/v1/billing/invoices` - Create new invoice
- `GET /api/v1/billing/invoices/{id}` - Get invoice details
- `PUT /api/v1/billing/invoices/{id}` - Update invoice

### Inventory
- `GET /api/v1/inventory/medications` - List medications with search
- `POST /api/v1/inventory/medications` - Add new medication
- `GET /api/v1/inventory/medications/{id}` - Get medication details
- `PUT /api/v1/inventory/medications/{id}` - Update medication

### Users
- `GET /api/v1/users` - List system users
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user

## Data Storage

This application uses in-memory storage for demonstration purposes. All data is lost when the application restarts. The system includes sample data for testing.

## Environment Variables

- `APP_BASE_PATH`: Base path for the application (default: "")
- `HOST`: Server host (default: "0.0.0.0")
- `PORT`: Server port (default: 8000)

## Sample Data

The application includes sample data:
- 4 users (2 doctors, 1 nurse, 1 admin)
- 3 patients with complete profiles
- 3 scheduled appointments
- 3 invoices in different statuses
- 4 medications including low stock items

## Business Logic

- **Patient MRN**: Auto-generated as `MRN-YYYYMMDD-NNN`
- **Invoice Numbers**: Auto-generated as `INV-YYYYMMDD-NNN`
- **Employee IDs**: Auto-generated as `EMP-YYYYMMDD-NNN`
- **Appointment Scheduling**: Prevents doctor double-booking
- **Invoice Status**: Automatic overdue detection
- **Medication Alerts**: Low stock and expiry monitoring

## Development

The application follows FastAPI best practices with:
- Pydantic models for request/response validation
- Proper error handling and HTTP status codes
- Comprehensive filtering and pagination
- In-memory data store with relationship handling