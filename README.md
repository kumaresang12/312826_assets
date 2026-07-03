# Product Sync API

Product management system with Shopify integration built with FastAPI.

## Features

- **Product Management**: Create, read, update, and delete products with full catalog support
- **Category Management**: Hierarchical category system with parent-child relationships
- **Inventory Tracking**: Multi-warehouse inventory management with low-stock alerts
- **Warehouse Management**: Manage multiple warehouse locations
- **Shopify Integration**: Sync status tracking and manual sync triggers
- **Search & Filtering**: Advanced product search with category, status, and text filters
- **Pagination**: Efficient pagination for large datasets

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t product-sync-api .
docker run -p 8000:8000 product-sync-api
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

Once running, visit:
- **Interactive API docs**: `http://localhost:8000/docs`
- **ReDoc documentation**: `http://localhost:8000/redoc`

## API Endpoints

### Products
- `GET /api/v1/products` - List products with filtering and pagination
- `POST /api/v1/products` - Create a new product
- `GET /api/v1/products/{id}` - Get product by ID
- `PUT /api/v1/products/{id}` - Update product
- `DELETE /api/v1/products/{id}` - Delete product

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Inventory
- `GET /api/v1/inventory` - List inventory records with filtering
- `PUT /api/v1/inventory/{id}` - Update inventory quantity

### Warehouses
- `GET /api/v1/warehouses` - List all warehouses
- `POST /api/v1/warehouses` - Create a new warehouse
- `PUT /api/v1/warehouses/{id}` - Update warehouse
- `DELETE /api/v1/warehouses/{id}` - Delete warehouse

### Sync
- `GET /api/v1/sync/status` - Get Shopify sync status
- `POST /api/v1/sync/trigger` - Manually trigger sync

## Data Storage

This application uses an in-memory data store for simplicity. Data includes:

- **Sample Products**: MacBook Pro, Cotton T-Shirt, Python Programming Guide
- **Sample Categories**: Electronics, Clothing, Books  
- **Sample Warehouses**: Main Warehouse (Los Angeles), East Coast Warehouse (New York)
- **Inventory Records**: Quantity tracking across all warehouse-product combinations

## Configuration

Copy `.env.example` to `.env` and customize:

```env
APP_BASE_PATH=          # Optional base path for API routes
DEBUG=false            # Enable debug mode
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI docs
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Dict-based storage for development and testing
- **Docker Ready**: Production-ready containerization

The application follows clean architecture principles with separate layers for routes, services, and data access.