# Personal Loan Management Platform API

MVP API for personal loan workflows including application submission, verification, underwriting, and disbursement.

## Features

- **Application Management**: Submit, review, update, and delete loan applications
- **Verification**: Run credit checks and identity verification
- **Underwriting**: Submit approval/decline decisions with reasons
- **Offer Generation**: Create loan offers with calculated payments and APR
- **Disbursement**: Process fund transfers to borrower accounts
- **Dashboard**: View aggregate statistics and metrics

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t loan-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-platform
```

## API Endpoints

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Submit a new loan application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application
- `POST /api/v1/applications/{id}/verify` - Run verification and credit check
- `POST /api/v1/applications/{id}/decision` - Submit underwriting decision
- `POST /api/v1/applications/{id}/offer` - Generate loan offer

### Offers
- `GET /api/v1/offers` - List all offers
- `GET /api/v1/offers/{id}` - Get offer details
- `POST /api/v1/offers/{id}/accept` - Accept a loan offer

### Disbursements
- `GET /api/v1/disbursements` - List all disbursements
- `POST /api/v1/disbursements` - Initiate fund disbursement
- `GET /api/v1/disbursements/{id}` - Get disbursement details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Sample Data

The application seeds with 5 sample applications in various states:
1. John Smith - Fully disbursed loan
2. Maria Garcia - Approved with pending offer
3. Robert Johnson - Under review
4. Emily Chen - Submitted, pending verification
5. Michael Brown - Declined due to low credit score

## Loan Workflow

1. **Application Submission** - Borrower submits loan application
2. **Verification** - System runs credit check and identity verification
3. **Underwriting Review** - Underwriter reviews and makes decision
4. **Offer Generation** - Approved applications receive loan offers
5. **Offer Acceptance** - Borrower accepts offer terms
6. **Disbursement** - Funds transferred to borrower's bank account