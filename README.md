# LocalBite Food Delivery API

Restaurant-first food delivery platform API for single-city pilot.

## Features

- **Restaurant Management**: Create, update, and manage restaurant profiles with commission rates (15-18%)
- **Menu Management**: Full CRUD for menu items with categories and availability tracking
- **Order Processing**: Complete order lifecycle from creation to delivery with status transitions
- **Dashboard Analytics**: Real-time statistics on orders, revenue, and performance

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

```bash
# Build the image
docker build -t localbite-api .

# Run the container
docker run -p 8000:8000 localbite-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Restaurants
- `GET /api/v1/restaurants` - List restaurants with filtering and pagination
- `POST /api/v1/restaurants` - Create a new restaurant
- `GET /api/v1/restaurants/{id}` - Get restaurant details
- `PUT /api/v1/restaurants/{id}` - Update restaurant
- `DELETE /api/v1/restaurants/{id}` - Delete/deactivate restaurant

### Menu Items
- `GET /api/v1/menu-items` - List menu items with filtering
- `POST /api/v1/menu-items` - Create a new menu item
- `GET /api/v1/menu-items/{id}` - Get menu item details
- `PUT /api/v1/menu-items/{id}` - Update menu item
- `DELETE /api/v1/menu-items/{id}` - Delete menu item

### Orders
- `GET /api/v1/orders` - List orders with filtering and pagination
- `POST /api/v1/orders` - Create a new order
- `GET /api/v1/orders/{id}` - Get order details
- `PUT /api/v1/orders/{id}` - Update order
- `DELETE /api/v1/orders/{id}` - Cancel order
- `PATCH /api/v1/orders/{id}/status` - Update order status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

- Commission rates must be between 15% and 18%
- Delivery radius is limited to 2 miles (hyper-local focus)
- Order status transitions follow a defined workflow:
  - pending → confirmed → preparing → ready → picked_up → delivered
  - Any state can transition to cancelled
- Platform fee is 5% of subtotal
- Default delivery fee is $2.99

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`