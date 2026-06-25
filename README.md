# Food Delivery Platform API

API for a food delivery platform supporting restaurant management, order processing, and delivery tracking.

## Features

- **Restaurant Management**: Create, update, list, and delete restaurants with filtering by status, cuisine type, and featured status
- **Menu Management**: Full CRUD operations for menu items with price, category, and availability filters
- **Order Processing**: Create orders, track status, manage payments, and calculate totals with taxes and delivery fees
- **Delivery Partner Management**: Register delivery partners, assign to orders, and track availability
- **Dashboard Statistics**: Real-time analytics including total orders, revenue, delivery times, and on-time rates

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

4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t food-delivery-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 food-delivery-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Restaurants
- `GET /api/v1/restaurants` - List restaurants with filtering and pagination
- `POST /api/v1/restaurants` - Create a new restaurant
- `GET /api/v1/restaurants/{restaurant_id}` - Get restaurant details
- `PUT /api/v1/restaurants/{restaurant_id}` - Update restaurant
- `DELETE /api/v1/restaurants/{restaurant_id}` - Delete restaurant

### Menu Items
- `GET /api/v1/menu-items` - List menu items with filtering
- `POST /api/v1/menu-items` - Create a new menu item
- `GET /api/v1/menu-items/{menu_item_id}` - Get menu item details
- `PUT /api/v1/menu-items/{menu_item_id}` - Update menu item
- `DELETE /api/v1/menu-items/{menu_item_id}` - Delete menu item

### Orders
- `GET /api/v1/orders` - List orders with filtering
- `POST /api/v1/orders` - Create a new order
- `GET /api/v1/orders/{order_id}` - Get order details
- `PUT /api/v1/orders/{order_id}` - Update order
- `DELETE /api/v1/orders/{order_id}` - Delete order
- `PATCH /api/v1/orders/{order_id}/status` - Update order status
- `PATCH /api/v1/orders/{order_id}/assign-partner` - Assign delivery partner

### Delivery Partners
- `GET /api/v1/delivery-partners` - List delivery partners
- `POST /api/v1/delivery-partners` - Create a new delivery partner
- `GET /api/v1/delivery-partners/{partner_id}` - Get partner details
- `PUT /api/v1/delivery-partners/{partner_id}` - Update partner
- `DELETE /api/v1/delivery-partners/{partner_id}` - Delete partner
- `PATCH /api/v1/delivery-partners/{partner_id}/status` - Update partner status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Order Status Flow

```
pending → confirmed → preparing → out_for_delivery → delivered
    ↓         ↓
cancelled  cancelled
```

## Payment Methods

- `card` - Credit/Debit Card
- `upi` - UPI Payment
- `wallet` - Digital Wallet
- `cod` - Cash on Delivery

## Sample Data

The application seeds sample data on startup including:
- 4 restaurants (Indian, Chinese, Italian, American cuisines)
- 7 menu items across restaurants
- 4 delivery partners
- 3 sample orders in various statuses

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)