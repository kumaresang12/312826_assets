# Expense Reimbursement API

API for managing expense submissions, approvals, and category administration.

## Features

- User authentication with login/logout and session management
- User management with role-based access (Employee, Manager, Admin)
- Expense category management with analytics
- Full expense lifecycle: create, submit, approve/reject, mark as paid
- CSV export functionality
- Presigned URL generation for receipt uploads

## Quick Start

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t expense-reimbursement-api .

# Run the container
docker run -p 8000:8000 expense-reimbursement-api
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Authenticate user
- `POST /api/v1/auth/logout` - Logout and invalidate session
- `GET /api/v1/auth/me` - Get current user profile

### Users
- `GET /api/v1/users` - List all users (Admin only)
- `POST /api/v1/users` - Create a new user (Admin only)
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update user

### Categories
- `GET /api/v1/categories` - List expense categories
- `POST /api/v1/categories` - Create category (Admin only)
- `GET /api/v1/categories/{category_id}` - Get category by ID
- `PUT /api/v1/categories/{category_id}` - Update category (Admin only)
- `GET /api/v1/categories/{category_id}/analytics` - Get category analytics

### Expenses
- `GET /api/v1/expenses` - List expenses
- `POST /api/v1/expenses` - Create expense
- `GET /api/v1/expenses/{expense_id}` - Get expense by ID
- `PUT /api/v1/expenses/{expense_id}` - Update expense (Draft only)
- `DELETE /api/v1/expenses/{expense_id}` - Delete expense (Draft only)
- `POST /api/v1/expenses/{expense_id}/submit` - Submit for approval
- `POST /api/v1/expenses/{expense_id}/approve` - Approve expense (Manager only)
- `POST /api/v1/expenses/{expense_id}/reject` - Reject expense (Manager only)
- `POST /api/v1/expenses/{expense_id}/mark-paid` - Mark as paid (Admin only)
- `GET /api/v1/expenses/export` - Export expenses to CSV

### File Uploads
- `POST /api/v1/uploads/presigned-url` - Get presigned URL for receipt upload

## Test Users

The application comes with seed data including:

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | password123 | Admin |
| manager@example.com | password123 | Manager |
| john.doe@example.com | password123 | Employee |
| jane.smith@example.com | password123 | Employee |

## Health Check

```bash
curl http://localhost:8000/api/v1/health
```

Returns: `{"status": "healthy"}`