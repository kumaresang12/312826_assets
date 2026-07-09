# Order Orchestration Service

Complete order orchestration service coordinating checkout, payment, inventory, fulfillment, and notifications.

## Features

- **Order Management**: Create, track, and manage orders with full lifecycle support
- **Product Catalog**: Manage products with inventory tracking
- **Event Tracking**: Complete audit trail of all order events
- **Notification System**: Track customer communications across multiple channels
- **RESTful API**: Full OpenAPI 3.0 compliant REST API
- **In-Memory Storage**: Fast, lightweight storage for development and testing

## Quick Start

### Running Locally

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Start the Server**
   ```bash
   python app.py
   ```

3. **Access the API**
   - API: http://localhost:8000/api/v1/
   - Health Check: http://localhost:8000/api/v1/health
   - API Documentation: http://localhost:8000/docs
   - OpenAPI Schema: http://localhost:8000/openapi.json

### Running with Docker

1. **Build the Image**
   ```bash
   docker build -t order-orchestration-service .
   ```

2. **Run the Container**
   ```bash
   docker run -p 8000:8000 order-orchestration-service
   ```

## API Endpoints

### Orders
- `POST /api/v1/orders` - Create new order
- `GET /api/v1/orders` - List orders with filtering
- `GET /api/v1/orders/{order_id}` - Get order details
- `PUT /api/v1/orders/{order_id}` - Update order
- `GET /api/v1/orders/{order_id}/events` - Get order event history

### Products
- `GET /api/v1/products` - List products
- `POST /api/v1/products` - Create product
- `GET /api/v1/products/{product_id}` - Get product details
- `PUT /api/v1/products/{product_id}` - Update product
- `DELETE /api/v1/products/{product_id}` - Delete product

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/{notification_id}` - Get notification details

## Order Workflow

1. **Order Creation**: Customer places order with items and shipping details
2. **Payment Processing**: Payment authorization is initiated
3. **Inventory Management**: Stock is reserved and allocated
4. **Fulfillment**: Orders are processed and shipped
5. **Notifications**: Customers receive updates throughout the process
6. **Event Tracking**: All actions are logged as events

## Order Status Flow

```
PENDING_PAYMENT → PAYMENT_AUTHORIZED → CONFIRMED → 
PARTIALLY_SHIPPED → SHIPPED → COMPLETED
                ↓
         PAYMENT_FAILED
                ↓
            CANCELLED
```

## Sample Data

The service automatically creates sample data on startup including:

- **5 Products**: Electronics, clothing, home goods, fitness, and food items
- **3 Orders**: Sample orders in different states with realistic customer data
- **Order Events**: Tracking events for order lifecycle
- **Notifications**: Email notifications for order updates

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `APP_BASE_PATH` | `""` | Base path prefix for all routes |
| `HOST` | `0.0.0.0` | Server host |
| `PORT` | `8000` | Server port |

## Development

### Project Structure

```
├── src/
│   ├── main.py              # FastAPI application setup
│   ├── database.py          # In-memory store management
│   ├── models.py            # Data model definitions
│   ├── schemas.py           # Pydantic request/response models
│   ├── routes/
│   │   └── api.py           # API route handlers
│   └── services/
│       └── core.py          # Business logic and data operations
├── app.py                   # Application entry point
├── requirements.txt         # Python dependencies
├── Dockerfile              # Container configuration
└── README.md               # This file
```

### Key Features

- **In-Memory Storage**: Fast, lightweight data persistence using Python dictionaries
- **Order Orchestration**: Automated workflow management for order processing
- **Event Sourcing**: Complete audit trail of all order-related events
- **Notification Tracking**: Monitor delivery status of customer communications
- **Product Catalog**: Full inventory management with stock tracking
- **RESTful Design**: Standard HTTP methods and status codes
- **Data Validation**: Comprehensive input validation using Pydantic
- **Error Handling**: Proper HTTP error responses with detailed messages

### Business Logic

- **Order Totals**: Automatically calculated from product prices and quantities
- **Inventory Tracking**: Stock levels tracked per product
- **Event Logging**: Automatic event creation for order state changes
- **Notification System**: Automatic customer notifications for order updates
- **Status Validation**: Business rules enforce valid order state transitions
- **Cascade Protection**: Products cannot be deleted if referenced in orders

## API Documentation

Visit `/docs` when the server is running for interactive API documentation powered by Swagger UI.