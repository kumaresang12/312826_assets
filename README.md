# Financial Account Management API

API for managing accounts, portfolios, and payment transfers.

## Features

- **Accounts**: Create, read, update, and delete financial accounts (checking, savings, investment, credit)
- **Beneficiaries**: Manage payment recipients with bank details
- **Transfers**: Initiate and track money transfers with idempotency support
- **Transactions**: View transaction history per account
- **Portfolio**: Get aggregated portfolio summary across all accounts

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

3. Access the API at `http://localhost:8000/api/v1`

### Docker

1. Build the image:
```bash
docker build -t financial-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 financial-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Accounts
- `GET /api/v1/accounts` - List accounts with filtering and pagination
- `POST /api/v1/accounts` - Create a new account
- `GET /api/v1/accounts/{id}` - Get account details
- `PUT /api/v1/accounts/{id}` - Update an account
- `DELETE /api/v1/accounts/{id}` - Close an account
- `GET /api/v1/accounts/{id}/transactions` - Get transaction history

### Beneficiaries
- `GET /api/v1/beneficiaries` - List beneficiaries
- `POST /api/v1/beneficiaries` - Add a beneficiary
- `GET /api/v1/beneficiaries/{id}` - Get beneficiary details
- `PUT /api/v1/beneficiaries/{id}` - Update a beneficiary
- `DELETE /api/v1/beneficiaries/{id}` - Remove a beneficiary

### Transfers
- `GET /api/v1/transfers` - List transfers with filtering
- `POST /api/v1/transfers` - Initiate a transfer
- `GET /api/v1/transfers/{id}` - Get transfer details
- `POST /api/v1/transfers/{id}/cancel` - Cancel a pending transfer

### Portfolio
- `GET /api/v1/portfolio/summary` - Get portfolio summary

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Sample Data

The API comes pre-populated with sample data including:
- 3 accounts (checking, savings, investment)
- 3 beneficiaries
- 2 transfers
- 3 transactions

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)