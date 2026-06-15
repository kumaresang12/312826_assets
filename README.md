# Personal Loan Management System API

API for personal loan application, risk assessment, approval, and disbursement.

## Features

- **Customer Management**: Create, update, and manage customer profiles with KYC verification
- **Loan Applications**: Submit and track loan applications through various channels
- **Risk Assessment**: Automated credit and fraud checks with risk scoring
- **Approval Workflow**: Multi-level approval process with SLA tracking
- **Disbursement**: Process loan disbursements with account verification
- **EMI Management**: Generate and track EMI schedules and installments
- **Payment Processing**: Record and manage loan payments
- **Reporting**: Dashboard statistics, trend analysis, and portfolio reports
- **Notifications**: Send and manage customer notifications
- **Audit Logging**: Track all system activities

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t loan-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-management-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List customers
- `POST /api/v1/customers` - Create customer
- `GET /api/v1/customers/{id}` - Get customer
- `PUT /api/v1/customers/{id}` - Update customer
- `DELETE /api/v1/customers/{id}` - Delete customer

### KYC
- `GET /api/v1/customers/{id}/kyc` - Get KYC details
- `POST /api/v1/customers/{id}/kyc` - Submit KYC
- `PUT /api/v1/customers/{id}/kyc` - Update KYC
- `POST /api/v1/customers/{id}/kyc/verify` - Verify KYC

### Loan Applications
- `GET /api/v1/loan-applications` - List applications
- `POST /api/v1/loan-applications` - Create application
- `GET /api/v1/loan-applications/{id}` - Get application
- `PUT /api/v1/loan-applications/{id}` - Update application
- `DELETE /api/v1/loan-applications/{id}` - Delete draft application
- `POST /api/v1/loan-applications/{id}/submit` - Submit application

### Documents
- `GET /api/v1/loan-applications/{id}/documents` - List documents
- `POST /api/v1/loan-applications/{id}/documents` - Upload document
- `GET /api/v1/loan-applications/{id}/documents/{doc_id}` - Get document
- `DELETE /api/v1/loan-applications/{id}/documents/{doc_id}` - Delete document

### Risk Assessments
- `GET /api/v1/risk-assessments` - List assessments
- `POST /api/v1/risk-assessments` - Create assessment
- `GET /api/v1/risk-assessments/{id}` - Get assessment
- `POST /api/v1/risk-assessments/{id}/credit-check` - Run credit check
- `POST /api/v1/risk-assessments/{id}/fraud-check` - Run fraud check

### Approvals
- `GET /api/v1/approvals` - List approvals
- `GET /api/v1/approvals/{id}` - Get approval
- `POST /api/v1/approvals/{id}/decide` - Submit decision
- `POST /api/v1/approvals/{id}/escalate` - Escalate approval
- `POST /api/v1/approvals/{id}/assign` - Assign reviewer

### Disbursements
- `GET /api/v1/disbursements` - List disbursements
- `POST /api/v1/disbursements` - Create disbursement
- `GET /api/v1/disbursements/{id}` - Get disbursement
- `POST /api/v1/disbursements/{id}/process` - Process disbursement
- `POST /api/v1/disbursements/{id}/reverse` - Reverse disbursement
- `POST /api/v1/disbursements/{id}/verify-account` - Verify account

### EMI Schedules
- `GET /api/v1/emi-schedules` - List schedules
- `POST /api/v1/emi-schedules` - Create schedule
- `GET /api/v1/emi-schedules/{id}` - Get schedule
- `GET /api/v1/emi-schedules/{id}/installments` - List installments
- `POST /api/v1/emi-schedules/{id}/calculate` - Calculate EMI

### Payments
- `GET /api/v1/payments` - List payments
- `POST /api/v1/payments` - Record payment
- `GET /api/v1/payments/{id}` - Get payment
- `GET /api/v1/payments/{id}/receipt` - Get receipt

### Loans
- `GET /api/v1/loans` - List loans
- `GET /api/v1/loans/{id}` - Get loan
- `GET /api/v1/loans/{id}/statement` - Get statement
- `GET /api/v1/loans/{id}/foreclosure-quote` - Get foreclosure quote

### Dashboard & Reports
- `GET /api/v1/dashboard/stats` - Dashboard statistics
- `GET /api/v1/dashboard/applications-trend` - Applications trend
- `GET /api/v1/dashboard/risk-distribution` - Risk distribution
- `GET /api/v1/reports/disbursement-summary` - Disbursement report
- `GET /api/v1/reports/collection-summary` - Collection report
- `GET /api/v1/reports/delinquency` - Delinquency report
- `GET /api/v1/reports/portfolio-summary` - Portfolio report

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Create notification
- `GET /api/v1/notifications/{id}` - Get notification
- `POST /api/v1/notifications/{id}/mark-read` - Mark as read

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs
- `GET /api/v1/audit-logs/{id}` - Get audit log

## Data Storage

This application uses an in-memory data store. All data is reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## License

MIT