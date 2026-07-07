# HDFC Banking Application API

Angular SPA migration for HDFC banking platform with accounts, transactions, payments, and user management.

## Features

- **Account Management**: Create and manage savings, checking, credit, and loan accounts
- **Transaction History**: View and filter transaction history with pagination
- **Payment Processing**: Initiate and confirm payments with OTP verification
- **User Profile**: Manage user profile information and security settings
- **Admin Panel**: Administrative functions for user management
- **Dashboard**: Summary view with account balances and recent activity

## Quick Start

### Using Docker (Recommended)

```bash
# Build the image
docker build -t hdfc-banking-api .

# Run the container
docker run -p 8000:8000 hdfc-banking-api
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

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## Default Test Data

The application comes with pre-seeded test data:

### Default User
- **Email**: john.doe@hdfc.com
- **Name**: John Doe
- **Accounts**: Savings, Checking, Credit accounts with sample transactions
- **Phone**: +91-9876543210

### Admin User  
- **Email**: admin@hdfc.com
- **Role**: admin
- **Status**: active

## API Endpoints

### Core Banking
- `GET /api/v1/health` - Health check
- `GET /api/v1/accounts` - List user accounts
- `POST /api/v1/accounts` - Create new account
- `GET /api/v1/accounts/{id}` - Get account details
- `PUT /api/v1/accounts/{id}` - Update account

### Transactions
- `GET /api/v1/transactions` - List transactions with filtering
- `GET /api/v1/transactions/{id}` - Get transaction details

### Payments
- `POST /api/v1/payments` - Initiate payment
- `GET /api/v1/payments/{id}` - Get payment status
- `POST /api/v1/payments/{id}/confirm` - Confirm payment with OTP

### User Management
- `GET /api/v1/profile` - Get user profile
- `PUT /api/v1/profile` - Update user profile
- `POST /api/v1/security/change-password` - Change password

### Admin Functions
- `GET /api/v1/admin/users` - List all users (admin only)
- `PUT /api/v1/admin/users/{id}` - Update user (admin only)

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary data

## Data Storage

This application uses **in-memory storage** for demonstration purposes. All data is stored in Python dictionaries and will be reset when the application restarts.

For production use, replace the in-memory storage in `src/database.py` and `src/services/core.py` with a proper database solution.

## Configuration

Set environment variables or create a `.env` file:

```bash
APP_BASE_PATH=    # Optional path prefix for deployment
DEBUG=true        # Enable debug mode
LOG_LEVEL=info    # Logging level
```

## Security Notes

⚠️ **This is a demonstration application** with mock authentication and simplified security:

- No real authentication/authorization (uses mock user ID)
- Passwords stored in plain text
- OTP validation is simplified
- CORS is open to all origins

For production deployment, implement:
- JWT or session-based authentication
- Password hashing (bcrypt/argon2)
- Real OTP generation and validation
- Proper CORS configuration
- Rate limiting and input validation
- Database with proper constraints and indexing

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-memory storage**: Python dictionaries for data persistence
- **Docker**: Containerized deployment
- **OpenAPI**: Auto-generated API documentation

## Development

### Project Structure
```
src/
├── __init__.py          # Package marker
├── main.py              # FastAPI application and startup
├── database.py          # In-memory data store
├── models.py            # Data collection keys
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py           # API route handlers
└── services/
    └── core.py          # Business logic and data operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add business logic functions in `services/core.py`
3. Create API routes in `routes/api.py`
4. Update seed data if needed

## License

This project is for demonstration purposes only.