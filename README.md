# E-commerce Storefront API

REST API for product catalog, reviews, and categories management.

## Features

- **Categories**: Browse product categories with product counts
- **Products**: List, filter, sort, and paginate products
- **Product Details**: Full product information with images and variants
- **Related Products**: Get products in the same category
- **Reviews**: Create and list product reviews
- **Helpful Votes**: Mark reviews as helpful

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

The API will be available at `http://localhost:8000`.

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

### Categories
- `GET /api/v1/categories` - List all categories
- `GET /api/v1/categories/{category_id}` - Get category by ID

### Products
- `GET /api/v1/products` - List products with filtering and pagination
  - Query params: `search`, `category_id`, `min_price`, `max_price`, `min_rating`, `in_stock`, `sort_by`, `order`, `page`, `page_size`
- `GET /api/v1/products/{product_id}` - Get product details
- `GET /api/v1/products/{product_id}/related` - Get related products

### Reviews
- `GET /api/v1/products/{product_id}/reviews` - List product reviews
- `POST /api/v1/products/{product_id}/reviews` - Create a review
- `POST /api/v1/reviews/{review_id}/helpful` - Mark review as helpful

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Sample Data

The application starts with pre-seeded sample data including:
- 4 categories (Electronics, Clothing, Home & Garden, Sports & Outdoors)
- 5 products with images, variants, and specifications
- Multiple product reviews

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory (no database required)