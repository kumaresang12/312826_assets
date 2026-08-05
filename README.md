# Expense Management API

A FastAPI application for employee expense submission, receipt management, and approval workflow.

## Features

- **Employee Expense Management**: Create, submit, and track expense reports
- **Receipt Upload**: Attach receipts to expenses (JPG, PNG, PDF)
- **Approval Workflow**: Manager approval/rejection with comments
- **User Management**: Employee, manager, and admin roles
- **Dashboard Analytics**: Expense statistics and reporting
- **CSV Export**: Export expense data for analysis

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t expense-api .
docker run -p 8000:8000 expense-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Key Endpoints

### Expenses
- `GET /api/v1/expenses` - List expenses with filtering and pagination
- `POST /api/v1/expenses` - Create new expense
- `GET /api/v1/expenses/{id}` - Get expense details
- `PUT /api/v1/expenses/{id}` - Update expense
- `DELETE /api/v1/expenses/{id}` - Delete expense
- `POST /api/v1/expenses/{id}/submit` - Submit for approval
- `POST /api/v1/expenses/{id}/approve` - Approve expense
- `POST /api/v1/expenses/{id}/reject` - Reject expense

### Receipts
- `POST /api/v1/receipts` - Upload receipt file
- `DELETE /api/v1/receipts/{id}` - Delete receipt

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user

### Reports
- `GET /api/v1/reports/dashboard` - Dashboard statistics
- `GET /api/v1/reports/export` - Export expenses as CSV

## Business Rules

### Expense Workflow
1. **Draft**: Employee creates expense (editable)
2. **Pending**: Employee submits with receipts (requires approval)
3. **Approved**: Manager approves expense
4. **Rejected**: Manager rejects with reason (becomes editable again)

### Validation Rules
- Expense date cannot be in the future
- Expense date must be within 90 days for new submissions
- Amount must be positive (0.01 to 99,999.99)
- At least one receipt required for submission
- Maximum 3 receipts per expense
- Receipt files: JPG/PNG/PDF only, max 5MB each
- Only draft/rejected expenses can be edited
- Only draft expenses can be deleted

### User Roles
- **Employee**: Create and manage own expenses
- **Manager**: Approve/reject team member expenses
- **Finance Admin**: Access all expenses and reports
- **System Admin**: Full system access including user management

## Sample Data

The application includes sample data for testing:
- **Users**: System admin, finance manager, department managers, and employees
- **Expenses**: Various categories and statuses with realistic amounts
- **Receipts**: Mock receipt files for submitted expenses

## Data Model

### Core Entities
- **User**: Employee information and role hierarchy
- **Expense**: Expense details with approval workflow
- **Receipt**: File attachments for expense verification

### Key Relationships
- Users have manager hierarchy (employee → manager → admin)
- Expenses are owned by employees and approved by managers
- Receipts are attached to expenses

## Configuration

Set environment variables in `.env` file:

```env
APP_BASE_PATH=  # Optional base path for deployment
DEBUG=false
LOG_LEVEL=info
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based persistence for demo
- **Async Support**: Ready for production database integration
- **Docker**: Containerized deployment

## Development

The application uses an in-memory data store for simplicity. For production deployment:

1. Replace `src/database.py` with actual database connection
2. Update `src/services/core.py` with proper ORM models
3. Add authentication and authorization middleware
4. Implement file storage (S3, etc.) for receipts
5. Add email notifications for workflow events