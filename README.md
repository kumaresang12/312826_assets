# E-Commerce Store API

REST API for e-commerce store with products, cart, orders, and user accounts.

## Features

- **Products**: Browse, search, and filter products by category, price, stock status
- **Featured Products**: Highlighted products for homepage display
- **Banners**: Promotional banners for marketing campaigns
- **Shopping Cart**: Session-based cart with item management
- **Orders**: Create orders from cart, view order history, cancel orders
- **Users**: User profile management with shipping/billing addresses
- **Categories**: Product categorization with counts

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
docker build -t ecommerce-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ecommerce-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Products
- `GET /api/v1/products` - List products with filtering and pagination
- `GET /api/v1/products/featured` - Get featured products
- `GET /api/v1/products/{id}` - Get product details

### Banners
- `GET /api/v1/banners` - Get promotional banners

### Cart
- `GET /api/v1/cart?session_id={uuid}` - Get cart contents
- `POST /api/v1/cart/items` - Add item to cart
- `PUT /api/v1/cart/items/{id}` - Update cart item quantity
- `DELETE /api/v1/cart/items/{id}` - Remove item from cart
- `DELETE /api/v1/cart/clear?session_id={uuid}` - Clear cart

### Orders
- `GET /api/v1/orders?user_id={uuid}` - Get order history
- `POST /api/v1/orders` - Create order from cart
- `GET /api/v1/orders/{id}` - Get order details
- `POST /api/v1/orders/{id}/cancel` - Cancel order

### Users
- `GET /api/v1/users/{id}` - Get user profile
- `PUT /api/v1/users/{id}` - Update user profile

### Categories
- `GET /api/v1/categories` - Get all categories

## Query Parameters

### Product Filtering
- `search` - Search by name or description
- `category` - Filter by category (electronics, clothing, home, sports, beauty)
- `min_price` / `max_price` - Price range filter
- `in_stock` - Filter by stock availability
- `featured` - Filter featured products
- `sort_by` - Sort field (name, price, created_at)
- `order` - Sort order (asc, desc)
- `page` / `page_size` - Pagination

## Data Storage

This API uses an in-memory store for data persistence. Data is seeded on startup with sample products, categories, banners, and users.

**Note**: Data is lost when the server restarts.

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`