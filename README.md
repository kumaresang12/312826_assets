# Product Management API

REST API for managing products with categories and inventory tracking.

## Features

- **Product Management**: Create, read, update, delete products with categories
- **Category Management**: Organize products into categories with validation
- **Inventory Tracking**: Monitor stock levels with low stock alerts
- **Advanced Filtering**: Search, filter, sort, and paginate product listings
- **Data Validation**: Comprehensive input validation and error handling

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t product-management-api .
docker run -p 8000:8000 product-management-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive Docs**: http://localhost:8000/docs
- **OpenAPI Spec**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Products
- `GET /api/v1/products` - List products with filtering, search, and pagination
- `POST /api/v1/products` - Create new product
- `GET /api/v1/products/{id}` - Get product by ID
- `PUT /api/v1/products/{id}` - Update entire product
- `PATCH /api/v1/products/{id}` - Partially update product
- `DELETE /api/v1/products/{id}` - Delete product

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create new category
- `GET /api/v1/categories/{id}` - Get category by ID
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Inventory
- `GET /api/v1/inventory` - List inventory items with low stock alerts
- `PUT /api/v1/inventory/{product_id}` - Update product inventory levels

## Query Parameters

### Product Filtering
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)
- `status` - Filter by status: active, inactive, discontinued
- `category_id` - Filter by category UUID
- `search` - Text search in product names
- `sort_by` - Sort field: name, price, created_at (default: name)
- `order` - Sort order: asc, desc (default: asc)

### Inventory Filtering
- `low_stock_only` - Show only low stock items (default: false)
- `product_id` - Filter by specific product UUID

## Data Models

### Product
- `id` - UUID (auto-generated)
- `name` - String (3-255 chars, unique)
- `description` - String (optional, max 2000 chars)
- `price` - Decimal (0-999,999.99)
- `status` - Enum (active, inactive, discontinued)
- `category_id` - UUID reference to category
- `created_at` - ISO timestamp
- `updated_at` - ISO timestamp

### Category
- `id` - UUID (auto-generated)
- `name` - String (2-100 chars, unique)
- `description` - String (optional, max 500 chars)
- `product_count` - Integer (computed field)
- `created_at` - ISO timestamp
- `updated_at` - ISO timestamp

### Inventory
- `product_id` - UUID (product reference)
- `quantity_in_stock` - Integer (≥ 0)
- `low_stock_threshold` - Integer (≥ 0)
- `is_low_stock` - Boolean (computed: quantity < threshold)
- `updated_at` - ISO timestamp

## Business Rules

- Product names must be unique across all products
- Category names must be unique across all categories
- Products must reference a valid category
- Categories cannot be deleted if products reference them
- Inventory records are auto-created when products are created
- Inventory records are cascade-deleted when products are deleted
- Price must be between 0 and 999,999.99 with up to 2 decimal places

## Environment Variables

- `APP_BASE_PATH` - Base path for API routes (default: empty)

## Sample Data

The application includes sample data with:
- 4 product categories (Electronics, Clothing, Home & Garden, Sports & Outdoors)
- 5 sample products across different categories and statuses
- Corresponding inventory records with realistic stock levels

## Error Handling

The API returns structured error responses:

```json
{
  "status_code": 422,
  "error_type": "validation_error",
  "message": "Invalid input",
  "details": {}
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `204` - No Content (successful deletion)
- `400` - Bad Request
- `404` - Not Found
- `409` - Conflict (e.g., deleting category with products)
- `422` - Validation Error

## Architecture

- **FastAPI** - Modern, fast web framework for APIs
- **Pydantic** - Data validation and serialization
- **In-Memory Storage** - Simple dict-based storage for development
- **Modular Design** - Separated concerns (routes, services, schemas)
- **Type Hints** - Full Python type annotations for better development experience