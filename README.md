# Expense Management API

Employee expense submission and approval system with receipt management.

## Features

- **Expense Management**: Create, update, submit, approve/reject expenses
- **Receipt Upload**: File upload with validation (JPG, PNG, PDF up to 5MB)
- **User Management**: Employee, manager, finance admin roles
- **Reporting**: Expense summaries by status and category
- **Workflow**: Draft → Submit → Approve/Reject workflow

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Expenses
- `GET /api/v1/expenses` - List expenses with filters and pagination
- `POST /api/v1/expenses` - Create new expense
- `GET /api/v1/expenses/{id}` - Get expense details
- `PUT /api/v1/expenses/{id}` - Update expense (draft/needs_info only)
- `DELETE /api/v1/expenses/{id}` - Delete expense (draft only)
- `POST /api/v1/expenses/{id}/submit` - Submit for approval
- `POST /api/v1/expenses/{id}/approve` - Approve expense
- `POST /api/v1/expenses/{id}/reject` - Reject expense

### Receipts
- `POST /api/v1/receipts` - Upload receipt file
- `GET /api/v1/receipts/{id}` - Get receipt details
- `DELETE /api/v1/receipts/{id}` - Delete receipt

### Users
- `GET /api/v1/users` - List users with filters
- `GET /api/v1/users/{id}` - Get user details

### Reports
- `GET /api/v1/reports/summary` - Expense summary report

## Quick Start

### Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

- **API Documentation**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/api/v1/health`

### Docker

```bash
# Build image
docker build -t expense-api .

# Run container
docker run -p 8000:8000 expense-api
```

## Sample Data

The application starts with pre-seeded sample data:

### Users
- **Manager**: Alice Johnson (alice.johnson@company.com)
- **Employees**: John Doe, Sarah Smith 
- **Finance Admin**: Finance Admin

### Expenses
- Travel expense: $125.50 (submitted)
- Meals expense: $45.75 (submitted)  
- Supplies expense: $89.99 (draft)

### Business Rules

- Only **draft** and **needs_info** expenses can be edited
- Only **submitted** expenses can be approved/rejected
- Only **draft** expenses can be deleted
- Employees see only their own expenses (unless manager/admin)
- Managers can see expenses from direct reports
- Finance admins can see all expenses

### File Upload Limits

- **Supported formats**: JPG, PNG, PDF
- **Maximum size**: 5MB per file
- **Maximum receipts per expense**: 3

## Data Storage

This application uses **in-memory storage** for simplicity. Data is reset when the server restarts. For production use, integrate with a proper database.

## Environment Variables

Create a `.env` file (optional):

```
APP_BASE_PATH=""
ENVIRONMENT="development"
```

## API Response Format

All endpoints return JSON responses. Error responses follow this format:

```json
{
  "status_code": 422,
  "error_type": "validation_error", 
  "message": "Invalid input",
  "details": {}
}
```

Pagination responses include:

```json
{
  "items": [...],
  "total": 50,
  "page": 1,
  "page_size": 20,
  "total_pages": 3
}