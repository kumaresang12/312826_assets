# Swiss Delivery API

Backend API for Swiss food delivery platform - Restaurant dashboard for order and menu management.

## Features

- **Order Management**: List, view, update status, and assign riders to orders
- **Menu Management**: Full CRUD for menu items with category organization
- **Category Management**: Create and organize menu categories
- **Rider Management**: View available delivery riders
- **Dashboard**: Real-time statistics and metrics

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t swiss-delivery-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 swiss-delivery-api
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Orders
- `GET /api/v1/orders` - List all orders (with filtering, sorting, pagination)
- `GET /api/v1/orders/{order_id}` - Get order details
- `PUT /api/v1/orders/{order_id}/status` - Update order status
- `POST /api/v1/orders/{order_id}/assign-rider` - Assign rider to order

### Menu Items
- `GET /api/v1/menu-items` - List menu items
- `POST /api/v1/menu-items` - Create menu item
- `GET /api/v1/menu-items/{menu_item_id}` - Get menu item
- `PUT /api/v1/menu-items/{menu_item_id}` - Update menu item
- `DELETE /api/v1/menu-items/{menu_item_id}` - Delete menu item
- `PUT /api/v1/menu-items/{menu_item_id}/availability` - Toggle availability

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create category
- `PUT /api/v1/categories/{category_id}` - Update category
- `DELETE /api/v1/categories/{category_id}` - Delete category

### Riders
- `GET /api/v1/riders` - List available riders

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Order Status Flow

```
pending → confirmed → preparing → ready → picked_up → delivered
    ↓         ↓           ↓         ↓         ↓
    └─────────┴───────────┴─────────┴─────────┴──→ cancelled
```

## Compensation Rules

For late deliveries:
- 1-5 minutes late: ₹25 compensation
- 5-10 minutes late: ₹50 compensation
- >10 minutes late: Full refund + ₹100

## Environment Variables

- `APP_BASE_PATH`: Base path for the application (default: empty)

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory (for demonstration)