# Loan Management Platform API

A comprehensive loan management platform that handles customer management, loan applications, approvals, disbursements, and payment tracking.

## Features

- **Customer Management**: Complete customer lifecycle with KYC verification and credit scoring
- **Loan Applications**: Multi-stage application process with risk assessment 
- **Approval Workflow**: Structured approval process with configurable terms
- **Active Loan Management**: Track disbursed loans, EMI calculations, and payment schedules
- **Payment Processing**: Record payments with automatic allocation to principal, interest, and penalties
- **Dashboard Analytics**: Real-time statistics and portfolio insights

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customer Management  
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer information

### Loan Applications
- `GET /api/v1/loan-applications` - List loan applications
- `POST /api/v1/loan-applications` - Create new loan application
- `GET /api/v1/loan-applications/{id}` - Get application details
- `PUT /api/v1/loan-applications/{id}` - Update application
- `POST /api/v1/loan-applications/{id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{id}/approve` - Approve application

### Loan Management
- `GET /api/v1/loans` - List active loans
- `GET /api/v1/loans/{id}` - Get loan details with calculated fields

### Payment Processing
- `GET /api/v1/loans/{id}/payments` - Get payment history
- `POST /api/v1/loans/{id}/payments` - Record new payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get platform statistics

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t loan-platform .
docker run -p 8000:8000 loan-platform
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## Configuration

Environment variables can be set in a `.env` file:

```bash
# Copy example configuration
cp .env.example .env
```

Key configuration options:
- `APP_BASE_PATH`: Base path for API endpoints (default: empty)
- `PORT`: Server port (default: 8000)

## Data Model

### Customer
- Personal information with KYC status tracking
- Credit score integration and employment details
- Status management (pending/active/inactive)

### Loan Application
- Multi-type loan support (personal, home, auto, SME)
- Risk assessment and credit bureau integration
- Workflow states (draft → submitted → under_review → approved/rejected → disbursed)

### Loan
- Active loan tracking with computed fields
- EMI calculations using standard amortization
- Status management (active/closed/default/restructured)

### Payment
- Payment allocation (penalty → interest → principal)
- Multiple payment methods support
- Automatic outstanding balance updates

## Business Logic

### Risk Assessment
- Credit score evaluation (300-850 range)
- Income-to-loan ratio analysis
- Existing debt consideration
- Automated risk scoring (0-100 scale)

### EMI Calculation
Uses standard PMT formula:
```
EMI = P × r × (1+r)^n / ((1+r)^n - 1)
```
Where P = Principal, r = Monthly rate, n = Tenure in months

### Payment Allocation
1. **Penalty charges** (overdue fees first)
2. **Interest component** (current period interest)  
3. **Principal reduction** (remaining amount)

### Overdue Management
- Automatic overdue detection based on due dates
- Penalty calculation (1% per month on outstanding)
- Default flagging after 90+ days overdue

## Sample Data

The application includes pre-seeded sample data:
- 3 customers with verified KYC status
- Multiple loan applications in different stages
- 1 approved and disbursed loan
- Payment history examples

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Architecture

- **FastAPI** framework with Pydantic validation
- **In-memory storage** for development and testing
- **Modular design** with separate services layer
- **RESTful API** following OpenAPI 3.0 specification