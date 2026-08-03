# Commerce Order Management API

API for storefront order management, inventory reservations, and fulfillment allocation.

## Features

- **Product Management**: Create, read, update, and delete products with inventory tracking
- **Order Management**: Full order lifecycle from cart to shipment with status transitions
- **Inventory Management**: Track stock levels, reservations, and ATP (Available-to-Promise)
- **Reservation System**: Soft and hard inventory reservations with automatic expiration
- **Dashboard**: Real-time statistics and order summaries

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t commerce-order-api .

# Run the container
docker run -p 8000:8000 commerce-order-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Products
- `GET /api/v1/products` - List all products (with filtering, sorting, pagination)
- `POST /api/v1/products` - Create a new product
- `GET /api/v1/products/{product_id}` - Get product by ID
- `PUT /api/v1/products/{product_id}` - Update a product
- `DELETE /api/v1/products/{product_id}` - Delete a product

### Orders
- `GET /api/v1/orders` - List all orders (with filtering, sorting, pagination)
- `POST /api/v1/orders` - Create a new order
- `GET /api/v1/orders/{order_id}` - Get order by ID
- `PUT /api/v1/orders/{order_id}` - Update order status or details
- `POST /api/v1/orders/{order_id}/cancel` - Cancel an order

### Order Items
- `GET /api/v1/orders/{order_id}/items` - Get items for an order
- `POST /api/v1/orders/{order_id}/items` - Add item to order
- `DELETE /api/v1/orders/{order_id}/items/{item_id}` - Remove item from order

### Inventory
- `GET /api/v1/inventory` - List inventory levels
- `GET /api/v1/inventory/{inventory_id}` - Get inventory record by ID
- `PUT /api/v1/inventory/{inventory_id}` - Update inventory levels
- `POST /api/v1/inventory/check-atp` - Check Available-to-Promise for SKUs

### Reservations
- `GET /api/v1/reservations` - List inventory reservations
- `POST /api/v1/reservations` - Create inventory reservation
- `GET /api/v1/reservations/{reservation_id}` - Get reservation by ID
- `DELETE /api/v1/reservations/{reservation_id}` - Release a reservation
- `POST /api/v1/reservations/{reservation_id}/confirm` - Convert soft to hard reservation

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Order Status Flow

```
CART_ACTIVE → CHECKOUT_INITIATED → ORDER_CONFIRMED → READY_FOR_FULFILLMENT → SYNCED_TO_ERP → FULFILLMENT_IN_PROGRESS → SHIPPED
     ↓              ↓                    ↓                   ↓
  CANCELLED     CANCELLED            CANCELLED           CANCELLED
```

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`