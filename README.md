# GST Compliance Platform API

A FastAPI-based GST compliance reporting and analytics platform for shop owners that helps manage transactions, customers, and GST returns.

## Features

- **Transaction Management**: Create, read, update, and delete transactions with automatic GST calculations
- **Customer Management**: Manage B2B and B2C customers with GSTIN validation
- **GST Returns**: Create and file GSTR1, GSTR3B, and GSTR9 returns
- **Compliance Dashboard**: Monitor compliance score, pending/overdue returns, and upcoming deadlines
- **Analytics Dashboard**: View revenue trends, GST rate breakdowns, and top customers
- **Interstate Detection**: Automatically determine interstate transactions based on customer state

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t gst-compliance-platform .
docker run -p 8000:8000 gst-compliance-platform
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API docs**: `http://localhost:8000/docs`
- **Alternative docs**: `http://localhost:8000/redoc`
- **Health check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Transactions
- `GET /api/v1/transactions` - List transactions with filtering and pagination
- `POST /api/v1/transactions` - Create new transaction
- `GET /api/v1/transactions/{id}` - Get transaction by ID
- `PUT /api/v1/transactions/{id}` - Update transaction
- `DELETE /api/v1/transactions/{id}` - Delete transaction

### Customers
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer by ID
- `PUT /api/v1/customers/{id}` - Update customer
- `DELETE /api/v1/customers/{id}` - Delete customer

### GST Returns
- `GET /api/v1/gst-returns` - List GST returns with filtering and pagination
- `POST /api/v1/gst-returns` - Create new GST return
- `GET /api/v1/gst-returns/{id}` - Get GST return by ID
- `PUT /api/v1/gst-returns/{id}` - Update GST return
- `DELETE /api/v1/gst-returns/{id}` - Delete GST return
- `POST /api/v1/gst-returns/{id}/file` - File GST return

### Dashboard
- `GET /api/v1/dashboard/compliance` - Get compliance metrics
- `GET /api/v1/dashboard/analytics` - Get analytics data with trends

## Key Features

### Automatic Calculations
- **GST Amount**: Calculated as `amount * gst_rate / 100`
- **Total Amount**: Calculated as `amount + gst_amount`
- **Interstate Detection**: Based on customer state vs shop state (Maharashtra)

### Business Rules
- GSTIN validation with proper format checking
- Unique GSTIN per customer
- Unique return_type + filing_period combinations
- Due date calculation based on return type:
  - GSTR1: 11th of next month
  - GSTR3B: 20th of next month
  - GSTR9: 31st December of next year

### Data Storage
- Uses in-memory storage for development and testing
- Data persists for the lifetime of the application process
- Includes sample data populated on startup

## Sample Data

The application includes sample data with:
- 4 customers (mix of B2B and B2C)
- 4 sample transactions with different GST rates
- 4 GST returns for different periods and types

## Environment Variables

- `APP_BASE_PATH`: Optional base path for the API (default: empty)

## Development

The application uses:
- **FastAPI** for the web framework
- **Pydantic v2** for data validation
- **In-memory storage** for data persistence
- **UUID** for entity IDs
- **Decimal** for financial calculations

## Production Deployment

For production use, consider:
- Replacing in-memory storage with a proper database
- Adding authentication and authorization
- Implementing proper logging
- Adding rate limiting and security headers
- Setting up monitoring and alerts