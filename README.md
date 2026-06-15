# Personal Loan Management System API

Comprehensive API for personal loan application, risk assessment, approval workflow, disbursement, EMI scheduling, and status tracking.

## Features

- **Customer Management**: Create, update, and manage customer profiles with KYC verification
- **Loan Applications**: Full loan application lifecycle management
- **Risk Assessment**: Automated risk scoring and credit evaluation
- **Approval Workflows**: Multi-level approval process with rules-based routing
- **Disbursement**: Loan disbursement with multiple payment channels
- **EMI Management**: EMI schedule generation and payment tracking
- **Notifications**: Multi-channel notification system
- **Dashboard & Reports**: Comprehensive analytics and reporting

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

```bash
# Build the image
docker build -t loan-management-api .

# Run the container
docker run -p 8000:8000 loan-management-api
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Customers
- `GET /api/v1/customers` - List all customers
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer details
- `PUT /api/v1/customers/{customer_id}` - Update customer
- `DELETE /api/v1/customers/{customer_id}` - Delete customer

### Customer Details
- `GET/POST /api/v1/customers/{customer_id}/addresses` - Manage addresses
- `GET/POST/PUT /api/v1/customers/{customer_id}/employment` - Manage employment
- `GET/POST/PUT /api/v1/customers/{customer_id}/financial-details` - Manage financials

### Loan Applications
- `GET /api/v1/loan-applications` - List all applications
- `POST /api/v1/loan-applications` - Create new application
- `GET /api/v1/loan-applications/{application_id}` - Get application details
- `PUT /api/v1/loan-applications/{application_id}` - Update application
- `DELETE /api/v1/loan-applications/{application_id}` - Cancel application
- `POST /api/v1/loan-applications/{application_id}/submit` - Submit for processing

### Documents
- `GET /api/v1/loan-applications/{application_id}/documents` - List documents
- `POST /api/v1/loan-applications/{application_id}/documents` - Upload document
- `DELETE /api/v1/loan-applications/{application_id}/documents/{document_id}` - Delete document

### Risk Assessment
- `GET /api/v1/risk-assessments` - List assessments
- `POST /api/v1/risk-assessments` - Create assessment
- `GET /api/v1/risk-assessments/{assessment_id}` - Get assessment details

### Credit Scores
- `GET /api/v1/credit-scores` - List credit scores
- `POST /api/v1/credit-scores` - Fetch credit score
- `GET /api/v1/credit-scores/{score_id}` - Get score details

### Approval Workflows
- `GET /api/v1/approval-workflows` - List workflows
- `POST /api/v1/approval-workflows` - Create workflow
- `GET /api/v1/approval-workflows/{workflow_id}` - Get workflow details
- `POST /api/v1/approval-workflows/{workflow_id}/approve` - Approve step
- `POST /api/v1/approval-workflows/{workflow_id}/reject` - Reject step
- `POST /api/v1/approval-workflows/{workflow_id}/escalate` - Escalate workflow

### Approval Rules
- `GET /api/v1/approval-rules` - List rules
- `POST /api/v1/approval-rules` - Create rule
- `GET /api/v1/approval-rules/{rule_id}` - Get rule details
- `PUT /api/v1/approval-rules/{rule_id}` - Update rule
- `DELETE /api/v1/approval-rules/{rule_id}` - Delete rule

### Disbursements
- `GET /api/v1/disbursements` - List disbursements
- `POST /api/v1/disbursements` - Create disbursement
- `GET /api/v1/disbursements/{disbursement_id}` - Get disbursement details
- `POST /api/v1/disbursements/{disbursement_id}/retry` - Retry failed disbursement

### Beneficiaries
- `GET /api/v1/beneficiaries` - List beneficiaries
- `POST /api/v1/beneficiaries` - Add beneficiary
- `GET /api/v1/beneficiaries/{beneficiary_id}` - Get beneficiary details
- `PUT /api/v1/beneficiaries/{beneficiary_id}` - Update beneficiary
- `DELETE /api/v1/beneficiaries/{beneficiary_id}` - Delete beneficiary
- `POST /api/v1/beneficiaries/{beneficiary_id}/verify` - Verify bank account

### EMI Schedules
- `GET /api/v1/emi-schedules` - List EMI schedules
- `POST /api/v1/emi-schedules` - Generate EMI schedule
- `GET /api/v1/emi-schedules/{schedule_id}` - Get schedule details

### EMI Payments
- `GET /api/v1/emi-payments` - List payments
- `POST /api/v1/emi-payments` - Record payment
- `GET /api/v1/emi-payments/{payment_id}` - Get payment details

### Loans
- `GET /api/v1/loans` - List loans
- `GET /api/v1/loans/{loan_id}` - Get loan details
- `POST /api/v1/loans/{loan_id}/prepay` - Process prepayment
- `GET /api/v1/loans/{loan_id}/status-history` - Get status history

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Send notification
- `GET /api/v1/notifications/{notification_id}` - Get notification details
- `POST /api/v1/notifications/{notification_id}/mark-read` - Mark as read

### Dashboard
- `GET /api/v1/dashboard/summary` - Dashboard summary
- `GET /api/v1/dashboard/application-trends` - Application trends
- `GET /api/v1/dashboard/disbursement-stats` - Disbursement statistics
- `GET /api/v1/dashboard/collection-performance` - Collection performance

### Reports
- `GET /api/v1/reports/loan-portfolio` - Loan portfolio report
- `GET /api/v1/reports/delinquency` - Delinquency report
- `GET /api/v1/reports/disbursement` - Disbursement report

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs

## Sample Data

The application comes pre-seeded with sample data including:
- 3 customers with complete profiles
- 2 verified and 1 pending loan applications
- Risk assessments and approval workflows
- Disbursed loans with EMI schedules
- Sample notifications and audit logs

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (optional)

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory (no external database required)