# Shuttle Services Transport Management System API

A comprehensive API for managing shuttle services, including routes, vehicles, drivers, passenger bookings, and trip tracking.

## Features

- **Route Management**: Create and manage shuttle routes with different types (fixed, flexible, express, circular, hybrid)
- **Vehicle Fleet**: Track vehicles with capacity, accessibility features, and maintenance status
- **Driver Management**: Manage driver profiles, licenses, and availability
- **Booking System**: Handle passenger reservations with accessibility requirements
- **Trip Tracking**: Monitor scheduled trips with real-time location data

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t shuttle-transport-api .
docker run -p 8000:8000 shuttle-transport-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI/Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Routes
- `GET /api/v1/routes` - List all routes with filtering
- `POST /api/v1/routes` - Create a new route
- `GET /api/v1/routes/{id}` - Get route details
- `PUT /api/v1/routes/{id}` - Update route
- `DELETE /api/v1/routes/{id}` - Delete route

### Vehicles
- `GET /api/v1/vehicles` - List all vehicles with filtering
- `POST /api/v1/vehicles` - Create a new vehicle
- `GET /api/v1/vehicles/{id}` - Get vehicle details
- `PUT /api/v1/vehicles/{id}` - Update vehicle
- `DELETE /api/v1/vehicles/{id}` - Delete vehicle

### Drivers
- `GET /api/v1/drivers` - List all drivers with filtering
- `POST /api/v1/drivers` - Create a new driver
- `GET /api/v1/drivers/{id}` - Get driver details
- `PUT /api/v1/drivers/{id}` - Update driver
- `DELETE /api/v1/drivers/{id}` - Delete driver

### Bookings
- `GET /api/v1/bookings` - List all bookings with filtering
- `POST /api/v1/bookings` - Create a new booking
- `GET /api/v1/bookings/{id}` - Get booking details
- `PUT /api/v1/bookings/{id}` - Update booking
- `DELETE /api/v1/bookings/{id}` - Cancel booking

### Trips
- `GET /api/v1/trips` - List all trips with filtering
- `GET /api/v1/trips/{id}` - Get trip details with real-time location

## Data Models

### Route Types
- `fixed` - Regular scheduled service with fixed stops
- `flexible` - On-demand service with flexible routing
- `express` - Direct service with limited stops
- `circular` - Loop service returning to origin
- `hybrid` - Combination of fixed and flexible elements

### Vehicle Types
- `bus` - Large capacity public transit bus
- `minibus` - Medium capacity shuttle bus
- `shuttle_van` - Small capacity van service
- `accessible_shuttle` - Wheelchair accessible vehicle

### Status Values
- **Routes**: `active`, `inactive`, `maintenance`
- **Vehicles**: `active`, `maintenance`, `out_of_service`
- **Drivers**: `active`, `inactive`, `on_leave`
- **Bookings**: `confirmed`, `cancelled`, `completed`, `no_show`
- **Trips**: `scheduled`, `in_progress`, `completed`, `cancelled`, `delayed`

## Sample Data

The application includes sample data for testing:
- 4 sample routes (Downtown Express, University Loop, Airport Shuttle, Flexible Community Service)
- 4 vehicles with different types and capacities
- 4 active drivers with valid licenses
- 3 confirmed bookings for future dates
- 3 scheduled trips with assigned vehicles and drivers

## Configuration

Environment variables can be configured in a `.env` file:

```bash
APP_BASE_PATH=          # Base path prefix for all routes
HOST=0.0.0.0           # Server host
PORT=8000              # Server port
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development and testing
- **Modular Design**: Separated routes, schemas, and business logic

## Development

The codebase follows a clean architecture pattern:

- `src/routes/api.py` - HTTP route handlers
- `src/schemas.py` - Pydantic models for request/response validation
- `src/services/core.py` - Business logic and data operations
- `src/database.py` - In-memory storage management
- `src/models.py` - Data model definitions

## License

This project is provided as-is for educational and development purposes.