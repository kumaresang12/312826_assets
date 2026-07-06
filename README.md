# Transport Management System API

A comprehensive fleet management system API built with FastAPI for managing vehicles, drivers, deliveries, and real-time tracking.

## Features

- **Vehicle Management**: Track fleet vehicles with detailed specifications, maintenance status, and depot assignments
- **Driver Management**: Manage driver profiles, licenses, employment records, and shift status
- **Delivery Operations**: Create and track deliveries with customer information, scheduling, and status updates
- **Real-time Tracking**: Monitor vehicle locations, speed, and movement patterns
- **RESTful API**: Complete CRUD operations with filtering, sorting, and pagination
- **In-memory Storage**: Fast, lightweight data storage for development and testing

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t transport-api .
docker run -p 8000:8000 transport-api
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

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Vehicles
- `GET /api/v1/vehicles` - List vehicles with filtering and pagination
- `POST /api/v1/vehicles` - Create a new vehicle
- `GET /api/v1/vehicles/{id}` - Get vehicle details
- `PUT /api/v1/vehicles/{id}` - Update vehicle
- `DELETE /api/v1/vehicles/{id}` - Delete vehicle

### Drivers
- `GET /api/v1/drivers` - List drivers with filtering and pagination
- `POST /api/v1/drivers` - Create a new driver
- `GET /api/v1/drivers/{id}` - Get driver details
- `PUT /api/v1/drivers/{id}` - Update driver
- `DELETE /api/v1/drivers/{id}` - Delete driver

### Deliveries
- `GET /api/v1/deliveries` - List deliveries with filtering and pagination
- `POST /api/v1/deliveries` - Create a new delivery
- `GET /api/v1/deliveries/{id}` - Get delivery details
- `PUT /api/v1/deliveries/{id}` - Update delivery
- `DELETE /api/v1/deliveries/{id}` - Delete delivery

### Tracking
- `GET /api/v1/tracking` - Get real-time tracking data with filtering

## Data Models

### Vehicle
- Supports van, truck, and motorcycle types
- Tracks capacity, fuel type, and maintenance status
- Unique VIN and license plate validation
- Depot assignment and operational notes

### Driver
- Employee records with license management
- Shift status tracking (active, on_shift, off_shift, inactive)
- Contact information and hire date tracking
- Unique employee ID and license number validation

### Delivery
- Auto-generated delivery numbers (DEL-001, DEL-002, etc.)
- Customer information and delivery address
- Time window scheduling and package tracking
- Status progression: pending → assigned → in_transit → delivered
- Driver and vehicle assignment with validation

### Tracking Data
- Real-time GPS coordinates (latitude/longitude)
- Speed and heading information
- Vehicle, driver, and delivery associations
- Timestamp-based queries for route history

## Business Rules

- Vehicle VIN and license plates must be unique across the fleet
- Driver employee IDs and license numbers must be unique
- Deliveries cannot be deleted if status is 'in_transit' or 'delivered'
- Vehicles/drivers with active deliveries are soft-deleted (marked inactive)
- Delivery status automatically sets delivered_at timestamp when marked as delivered
- Foreign key validation ensures assigned drivers and vehicles exist

## Query Parameters

### Filtering
- Search by text fields (names, numbers, addresses)
- Filter by status, type, and date ranges
- Multi-value filtering support (e.g., multiple statuses)

### Sorting
- Sort by any field (name, date, status, etc.)
- Ascending or descending order
- Default sorting by creation date

### Pagination
- Page-based pagination (default: page=1, page_size=20)
- Maximum page size: 100 items
- Response includes total count and page information

## Sample Data

The application includes realistic sample data:
- 4 vehicles (van, truck, motorcycle, electric van)
- 4 drivers with various statuses and experience levels
- 4 deliveries in different stages (pending, assigned, in_transit, delivered)
- GPS tracking points for active deliveries

## Configuration

Copy `.env.example` to `.env` and customize:

```bash
# Application base path for reverse proxy deployments
APP_BASE_PATH="/transport-api"
```

## Technology Stack

- **FastAPI**: Modern, fast web framework for building APIs
- **Pydantic**: Data validation using Python type annotations
- **Uvicorn**: Lightning-fast ASGI server implementation
- **In-memory Storage**: Dictionary-based data store for rapid development
- **Docker**: Containerized deployment support

## Development

The application uses an in-memory dictionary store, making it perfect for:
- API testing and development
- Demonstration and prototyping
- Integration testing without database setup
- Learning FastAPI patterns and best practices

For production deployment, the storage layer can be replaced with a persistent database while keeping the same API interface.

## License

This project is licensed under the MIT License.