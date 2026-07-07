# HDFCgydew Banking API

React-migrated banking application API for account management, transactions, and transfers.

## Features

- **Account Management**: View account details, balances, and update account settings
- **Transaction History**: Browse transaction history with advanced filtering
- **Money Transfers**: Create and manage transfers between accounts
- **Notifications**: Real-time banking notifications and alerts
- **RESTful API**: Complete OpenAPI 3.0 specification compliance

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t hdfc-banking-api .
docker run -p 8000:8000 hdfc-banking-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py

# Or using uvicorn directly
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

## API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Accounts
- `GET /api/v1/accounts` - List accounts with filtering
- `GET /api/v1/accounts/{id}` - Get account details  
- `PUT /api/v1/accounts/{id}` - Update account settings

### Transactions
- `GET /api/v1/transactions` - List transactions with filtering
- `GET /api/v1/transactions/{id}` - Get transaction details

### Transfers
- `GET /api/v1/transfers` - List transfers
- `POST /api/v1/transfers` - Create new transfer
- `GET /api/v1/transfers/{id}` - Get transfer details
- `PUT /api/v1/transfers/{id}` - Update transfer status

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PUT /api/v1/notifications/{id}/read` - Mark notification as read

## Sample Data

The application includes realistic sample data:
- **4 bank accounts** (savings, checking, credit) with different statuses
- **Transaction history** including deposits, withdrawals, transfers, and payments
- **Transfer records** with different statuses and processing states
- **Banking notifications** with various priority levels

## Business Logic

- **Transfer Validation**: Prevents same-account transfers and validates sufficient funds
- **Balance Updates**: Automatic balance calculation after each transaction
- **Currency Matching**: Ensures transfer currencies match account currencies
- **Status Transitions**: Proper state management for transfers and transactions
- **Notification System**: Automated alerts for account activities

## Architecture

- **FastAPI** backend with automatic OpenAPI documentation
- **In-memory storage** using Python dictionaries (no database required)
- **Pydantic models** for request/response validation
- **RESTful design** following OpenAPI 3.0 specifications
- **Docker support** for easy deployment

## Development

The application uses an in-memory data store that resets on restart. All business logic is implemented in `src/services/core.py` with proper validation and error handling.

For production deployment, consider implementing persistent storage and authentication middleware.