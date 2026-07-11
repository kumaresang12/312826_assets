# Personal Loan Management API

A comprehensive FastAPI application for managing personal loan applications, underwriting workflows, and loan servicing operations.

## Features

- **Application Management**: Create, update, and track loan applications through the approval process
- **Risk Assessment**: Automated risk scoring and recommendation system
- **Document Management**: Upload and verify required borrower documents
- **Underwriting Workflow**: Review and approve/decline applications with detailed notes
- **Loan Servicing**: Manage active loans, payments, and overdue tracking
- **Analytics Dashboard**: Real-time insights into portfolio performance and metrics

## API Endpoints

### Applications
- `GET /api/v1/applications` - List loan applications with filtering and pagination
- `POST /api/v1/applications` - Create new loan application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `POST /api/v1/applications/{id}/review` - Approve or decline application
- `GET /api/v1/applications/{id}/documents` - List application documents
- `POST /api/v1/applications/{id}/documents` - Upload document

### Loans
- `GET /api/v1/loans` - List active loans with filtering and pagination  
- `GET /api/v1/loans/{id}` - Get loan details
- `GET /api/v1/loans/{id}/payments` - Get payment history
- `POST /api/v1/loans/{id}/payments` - Process loan payment

### Analytics
- `GET /api/v1/analytics/dashboard` - Get dashboard metrics and recent activity

### Health Check
- `GET /api/v1/health` - Service health status

## Quick Start

### Using Docker (Recommended)

1. Build the container:
```bash
docker build -t loan-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-management-api
```

3. Access the API at http://localhost:8000

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API at http://localhost:8000

## API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Data Model

The application manages the following entities:

### Application
- Borrower information (name, email, phone, income, employment)
- Loan details (amount, purpose, term, requested rate)
- Status tracking (draft → submitted → under_review → approved/declined → funded)
- Risk scoring and recommendations
- Officer assignment and review notes

### Document  
- Application document attachments
- Document type classification (ID, income proof, bank statements)
- Verification status and notes

### Loan
- Funded loan details with payment schedules
- Outstanding balance tracking
- Overdue calculations
- Payment history

### Payment
- Payment processing and allocation
- Principal/interest/fee breakdown
- Transaction tracking and status

## Business Rules

### Risk Scoring
- Automated calculation based on debt-to-income ratio, employment status, and income level
- Score range: 0-100
- Recommendations: auto_approve (75+), manual_review (50-74), auto_decline (<50)

### Application Workflow
- Status progression: draft → submitted → under_review → approved/declined → funded
- Document verification required before approval
- Loan automatically created upon approval

### Payment Processing  
- Payment allocation priority: fees → interest → principal
- Balance updates and due date calculations
- Overdue tracking based on next due date

## Sample Data

The application includes realistic sample data:
- 4 loan applications in various stages
- 3 loan officers for assignment
- 1 funded loan with payment history
- Associated documents for each application

## Environment Variables

- `APP_BASE_PATH`: Optional base path for API routes (default: "")

## Architecture

- **Framework**: FastAPI with Pydantic v2 for data validation
- **Storage**: In-memory dictionary store (no database required)
- **Structure**: Clean separation of routes, services, and data models
- **API Design**: RESTful endpoints following OpenAPI 3.0.3 specification

## Development

The codebase follows Python best practices:
- Type hints throughout
- Pydantic models for request/response validation
- Dependency injection for data store access
- Comprehensive error handling
- Modular service layer for business logic