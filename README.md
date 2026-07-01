# LunchRush - Office Lunch Delivery MVP

Marketplace MVP for fast office lunch delivery with restaurant discovery, ordering, and delivery tracking.

## Features

- **Restaurant Management**: Create, read, update, and delete restaurants with cuisine types, pricing, and delivery time guarantees
- **Menu Management**: Full CRUD for menu items with dietary flags (vegetarian, vegan, gluten-free)
- **Order Processing**: Complete order workflow from creation to delivery with status tracking
- **Driver Management**: Track drivers by zone, vehicle type, and delivery statistics
- **Dashboard Analytics**: Real-time statistics on orders, delivery performance, and revenue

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
docker build -t lunchrush-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 lunchrush-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Restaurants
- `GET /api/v1/restaurants` - List restaurants with filters
- `POST /api/v1/restaurants` - Create restaurant
- `GET /api/v1/restaurants/{id}` - Get restaurant by ID
- `PUT /api/v1/restaurants/{id}` - Update restaurant
- `DELETE /api/v1/restaurants/{id}` - Delete restaurant

### Menu Items
- `GET /api/v1/restaurants/{id}/menu-items` - List menu items for restaurant
- `POST /api/v1/restaurants/{id}/menu-items` - Create menu item
- `GET /api/v1/menu-items/{id}` - Get menu item by ID
- `PUT /api/v1/menu-items/{id}` - Update menu item
- `DELETE /api/v1/menu-items/{id}` - Delete menu item

### Orders
- `GET /api/v1/orders` - List orders with filters
- `POST /api/v1/orders` - Create order
- `GET /api/v1/orders/{id}` - Get order by ID
- `PUT /api/v1/orders/{id}` - Update order
- `DELETE /api/v1/orders/{id}` - Cancel order
- `PATCH /api/v1/orders/{id}/status` - Update order status

### Drivers
- `GET /api/v1/drivers` - List drivers with filters
- `POST /api/v1/drivers` - Create driver
- `GET /api/v1/drivers/{id}` - Get driver by ID
- `PUT /api/v1/drivers/{id}` - Update driver
- `DELETE /api/v1/drivers/{id}` - Delete driver
- `PATCH /api/v1/drivers/{id}/status` - Update driver status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health Check
- `GET /api/v1/health` - Service health check

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Sample Data

The application is pre-seeded with sample data including:
- 4 restaurants across different cuisines
- 9 menu items across all restaurants
- 4 drivers in different zones
- 3 sample orders in various statuses