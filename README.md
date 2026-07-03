# Order Management System API

A FastAPI-based order management system that handles orders, payments, and customer management with in-memory storage.

## Features

- **Customer Management**: Create, read, update, and delete customers with computed order statistics
- **Order Management**: Full order lifecycle with status transitions and business rules
- **Payment Processing**: Handle payments and refunds with gateway simulation
- **In-Memory Storage**: Fast development and testing with persistent data during runtime
- **OpenAPI Compliance**: Complete implementation of the provided OpenAPI contract

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t order-management-system .
docker run -p 8000:8000 order-management-system
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at:
- **Application**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Customers
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{id}` - Get customer by ID
- `PUT /api/v1/customers/{id}` - Update customer
- `DELETE /api/v1/customers/{id}` - Delete customer

### Orders
- `GET /api/v1/orders` - List orders with filtering and pagination
- `POST /api/v1/orders` - Create a new order
- `GET /api/v1/orders/{id}` - Get order by ID
- `PUT /api/v1/orders/{id}` - Update order
- `DELETE /api/v1/orders/{id}` - Delete order
- `PATCH /api/v1/orders/{id}/status` - Update order status

### Payments
- `GET /api/v1/payments` - List payments with filtering and pagination
- `POST /api/v1/payments` - Process a new payment
- `GET /api/v1/payments/{id}` - Get payment by ID
- `POST /api/v1/payments/{id}/refund` - Refund a payment

## Business Rules

### Order Status Workflow
Orders follow a strict status progression:
- `DRAFT` → `PENDING_PAYMENT` → `PAYMENT_CONFIRMED` → `SHIPPED` → `DELIVERED`
- `CANCELLED` can be reached from any state except `DELIVERED`

### Validation Rules
- Customer email addresses must be unique
- Orders can only be edited in `DRAFT` status
- Payments can only be created for orders in `PENDING_PAYMENT` status
- Customers with active orders cannot be deleted
- Refunds cannot exceed the original payment amount

### Computed Fields
- Order totals: subtotal + 10% tax = total_amount
- Customer statistics: total_orders and total_spent calculated from related orders
- Auto-generated identifiers: order_number (ORD-NNNN), transaction_id (TXN-timestamp-uuid)

## Sample Data

The application automatically seeds sample data on startup:
- 4 sample customers with realistic contact information
- 3 sample orders with various products and statuses
- 1 sample payment demonstrating the payment flow

## Configuration

Environment variables can be set in a `.env` file:
- `APP_BASE_PATH`: Base path for the application (default: empty)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Architecture

- **FastAPI**: Modern, fast web framework for building APIs
- **Pydantic**: Data validation using Python type annotations
- **In-Memory Storage**: Dict-based storage for rapid development and testing
- **Modular Design**: Clean separation between routes, services, and schemas

## Development

The codebase follows these patterns:
- **Routes** (`src/routes/api.py`): HTTP endpoint definitions
- **Schemas** (`src/schemas.py`): Pydantic models for request/response validation
- **Services** (`src/services/core.py`): Business logic and data operations
- **Database** (`src/database.py`): In-memory storage management

## Production Notes

This implementation uses in-memory storage for development and testing. For production deployment:
- Replace in-memory storage with a proper database (PostgreSQL, MySQL, etc.)
- Add authentication and authorization
- Implement proper logging and monitoring
- Add rate limiting and security headers
- Configure SSL/TLS termination