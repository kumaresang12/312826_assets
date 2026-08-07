# Order Processing & Fulfillment API

End-to-end order processing application with core fulfillment services.

## Features

- **Products**: Manage product catalog with SKU, pricing, inventory
- **Orders**: Create and manage customer orders with line items
- **Shipments**: Track order fulfillment and delivery

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t order-processing-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 order-processing-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Products
- `GET /api/v1/products` - List all products
- `POST /api/v1/products` - Create a new product
- `GET /api/v1/products/{product_id}` - Get product by ID
- `PUT /api/v1/products/{product_id}` - Update a product
- `DELETE /api/v1/products/{product_id}` - Delete a product

### Orders
- `GET /api/v1/orders` - List all orders
- `POST /api/v1/orders` - Create a new order
- `GET /api/v1/orders/{order_id}` - Get order by ID with items
- `PUT /api/v1/orders/{order_id}` - Update an order
- `DELETE /api/v1/orders/{order_id}` - Delete an order (pending only)

### Shipments
- `GET /api/v1/shipments` - List all shipments
- `POST /api/v1/shipments` - Create a new shipment
- `GET /api/v1/shipments/{shipment_id}` - Get shipment by ID
- `PUT /api/v1/shipments/{shipment_id}` - Update a shipment
- `DELETE /api/v1/shipments/{shipment_id}` - Delete a shipment (preparing only)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Business Rules

1. **Product SKU** must be unique across all products
2. **Stock quantity** is decremented when order is created, restored when cancelled/deleted
3. **Orders** can only be deleted when status is "pending"
4. **Shipments** can only be created for orders with status "confirmed" or "processing"
5. **Shipments** can only be deleted when status is "preparing"
6. Status changes on shipments automatically update order status and timestamps