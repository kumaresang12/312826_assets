# Expense Claim Management API

API for expense claim submission, approval workflow, and reimbursement tracking.

## Features

- Employee management and lookup
- Expense category configuration with limits
- Expense claim creation and submission
- Line item management with receipt tracking
- Multi-level approval workflow
- Dashboard and reporting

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t expense-claim-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 expense-claim-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Employees
- `GET /api/v1/employees` - List employees
- `GET /api/v1/employees/{id}` - Get employee details

### Expense Categories
- `GET /api/v1/expense-categories` - List categories
- `POST /api/v1/expense-categories` - Create category
- `GET /api/v1/expense-categories/{id}` - Get category
- `PUT /api/v1/expense-categories/{id}` - Update category
- `DELETE /api/v1/expense-categories/{id}` - Delete category

### Expense Claims
- `GET /api/v1/expense-claims` - List claims
- `POST /api/v1/expense-claims` - Create claim
- `GET /api/v1/expense-claims/{id}` - Get claim details
- `PUT /api/v1/expense-claims/{id}` - Update claim
- `DELETE /api/v1/expense-claims/{id}` - Delete claim
- `POST /api/v1/expense-claims/{id}/submit` - Submit for approval

### Expense Claim Lines
- `GET /api/v1/expense-claim-lines` - List lines
- `POST /api/v1/expense-claim-lines` - Add line item
- `GET /api/v1/expense-claim-lines/{id}` - Get line details
- `PUT /api/v1/expense-claim-lines/{id}` - Update line
- `DELETE /api/v1/expense-claim-lines/{id}` - Delete line

### Approvals
- `GET /api/v1/approvals` - List approvals
- `GET /api/v1/approvals/{id}` - Get approval details
- `POST /api/v1/approvals/{id}/approve` - Approve claim
- `POST /api/v1/approvals/{id}/reject` - Reject claim

### Dashboard
- `GET /api/v1/dashboard/summary` - Overall statistics
- `GET /api/v1/dashboard/my-claims` - User's claims summary

## Data Storage

This API uses in-memory storage. Data is seeded on startup with sample employees, categories, and claims. Data will be reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for all routes (e.g., `/app`)