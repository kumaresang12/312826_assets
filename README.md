# AJU Shopping Site API

E-commerce API for AJU Shopping Site MVP with product catalog, cart, and Stripe checkout.

## Features

- User authentication (register, login, logout, password reset)
- Product catalog with categories, filtering, sorting, and pagination
- Shopping cart management
- Checkout with Stripe integration (simulated)
- Order management
- User profile and address management

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the image:
```bash
docker build -t aju-shopping-site .
```

2. Run the container:
```bash
docker run -p 8000:8000 aju-shopping-site
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register a new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/logout` - Logout user
- `POST /api/v1/auth/password-reset` - Request password reset

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a category
- `GET /api/v1/categories/{id}` - Get category details
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Products
- `GET /api/v1/products` - List products with filtering and pagination
- `POST /api/v1/products` - Create a product
- `GET /api/v1/products/search-suggestions` - Get search suggestions
- `GET /api/v1/products/{id}` - Get product details
- `PUT /api/v1/products/{id}` - Update product
- `DELETE /api/v1/products/{id}` - Delete product

### Cart
- `GET /api/v1/cart` - Get current cart
- `DELETE /api/v1/cart` - Clear cart
- `POST /api/v1/cart/items` - Add item to cart
- `PUT /api/v1/cart/items/{id}` - Update cart item quantity
- `DELETE /api/v1/cart/items/{id}` - Remove item from cart

### Checkout
- `POST /api/v1/checkout/session` - Create checkout session
- `POST /api/v1/checkout/webhook` - Handle Stripe webhook

### Orders
- `GET /api/v1/orders` - List orders
- `GET /api/v1/orders/{id}` - Get order details
- `PUT /api/v1/orders/{id}` - Update order status

### User Profile
- `GET /api/v1/users/profile` - Get current user profile
- `PUT /api/v1/users/profile` - Update profile
- `GET /api/v1/users/addresses` - List saved addresses
- `POST /api/v1/users/addresses` - Add new address
- `PUT /api/v1/users/addresses/{id}` - Update address
- `DELETE /api/v1/users/addresses/{id}` - Delete address

### Health Check
- `GET /api/v1/health` - Service health check

## Sample Users

The application comes pre-seeded with sample data:

### Admin User
- Email: `admin@ajushopping.com`
- Password: `admin123`

### Customer User
- Email: `john.doe@example.com`
- Password: `password123`

## Data Storage

This application uses an in-memory store for data persistence. Data will be reset when the application restarts. This is suitable for development and demonstration purposes.

## License

MIT