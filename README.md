# Hospital Management System API

Complete API for hospital operations including patient management, scheduling, billing, pharmacy, and laboratory workflows.

## Features

- **Patient Management**: Complete CRUD operations for patient records with search and filtering
- **Appointment Scheduling**: Book, update, and manage appointments with doctors
- **Billing System**: Generate and track bills with automatic overdue status updates
- **Pharmacy Management**: Manage medication inventory with stock tracking

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t hospital-management-api .
docker run -p 8000:8000 hospital-management-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at http://localhost:8000

## API Documentation

- **OpenAPI/Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with search and filtering
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Delete patient (soft delete)

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Create new appointment
- `GET /api/v1/appointments/{id}` - Get appointment by ID
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Delete appointment

### Bills
- `GET /api/v1/bills` - List bills with filtering
- `POST /api/v1/bills` - Create new bill
- `GET /api/v1/bills/{id}` - Get bill by ID
- `PUT /api/v1/bills/{id}` - Update bill
- `DELETE /api/v1/bills/{id}` - Delete bill

### Medications
- `GET /api/v1/medications` - List medications with search and filtering
- `POST /api/v1/medications` - Create new medication
- `GET /api/v1/medications/{id}` - Get medication by ID
- `PUT /api/v1/medications/{id}` - Update medication
- `DELETE /api/v1/medications/{id}` - Delete medication

## Query Parameters

### Patients
- `search` - Search by name or email
- `status` - Filter by status (active, inactive, discharged)
- `page`, `page_size` - Pagination

### Appointments
- `patient_id` - Filter by patient
- `doctor_id` - Filter by doctor name (partial match)
- `status` - Filter by status (scheduled, completed, cancelled, no_show)
- `date_from`, `date_to` - Filter by date range
- `page`, `page_size` - Pagination

### Bills
- `patient_id` - Filter by patient
- `status` - Filter by status (pending, paid, overdue, cancelled)
- `date_from`, `date_to` - Filter by service date range
- `page`, `page_size` - Pagination

### Medications
- `search` - Search by medication name
- `category` - Filter by category (antibiotics, painkillers, vitamins, cardiac, diabetes, other)
- `in_stock` - Filter by stock availability (true/false)
- `page`, `page_size` - Pagination

## Business Rules

### Patient Management
- Email addresses must be unique across all patients
- Patient deletion is soft delete (status changed to "inactive")
- Search supports partial matching on first name, last name, and email

### Appointments
- Appointment dates cannot be in the past when creating
- Appointment times must be within business hours (08:00-18:00)
- Patient must exist when creating/updating appointments

### Billing
- Bill numbers are auto-generated as BILL-001, BILL-002, etc.
- Bills automatically become "overdue" if due_date < current_date and status is "pending"
- Patient must exist when creating/updating bills

### Medications
- Stock quantities cannot be negative
- Search supports partial matching on medication names
- `in_stock` filter shows medications with stock_quantity > 0

## Sample Data

The application includes sample data for testing:
- 4 sample patients with realistic information
- 4 sample appointments (mix of scheduled and completed)
- 4 sample bills (various statuses including overdue)
- 5 sample medications across different categories

## Data Storage

This application uses in-memory storage for simplicity. All data is lost when the server restarts. In production, you would integrate with a persistent database.

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
APP_BASE_PATH=  # Optional base path for deployment
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=*
```

## Development

The API is built with:
- **FastAPI** - Modern Python web framework
- **Pydantic v2** - Data validation and serialization
- **Uvicorn** - ASGI server

### Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI application and static file serving
├── schemas.py           # Pydantic request/response models
├── database.py          # In-memory store management
├── models.py            # Data model definitions
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py
    └── core.py          # Business logic and CRUD operations
```

## License

MIT License