# Loan Management System API

A comprehensive loan management system built with FastAPI that handles loan applications, approvals, disbursements, EMI management, and repayment tracking.

## Features

- **Customer Management**: Create and manage customer profiles with KYC details
- **Loan Applications**: Submit and track loan applications with risk assessment
- **Loan Processing**: Approve/reject applications and create loans
- **EMI Management**: Generate EMI schedules and track payments
- **Payment Processing**: Record payments and allocate amounts correctly
- **Dashboard**: Real-time statistics and metrics
- **Risk Assessment**: Automated risk tier calculation based on CIBIL scores

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customer Management
- `GET /api/v1/customers` - List customers with search and filters
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer

### Loan Applications
- `GET /api/v1/loan-applications` - List loan applications
- `POST /api/v1/loan-applications` - Create loan application
- `GET /api/v1/loan-applications/{id}` - Get application details
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Loans
- `GET /api/v1/loans` - List active loans
- `GET /api/v1/loans/{id}` - Get loan details
- `POST /api/v1/loans/{id}/disburse` - Disburse loan amount
- `GET /api/v1/loans/{id}/emi-schedule` - Get EMI schedule

### Payments
- `GET /api/v1/payments` - List payments
- `POST /api/v1/payments` - Record payment
- `GET /api/v1/payments/{id}` - Get payment details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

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

4. Visit `http://localhost:8000/docs` for the interactive API documentation

### Using Docker

1. Build the Docker image:
   ```bash
   docker build -t loan-management-system .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 loan-management-system
   ```

## Configuration

The application uses environment variables for configuration. Copy `.env.example` to `.env` and modify as needed:

- `APP_BASE_PATH`: Base path for the application (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Data Storage

This application uses an in-memory data store for simplicity. All data is lost when the application restarts. Sample data is automatically seeded on startup.

## Business Logic

### Risk Assessment
- **Green Tier**: CIBIL score > 750 (low risk)
- **Yellow Tier**: CIBIL score 650-750 (medium risk)
- **Red Tier**: CIBIL score < 650 (high risk)

### EMI Calculation
Uses reducing balance method:
```
EMI = P × r × (1 + r)^n / [(1 + r)^n - 1]
```
Where P = Principal, r = Monthly interest rate, n = Number of months

### Payment Allocation
Payments are allocated in the following order:
1. Overdue interest
2. Penalty charges
3. Current interest
4. Principal amount

## API Documentation

Once the application is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## Sample Data

The application comes with pre-seeded sample data including:
- 3 customers with different profiles
- 3 loan applications in various states
- Complete workflow examples

## Development

### Project Structure
```
src/
├── __init__.py
├── database.py          # In-memory data store
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── main.py              # FastAPI application setup
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py
    └── core.py           # Business logic and CRUD operations
```

### Key Features
- **Type Safety**: Full Pydantic v2 integration for request/response validation
- **Error Handling**: Comprehensive error responses with proper HTTP status codes
- **Pagination**: Built-in pagination for all list endpoints
- **Filtering**: Advanced filtering and sorting capabilities
- **Business Rules**: Automated CIBIL score fetching and risk assessment
- **EMI Generation**: Automated EMI schedule creation on loan disbursement