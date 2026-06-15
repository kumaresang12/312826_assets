# Personal Loan Management System API

API for personal loan application, risk assessment, approval, disbursement, and EMI management.

## Features

- **Loan Applications**: Create, update, submit, and track loan applications
- **Document Management**: Upload and manage application documents
- **Risk Assessment**: Automated credit scoring and risk evaluation
- **Approval Workflow**: Multi-level approval with SLA tracking
- **Disbursement**: Loan disbursement processing and tracking
- **EMI Management**: EMI schedule generation and payment tracking
- **Prepayment**: Partial and full loan closure options
- **Reminders**: Payment reminder management
- **Dashboard**: Real-time statistics and pipeline tracking
- **Reports**: Disbursement, collection, and risk analysis reports
- **Audit Logs**: Complete audit trail of all actions

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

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

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application (draft only)
- `DELETE /api/v1/applications/{id}` - Delete application (draft only)
- `POST /api/v1/applications/{id}/submit` - Submit application

### Documents
- `GET /api/v1/applications/{id}/documents` - List documents
- `POST /api/v1/applications/{id}/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document
- `DELETE /api/v1/documents/{id}` - Delete document

### Risk Assessments
- `GET /api/v1/risk-assessments` - List assessments
- `POST /api/v1/risk-assessments` - Trigger assessment
- `GET /api/v1/risk-assessments/{id}` - Get assessment
- `POST /api/v1/risk-assessments/{id}/manual-review` - Submit manual review

### Approvals
- `GET /api/v1/approvals` - List approvals
- `GET /api/v1/approvals/{id}` - Get approval
- `POST /api/v1/approvals/{id}/decide` - Make decision
- `POST /api/v1/approvals/{id}/escalate` - Escalate approval
- `POST /api/v1/approvals/{id}/appeal` - Submit appeal

### Disbursements
- `GET /api/v1/disbursements` - List disbursements
- `POST /api/v1/disbursements` - Initiate disbursement
- `GET /api/v1/disbursements/{id}` - Get disbursement
- `POST /api/v1/disbursements/{id}/process` - Process disbursement
- `POST /api/v1/disbursements/{id}/reverse` - Reverse disbursement

### Loans
- `GET /api/v1/loans` - List loans
- `GET /api/v1/loans/{id}` - Get loan
- `GET /api/v1/loans/{id}/emi-schedule` - Get EMI schedule
- `GET /api/v1/loans/{id}/payments` - List payments
- `POST /api/v1/loans/{id}/payments` - Record payment
- `POST /api/v1/loans/{id}/prepay` - Make prepayment

### Other Endpoints
- `GET /api/v1/health` - Health check
- `GET /api/v1/dashboard/stats` - Dashboard statistics
- `GET /api/v1/dashboard/pipeline` - Pipeline statistics
- `GET /api/v1/reports/disbursement-summary` - Disbursement report
- `GET /api/v1/reports/collection-summary` - Collection report
- `GET /api/v1/reports/risk-analysis` - Risk analysis report

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage. All data is lost when the application restarts. Sample data is automatically seeded on startup for testing purposes.

## License

MIT