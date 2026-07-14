# Personal Loan Platform API

A FastAPI-based personal loan management platform for handling loan applications, approvals, disbursements, and repayments.

## Features

- **Customer Management**: Create and manage customer profiles with KYC verification
- **Loan Applications**: Submit and track loan applications with automated risk scoring
- **Approval Workflow**: Approve or reject applications with detailed reasoning
- **Disbursement Management**: Process loan disbursements to customer bank accounts
- **Payment Tracking**: Record and monitor loan repayments and EMI schedules
- **Dashboard Analytics**: Real-time statistics and reporting

## Quick Start

### Using Docker

```bash
# Build the image
docker build -t personal-loan-platform .

# Run the container
docker run -p 8000:8000 personal-loan-platform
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

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## API Endpoints

### Customer Management
- `GET /api/v1/customers` - List customers with filtering
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer information

### Loan Applications
- `GET /api/v1/applications` - List loan applications
- `POST /api/v1/applications` - Submit new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `POST /api/v1/applications/{id}/approve` - Approve application
- `POST /api/v1/applications/{id}/reject` - Reject application

### Disbursements
- `GET /api/v1/disbursements` - List disbursements
- `POST /api/v1/disbursements` - Create disbursement
- `GET /api/v1/disbursements/{id}` - Get disbursement details
- `PUT /api/v1/disbursements/{id}` - Update disbursement status

### Payments
- `GET /api/v1/payments` - List payments with filtering
- `POST /api/v1/payments` - Record new payment
- `GET /api/v1/payments/{id}` - Get payment details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get platform statistics

### Health Check
- `GET /api/v1/health` - Service health status

## Data Models

### Customer
- Personal information (name, email, phone, DOB)
- Identity documents (PAN, Aadhaar)
- Address details
- KYC verification status

### Application
- Loan amount and purpose
- Employment and income details
- Risk assessment scores
- Approval workflow status

### Disbursement
- Bank account details
- Transaction processing status
- Payment method and references

### Payment
- EMI tracking and due dates
- Payment history and methods
- Overdue calculation and status

## Business Rules

### Application Processing
- Automatic risk scoring based on income, employment, and age
- Credit score simulation for approval decisions
- Age eligibility: 21-60 years
- Loan amount: ₹50,000 - ₹25,00,000
- Tenure: 12-60 months

### Interest Rates
- Rate range: 8% - 24% per annum
- Risk-based pricing model
- Tenure-dependent adjustments

### Payment Processing
- EMI calculation using reducing balance method
- Overdue tracking with penalty calculations
- Multiple payment methods supported
- Automatic status updates

## Configuration

### Environment Variables
- `APP_BASE_PATH`: Base path for API routes (optional)

### Sample Data
The application includes seed data with:
- 3 sample customers with different profiles
- 3 loan applications in various stages
- Realistic financial scenarios for testing

## Architecture

- **Framework**: FastAPI with Pydantic v2
- **Storage**: In-memory data store (development)
- **Authentication**: Ready for integration with auth providers
- **Validation**: Comprehensive input validation and error handling
- **Async Support**: Built for high-performance async operations

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application
├── database.py          # In-memory store management
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py           # API route handlers
└── services/
    └── core.py          # Business logic and CRUD operations
```

### Adding New Features
1. Define Pydantic schemas in `schemas.py`
2. Add business logic to `services/core.py`
3. Create API routes in `routes/api.py`
4. Update seed data for testing

## License

This project is licensed under the MIT License.