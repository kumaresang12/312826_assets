# Employee Expense Management API

A FastAPI-based expense management system for handling employee expenses, approval workflows, and reporting.

## Features

- **Expense Management**: Create, update, delete, and submit expenses
- **Approval Workflow**: Manager approval system with pending/approved/rejected states
- **Project Allocation**: Associate expenses with projects for better tracking
- **Reporting**: Personal expense reports and dashboard analytics
- **Categories**: Support for travel, meals, lodging, office supplies, client entertainment, and other expenses

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t expense-api .
docker run -p 8000:8000 expense-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py

# Or use uvicorn directly
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI/Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Expenses
- `GET /api/v1/expenses` - List expenses with filtering and pagination
- `POST /api/v1/expenses` - Create new expense
- `GET /api/v1/expenses/{id}` - Get expense details
- `PUT /api/v1/expenses/{id}` - Update expense (draft only)
- `DELETE /api/v1/expenses/{id}` - Delete expense (draft only)
- `POST /api/v1/expenses/{id}/submit` - Submit expense for approval

### Approvals
- `GET /api/v1/approvals/pending` - Get pending approvals for current user
- `PUT /api/v1/approvals/{id}/approve` - Approve expense
- `PUT /api/v1/approvals/{id}/reject` - Reject expense

### Projects
- `GET /api/v1/projects` - List active projects for expense allocation

### Reports
- `GET /api/v1/reports/dashboard` - Dashboard statistics and metrics
- `GET /api/v1/reports/personal` - Personal expense report with filtering

## Business Rules

### Expense States
- **Draft**: Can be edited and deleted
- **Submitted**: Pending manager approval
- **Approved**: Approved by manager, ready for reimbursement
- **Rejected**: Rejected by manager with reason
- **Reimbursed**: Payment processed

### Approval Workflow
- Expenses < $100: Auto-approved
- Expenses $100-$1000: Manager approval required
- Expenses > $1000: Director approval required

### Validation Rules
- Expense date cannot be in the future
- Amount must be greater than 0
- Description is required for submission
- Only draft expenses can be edited or deleted

## Sample Data

The application includes sample data:
- 3 employees (employee, manager, finance roles)
- 3 active projects
- 4 sample expenses in various states
- 1 pending approval

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for API routes (default: empty)
- `ENVIRONMENT`: Environment name (default: development)
- `DEBUG`: Enable debug mode (default: true)

## Architecture

- **FastAPI**: Modern, fast web framework
- **In-Memory Storage**: Dict-based storage for development/demo
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server

## Development

The application uses an in-memory dictionary for data storage, making it perfect for development, testing, and demonstrations. All data is seeded automatically on startup and persists for the lifetime of the process.

### Project Structure

```
src/
├── main.py          # FastAPI app and configuration
├── database.py      # In-memory store management
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response models
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and data operations
```

## License

This project is for demonstration purposes.