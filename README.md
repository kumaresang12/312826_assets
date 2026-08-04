# Loan Management Platform API

A complete loan lifecycle management system from application to disbursement and collection, built with FastAPI and in-memory storage.

## Features

- **Customer Management**: Complete customer onboarding with KYC verification
- **Credit Assessment**: Integrated credit score checking and risk evaluation
- **Loan Applications**: Full application workflow with approval/rejection
- **Loan Management**: Active loan tracking with EMI scheduling
- **Payment Processing**: Payment recording and collection tracking
- **Dashboard Analytics**: Real-time stats and performance metrics

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t loan-management-platform .
docker run -p 8000:8000 loan-management-platform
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

- **OpenAPI Docs**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Customer Management
- `GET /api/v1/customers` - List customers with filtering
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer
- `POST /api/v1/customers/{id}/credit-score` - Check credit score

### Loan Applications
- `GET /api/v1/loan-applications` - List applications with filtering
- `POST /api/v1/loan-applications` - Create new application
- `GET /api/v1/loan-applications/{id}` - Get application details
- `PUT /api/v1/loan-applications/{id}` - Update application
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Loan Management
- `GET /api/v1/loans` - List active loans with filtering
- `GET /api/v1/loans/{id}` - Get loan details
- `GET /api/v1/loans/{id}/payments` - Get payment history
- `POST /api/v1/loans/{id}/payments` - Record manual payment
- `GET /api/v1/loans/{id}/schedule` - Get EMI schedule

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Sample Data

The application comes with pre-loaded sample data including:

- **5 Customers**: Mix of individual and business customers with different KYC statuses
- **3 Loan Applications**: Various loan types (personal, auto, SME) in different stages
- **1 Active Loan**: With sample EMI payments for testing
- **Payment Records**: Sample payment history

## Business Rules

### Credit Assessment
- Personal loans require credit score ≥ 650
- Home loans require credit score ≥ 700
- Risk scoring based on credit score, income, and EMI ratio

### Loan Processing
- Application workflow: draft → submitted → under_review → approved/rejected → disbursed
- EMI calculated using reducing balance method with monthly compounding
- Automatic overdue marking for missed payments

### Payment Processing
- Interest-first payment allocation
- Real-time outstanding balance updates
- Automated loan closure when fully paid

## Data Storage

This implementation uses **in-memory storage** for development and testing. All data is stored in Python dictionaries and will be reset when the application restarts.

For production deployment, consider integrating with:
- PostgreSQL for relational data
- Redis for caching and sessions
- External credit bureau APIs
- Payment gateway integrations

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `APP_BASE_PATH` | `""` | Base path prefix for all routes |
| `HOST` | `0.0.0.0` | Server host address |
| `PORT` | `8000` | Server port number |

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application setup
├── database.py          # In-memory storage configuration
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Adding New Features

1. **New Endpoints**: Add routes in `src/routes/api.py`
2. **Business Logic**: Implement in `src/services/core.py`
3. **Data Models**: Define Pydantic schemas in `src/schemas.py`
4. **Validation**: Use Pydantic validators and FastAPI dependencies

## Testing

```bash
# Test the health endpoint
curl http://localhost:8000/api/v1/health

# Create a customer
curl -X POST "http://localhost:8000/api/v1/customers" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john.doe@example.com",
    "phone": "9876543215",
    "customer_type": "individual"
  }'

# Get dashboard stats
curl http://localhost:8000/api/v1/dashboard/stats
```

## License

This project is licensed under the MIT License.