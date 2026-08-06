# Expense Workflow API

Mobile expense workflow with policy validation, project-code routing, and finance handoff controls.

## Features

- **Employee Management**: CRUD operations for employees with manager relationships
- **Project Management**: Projects with assigned approvers and budget tracking
- **Policy Rules**: Configurable expense policies with automatic validation
- **Expense Claims**: Full workflow from draft to reimbursement
- **Audit Trail**: Complete history of all claim actions

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t expense-workflow-api .

# Run the container
docker run -p 8000:8000 expense-workflow-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Employees
- `GET /api/v1/employees` - List employees (with filtering and pagination)
- `POST /api/v1/employees` - Create employee
- `GET /api/v1/employees/{employee_id}` - Get employee by ID
- `PUT /api/v1/employees/{employee_id}` - Update employee
- `DELETE /api/v1/employees/{employee_id}` - Delete employee (soft delete)

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Policy Rules
- `GET /api/v1/policy-rules` - List policy rules
- `POST /api/v1/policy-rules` - Create policy rule
- `GET /api/v1/policy-rules/{rule_id}` - Get policy rule by ID
- `PUT /api/v1/policy-rules/{rule_id}` - Update policy rule
- `DELETE /api/v1/policy-rules/{rule_id}` - Delete policy rule

### Claims
- `GET /api/v1/claims` - List claims (with filtering, sorting, pagination)
- `POST /api/v1/claims` - Create claim
- `GET /api/v1/claims/{claim_id}` - Get claim by ID
- `PUT /api/v1/claims/{claim_id}` - Update claim (draft only)
- `DELETE /api/v1/claims/{claim_id}` - Delete claim (draft only)

### Claim Workflow Actions
- `POST /api/v1/claims/{claim_id}/submit` - Submit draft claim for review
- `POST /api/v1/claims/{claim_id}/approve` - Approve claim under review
- `POST /api/v1/claims/{claim_id}/reject` - Reject claim under review
- `POST /api/v1/claims/{claim_id}/process` - Mark approved claim as processing
- `POST /api/v1/claims/{claim_id}/reimburse` - Complete reimbursement

### Audit Trail
- `GET /api/v1/claims/{claim_id}/audit-trail` - Get claim audit history

## Claim Workflow States

```
draft → submitted → under_review → approved → processing → reimbursed
                         ↓
                     rejected
```

## Policy Rules

The system supports the following policy rule types:
- **amount_threshold**: Flag claims exceeding a certain amount
- **receipt_required**: Require receipts for certain categories
- **age_limit**: Reject expenses older than a specified number of days
- **justification_required**: Require justification for high-value expenses

## Sample Data

The application seeds sample data on startup including:
- 5 employees (including managers and finance staff)
- 3 projects
- 4 policy rules
- 4 sample claims in various states

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |