# HDFC Banking Portal API

API for HDFC Banking Portal - Angular 15 Migration

## Features

- User management (CRUD operations)
- Account management (list and view)
- Transaction management (list and view with filtering)
- Dashboard summary statistics
- User preferences management

## Setup

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t hdfc-banking-portal .
```

2. Run the container:
```bash
docker run -p 8000:8000 hdfc-banking-portal
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Users
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user (soft delete)

### Accounts
- `GET /api/v1/accounts` - List accounts with filtering
- `GET /api/v1/accounts/{account_id}` - Get account by ID

### Transactions
- `GET /api/v1/transactions` - List transactions with filtering and pagination
- `GET /api/v1/transactions/{transaction_id}` - Get transaction by ID

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

### Preferences
- `GET /api/v1/preferences` - Get user preferences
- `PUT /api/v1/preferences` - Update user preferences

## Query Parameters

### Users List
- `search` - Search by name or email
- `role` - Filter by role (admin, manager, user)
- `status` - Filter by status (active, inactive, suspended)
- `sort_by` - Sort field (name, email, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Accounts List
- `user_id` - Filter by user ID
- `account_type` - Filter by type (savings, current, fixed_deposit)
- `status` - Filter by status (active, dormant, closed)
- `page` - Page number
- `page_size` - Items per page

### Transactions List
- `account_id` - Filter by account ID
- `transaction_type` - Filter by type (credit, debit, transfer)
- `status` - Filter by status (pending, completed, failed)
- `date_from` - Start date filter (YYYY-MM-DD)
- `date_to` - End date filter (YYYY-MM-DD)
- `min_amount` - Minimum amount filter
- `max_amount` - Maximum amount filter
- `sort_by` - Sort field (transaction_date, amount)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Data Storage

This application uses an in-memory data store. All data will be reset when the application restarts. Sample data is automatically seeded on startup.