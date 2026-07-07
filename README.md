# Food Delivery MVP API

A FastAPI-based backend for food delivery platform targeting Tier-2 cities in India.

## Features

- **Restaurant Management**: CRUD operations for restaurants with cuisine types, tiers, and verification status
- **Menu Management**: Menu items with categories, pricing, and availability status  
- **Order Processing**: Order lifecycle from creation to delivery with real-time status updates
- **User Management**: Customer profiles with segmentation (student, young professional, family)
- **City Support**: Indore, Pune, Jaipur, Lucknow, Chandigarh
- **Commission System**: 8-12% commission rates for restaurants
- **In-Memory Storage**: No external database dependencies

## Quick Start

### Using Docker (Recommended)

```bash
# Build the image
docker build -t food-delivery-api .

# Run the container
docker run -p 8000:8000 food-delivery-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Restaurants
- `GET /api/v1/restaurants` - List restaurants with filters
- `POST /api/v1/restaurants` - Create new restaurant
- `GET /api/v1/restaurants/{id}` - Get restaurant details
- `PUT /api/v1/restaurants/{id}` - Update restaurant
- `DELETE /api/v1/restaurants/{id}` - Delete restaurant

### Menu Items
- `GET /api/v1/menu-items` - List menu items with filters
- `POST /api/v1/menu-items` - Create new menu item
- `GET /api/v1/menu-items/{id}` - Get menu item details
- `PUT /api/v1/menu-items/{id}` - Update menu item
- `DELETE /api/v1/menu-items/{id}` - Delete menu item

### Orders
- `GET /api/v1/orders` - List orders with filters
- `POST /api/v1/orders` - Create new order
- `GET /api/v1/orders/{id}` - Get order details
- `PUT /api/v1/orders/{id}` - Update order status

### Users
- `GET /api/v1/users` - List users (admin only)
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user profile

## Sample Data

The application automatically seeds sample data on startup including:

- 4 sample restaurants across different cities and cuisine types
- 5 menu items with various categories and pricing
- 3 sample users with different customer segments  
- 2 sample orders with different types (immediate/scheduled)

## Business Rules

- Commission rates must be between 8-12%
- Only verified restaurants can have hygiene ratings > 3
- Scheduled orders must be at least 30 minutes in the future
- Order status follows: pending → confirmed → preparing → ready → picked_up → delivered
- User's total_orders counter increments when order status changes to 'delivered'

## Environment Variables

- `APP_BASE_PATH`: Base path for API routes (default: empty)
- `DEBUG`: Enable debug mode (default: true)
- `LOG_LEVEL`: Logging level (default: info)

## Development

The codebase follows FastAPI best practices:

- **Pydantic v2** for request/response validation
- **In-memory storage** using Python dictionaries
- **Dependency injection** for store access
- **Proper error handling** with HTTP status codes
- **Comprehensive filtering** and pagination support

## Technology Stack

- **FastAPI** - Modern Python web framework
- **Pydantic v2** - Data validation and serialization
- **Uvicorn** - ASGI server
- **Python 3.11+** - Runtime environment