# Loan Management Platform API

A comprehensive loan management system with customer onboarding, loan application processing, and payment tracking capabilities.

## Features

- **Customer Management**: Create and manage customer profiles with KYC details
- **Loan Applications**: Submit, review, approve/reject loan applications
- **Loan Processing**: Generate loans from approved applications with EMI calculations
- **Payment Tracking**: Record and track loan payments with balance updates
- **EMI Scheduling**: Generate amortization schedules for active loans

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t loan-management-api .
docker run -p 8000:8000 loan-management-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at http://localhost:8000

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Core Entities

### Customer
- Personal details, KYC information, credit scoring
- Auto-generated customer numbers (CUST-XXXXXX)
- Status management (active/inactive/blocked)

### Loan Application
- Application details with risk assessment
- Workflow: draft → submitted → under_review → approved/rejected → disbursed
- Auto-generated application numbers (APP-XXXXXX)

### Loan
- Active loan records created from approved applications
- EMI calculations using standard amortization formula
- Outstanding balance tracking with payment integration
- Auto-generated loan numbers (LOAN-XXXXXX)

### Payment
- Payment recording with multiple types (EMI, prepayment, penalty)
- Integration with loan balance updates
- Auto-generated payment numbers (PAY-XXXXXX)

## Business Logic

### Loan Processing Flow
1. Customer creates loan application in 'draft' status
2. Application moves through review workflow
3. Upon approval, system creates corresponding Loan record
4. EMI schedule generated using compound interest formula
5. Payments update outstanding balance and loan status

### EMI Calculation
Uses standard loan amortization with monthly compounding:
```
EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
```
Where P = Principal, r = Monthly rate, n = Number of months

### Data Relationships
- Customer → Loan Applications (1:many)
- Loan Application → Loan (1:1 for approved applications)
- Loan → Payments (1:many)

## Configuration

### Environment Variables
- `APP_BASE_PATH`: Base URL path for deployment (optional)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

### Data Storage
Uses in-memory dictionary storage for simplicity. Data persists for the application lifetime but is reset on restart.

## Sample Data
The application seeds with:
- 3 sample customers with realistic Indian names and details
- 2 loan applications (1 approved, 1 under review)
- 1 active loan with payment history

## Development

### Project Structure
```
src/
├── main.py              # FastAPI app and static file serving
├── schemas.py           # Pydantic request/response models
├── database.py          # In-memory store management
├── models.py            # Entity collection definitions
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Key Features
- **Validation**: Comprehensive input validation using Pydantic v2
- **Error Handling**: Structured error responses with proper HTTP codes
- **Pagination**: Cursor-based pagination for list endpoints
- **Filtering**: Multi-parameter filtering with search capabilities
- **Sorting**: Configurable sorting on key fields
- **Business Rules**: Loan approval workflows and payment processing

## API Endpoints

### Customers
- `GET /api/v1/customers` - List customers with filtering
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer

### Loan Applications  
- `GET /api/v1/loan-applications` - List applications
- `POST /api/v1/loan-applications` - Create application
- `GET /api/v1/loan-applications/{id}` - Get application details
- `PUT /api/v1/loan-applications/{id}` - Update application
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Loans
- `GET /api/v1/loans` - List active loans
- `GET /api/v1/loans/{id}` - Get loan details
- `GET /api/v1/loans/{id}/emi-schedule` - Get EMI schedule

### Payments
- `GET /api/v1/payments` - List payments
- `POST /api/v1/payments` - Record new payment
- `GET /api/v1/payments/{id}` - Get payment details

## Production Deployment

The application is containerized and ready for deployment. For production use:

1. Replace in-memory storage with persistent database
2. Add authentication and authorization
3. Implement proper logging and monitoring  
4. Add rate limiting and security headers
5. Configure environment-specific settings

## License

This project is for demonstration purposes.