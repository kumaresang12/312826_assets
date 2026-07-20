# Hospital Management System API

A comprehensive Hospital Management System API built with FastAPI, providing endpoints for patient registration, appointment scheduling, billing management, and pharmacy inventory.

## Features

- **Patient Management**: Register, update, and manage patient records
- **Appointment Scheduling**: Schedule and manage patient appointments
- **Billing System**: Generate and manage invoices with insurance tracking
- **Pharmacy Management**: Track medication inventory with low-stock alerts
- **In-memory Storage**: Fast, lightweight data persistence for development
- **Comprehensive API**: Full CRUD operations with filtering and pagination

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t hospital-management .
docker run -p 8000:8000 hospital-management
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: `http://localhost:8000/docs` (Swagger UI)
- **ReDoc Documentation**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Delete patient (soft delete if has appointments)

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Invoices
- `GET /api/v1/invoices` - List invoices with filtering
- `POST /api/v1/invoices` - Create new invoice
- `GET /api/v1/invoices/{id}` - Get invoice details
- `PUT /api/v1/invoices/{id}` - Update invoice

### Medications
- `GET /api/v1/medications` - List medications with inventory filtering
- `POST /api/v1/medications` - Add new medication
- `GET /api/v1/medications/{id}` - Get medication details
- `PUT /api/v1/medications/{id}` - Update medication
- `DELETE /api/v1/medications/{id}` - Remove medication

## Sample Data

The application comes pre-populated with sample data including:
- 4 patient records with realistic information
- 3 upcoming appointments across different specialties
- 3 invoices with varying payment statuses
- 5 medications across different categories (with one low-stock item)

## Key Features

### Patient Management
- Auto-generated patient numbers (P-001, P-002, etc.)
- Comprehensive patient demographics and contact information
- Insurance information tracking
- Active/inactive status management

### Appointment Scheduling
- Prevents scheduling appointments in the past
- Duration tracking (15-240 minutes)
- Multiple appointment statuses (scheduled, completed, cancelled, no-show)
- Doctor assignment and purpose tracking

### Billing System
- Auto-generated invoice numbers (INV-001, INV-002, etc.)
- Automatic total calculations (subtotal + tax)
- Insurance coverage tracking with patient balance calculation
- Overdue invoice detection
- Status workflow (draft → sent → paid/cancelled)

### Pharmacy Management
- Comprehensive medication catalog with categories
- Stock level monitoring with low-stock alerts
- Expiry date tracking
- Manufacturer information
- Automatic low-stock flagging

### Data Validation
- Input validation using Pydantic models
- Email format validation
- Date range validation
- Enum constraint enforcement
- Business rule validation (e.g., no past appointments)

## Environment Configuration

Create a `.env` file based on `.env.example`:

```bash
# Application base path (for subdirectory deployments)
APP_BASE_PATH=/hospital

# Development settings  
DEBUG=false
```

## Development

The application uses an in-memory data store that persists for the lifetime of the application process. This makes it perfect for development, testing, and demonstrations without requiring external database setup.

### Project Structure
```
src/
├── __init__.py
├── main.py          # FastAPI application setup
├── database.py      # In-memory storage management
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response models
├── routes/
│   ├── __init__.py
│   └── api.py       # API route handlers
└── services/
    ├── __init__.py
    └── core.py       # Business logic and CRUD operations
```

## License

This project is licensed under the MIT License.