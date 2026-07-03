# Hospital Management System - Billing & Revenue Cycle API

A comprehensive REST API for managing hospital billing, insurance claims processing, and revenue cycle operations.

## Features

- **Patient Management**: Complete CRUD operations for patient records with insurance information
- **Invoice Processing**: Create, track, and manage patient invoices with automatic status updates
- **Claims Management**: Submit and track insurance claims with approval workflows
- **Revenue Dashboard**: Real-time analytics for revenue cycle performance metrics

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the application
docker build -t hospital-billing-api .
docker run -p 8000:8000 hospital-billing-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI/Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/health`

## Core Endpoints

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient information

### Invoices
- `GET /api/v1/invoices` - List invoices with filtering
- `POST /api/v1/invoices` - Create new invoice
- `GET /api/v1/invoices/{id}` - Get invoice details
- `PUT /api/v1/invoices/{id}` - Update invoice

### Claims
- `GET /api/v1/claims` - List insurance claims
- `POST /api/v1/claims` - Create new claim
- `GET /api/v1/claims/{id}` - Get claim details
- `PUT /api/v1/claims/{id}` - Update claim
- `POST /api/v1/claims/{id}/submit` - Submit claim to insurance

### Analytics
- `GET /api/v1/revenue-dashboard` - Revenue cycle dashboard metrics

## Business Logic

### Patient Management
- Unique SSN validation across all patient records
- Auto-generated patient numbers (PAT-001, PAT-002, etc.)
- Insurance status tracking (active, inactive, pending)

### Invoice Processing
- Automatic due date calculation (service date + 30 days)
- Real-time balance calculation (amount - paid amount)
- Overdue status detection for unpaid invoices past due date
- Status transitions: draft → sent → paid/overdue

### Claims Workflow
- Claims linked to specific patients and invoices
- Status tracking: pending → submitted → approved/denied
- Automatic claim number generation (CLM-001, CLM-002, etc.)
- Submission timestamp tracking

### Revenue Analytics
- Total revenue calculations by time period
- Outstanding accounts receivable tracking
- Days sales outstanding metrics
- Claim submission rate analysis

## Data Storage

This application uses in-memory storage for development and testing. Data is automatically seeded with sample records on startup and persists for the lifetime of the application process.

## Environment Configuration

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Available configuration options:
- `APP_BASE_PATH`: Base URL path for deployment (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Sample Data

The application automatically creates sample data including:
- 3 sample patients with different insurance providers
- 4 sample invoices with various statuses and dates
- 3 sample insurance claims in different stages

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization using Python type hints
- **In-Memory Storage**: Lightweight data persistence for development
- **Modular Design**: Separate layers for routes, services, and data models

## Development

The codebase follows these patterns:
- `/src/routes/`: API endpoint definitions
- `/src/services/`: Business logic and data operations  
- `/src/schemas/`: Pydantic models for request/response validation
- `/src/database.py`: In-memory data store management

## Health Monitoring

The API includes health check endpoints for monitoring:
- `GET /api/health` - Basic health status
- `GET /api/v1/health` - Detailed health information

## Error Handling

All endpoints return structured error responses with:
- HTTP status codes
- Error type classification
- Detailed error messages
- Additional context where applicable