# Omnichannel Platform API

Multi-tenant PaaS platform for omnichannel retail with marketplace capabilities.

## Features

- **Product Catalog Management** - Create and manage products with seller relationships
- **Seller Onboarding** - Multi-tenant marketplace seller management with verification
- **Order Processing** - Support for multiple fulfillment types (BOPIS, ship-from-store, standard, express)
- **Store Management** - Physical store locations with BOPIS and ship-from-store capabilities
- **In-Memory Storage** - Fast development with persistent in-memory data store

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t omnichannel-platform .
docker run -p 8000:8000 omnichannel-platform
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Start the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Platform health status

### Products
- `GET /api/v1/products` - List products with filtering and pagination
- `POST /api/v1/products` - Create new product
- `GET /api/v1/products/{id}` - Get product by ID
- `PUT /api/v1/products/{id}` - Update product
- `DELETE /api/v1/products/{id}` - Delete product

### Sellers
- `GET /api/v1/sellers` - List sellers with filtering and pagination
- `POST /api/v1/sellers` - Create new seller
- `GET /api/v1/sellers/{id}` - Get seller by ID
- `PUT /api/v1/sellers/{id}` - Update seller

### Orders
- `GET /api/v1/orders` - List orders with filtering and pagination
- `POST /api/v1/orders` - Create new order
- `GET /api/v1/orders/{id}` - Get order by ID
- `PUT /api/v1/orders/{id}` - Update order status

### Stores
- `GET /api/v1/stores` - List stores with filtering and pagination
- `POST /api/v1/stores` - Create new store
- `GET /api/v1/stores/{id}` - Get store by ID
- `PUT /api/v1/stores/{id}` - Update store

## Sample Data

The application includes sample data for testing:

- **3 Sellers**: TechGadgets Inc, Fashion Forward LLC, Home Essentials Co
- **3 Stores**: Downtown Flagship, Mall Location, Outlet Store
- **5 Products**: Electronics, fashion, and home goods across different categories
- **3 Orders**: Demonstrating different fulfillment types

## Filtering & Search

All list endpoints support:
- **Search**: Text search across relevant fields
- **Filtering**: Status, category, and relationship filters
- **Sorting**: By various fields with asc/desc order
- **Pagination**: Page-based pagination with configurable page size

### Example API Calls

```bash
# List active products in Electronics category
curl "http://localhost:8000/api/v1/products?status=active&category=Electronics"

# Search for sellers by business name
curl "http://localhost:8000/api/v1/sellers?search=tech"

# Get pending orders with BOPIS fulfillment
curl "http://localhost:8000/api/v1/orders?status=pending&fulfillment_type=bopis"

# List active stores with BOPIS enabled
curl "http://localhost:8000/api/v1/stores?status=active&bopis_enabled=true"
```

## Business Logic

### Product Management
- Products must belong to an existing seller
- SKU generation for products without provided SKU
- SKU uniqueness validation among active products
- Inventory quantity tracking

### Seller Management
- Email uniqueness validation
- Business verification workflow
- Commission rate management
- Multi-business-type support

### Order Processing
- Automatic order number generation (ORD-NNNNNN format)
- Total amount calculation from line items
- Store validation for BOPIS/ship-from-store orders
- Status transition validation (pending → confirmed → shipped → delivered)

### Store Operations
- Store code generation (ST-NNNNN format)
- BOPIS and ship-from-store capability flags
- Manager email validation
- Multi-location support

## Architecture

- **FastAPI** - Modern Python web framework with automatic API documentation
- **Pydantic v2** - Data validation and serialization
- **In-Memory Store** - Dict-based storage for rapid development
- **Modular Design** - Clean separation of routes, services, and data layers

## Environment Configuration

Copy `.env.example` to `.env` and customize:

```bash
cp .env.example .env
```

Available configuration options:
- `APP_BASE_PATH` - Base path for API routes (useful for reverse proxy setups)
- `API_PREFIX` - API version prefix (default: "/api/v1")
- `CORS_ORIGINS` - Allowed CORS origins (default: "*")

## Development

The application uses an in-memory data store that persists for the lifetime of the process. Data is automatically seeded on startup with sample records for testing.

For production deployment, consider integrating with:
- PostgreSQL or MySQL for persistent data storage
- Redis for caching and session management
- Message queues for order processing workflows
- File storage services for product images and documents