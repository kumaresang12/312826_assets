# Loan Management System API

A complete loan management system built with FastAPI for managing customer data, loan applications, risk assessment, and payment tracking.

## Features

- **Customer Management**: Create and manage customer profiles with KYC details
- **Loan Applications**: Submit and track loan applications with automated numbering
- **Risk Assessment**: Built-in risk scoring for loan evaluation
- **Loan Processing**: Approve/reject applications with automatic loan creation
- **Payment Tracking**: Record and track EMI payments and prepayments
- **Dashboard**: Real-time statistics and metrics

## Technology Stack

- **Backend**: Python 3.11+ with FastAPI
- **Data Storage**: In-memory storage (production-ready with proper database)
- **Validation**: Pydantic v2 for request/response validation
- **Documentation**: Auto-generated OpenAPI/Swagger docs

## Quick Start

### Prerequisites

- Python 3.11 or higher
- Docker (optional)

### Local Development

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd loan-management-system
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000/api/v1
   - Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker Deployment

```bash
docker build -t loan-management-system .
docker run -p 8000:8000 loan-management-system
```

## API Endpoints

### Customer Management
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer

### Loan Applications
- `GET /api/v1/loan-applications` - List applications with filtering
- `POST /api/v1/loan-applications` - Submit new application
- `GET /api/v1/loan-applications/{id}` - Get application details
- `PUT /api/v1/loan-applications/{id}` - Update application
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Loans
- `GET /api/v1/loans` - List active loans
- `GET /api/v1/loans/{id}` - Get loan details

### Payments
- `GET /api/v1/loans/{id}/payments` - Get payment history
- `POST /api/v1/loans/{id}/payments` - Record new payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get system statistics

## Data Models

### Customer
- Personal details (name, email, phone, PAN)
- Financial information (income, employment type)
- KYC status and verification

### Loan Application
- Customer reference and loan details
- Risk assessment and approval workflow
- Status tracking and decision history

### Loan
- Active loan details and terms
- EMI calculations and payment schedule
- Outstanding balance tracking

### Payment
- Payment recording and status tracking
- Multiple payment types (EMI, prepayment, penalties)
- Transaction reference and audit trail

## Business Logic

### Application Processing
1. **Submission**: Applications auto-assigned unique numbers (APP-XXXXXX)
2. **Review**: Risk scoring and eligibility assessment
3. **Approval**: Terms finalization and loan creation
4. **Disbursement**: Fund transfer and loan activation

### EMI Calculation
- Standard amortization formula: `P * [r(1+r)^n] / [(1+r)^n-1]`
- Automatic payment schedule generation
- Balance updates on payment recording

### Risk Assessment
- Income verification and debt-to-income ratio
- Credit bureau integration (placeholder)
- Rule-based scoring system

## Sample Data

The application includes sample data:
- 3 customers with different profiles
- Multiple loan applications in various stages
- Active loans with payment history
- Dashboard metrics

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for API routes (default: empty)

## Development

### Project Structure
```
src/
├── database.py      # In-memory store management
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response schemas
├── main.py         # FastAPI application setup
├── routes/
│   └── api.py      # API route handlers
└── services/
    └── core.py     # Business logic and CRUD operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add business logic functions in `services/core.py`
3. Create API routes in `routes/api.py`
4. Update seed data if needed

## Monitoring and Observability

- Health check endpoint for load balancer integration
- Structured logging for audit trails
- Request/response validation with detailed error messages

## Security Considerations

- Input validation with Pydantic
- PAN number uniqueness enforcement
- Email validation and duplicate prevention
- Transaction integrity for payment processing

For production deployment, consider implementing proper database storage, authentication, authorization, and comprehensive logging.