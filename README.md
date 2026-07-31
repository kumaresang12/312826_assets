# Transport Management System API

RESTful API for managing transport routes, vehicles, drivers, and dispatch operations.

## Features

- **Route Templates**: Define reusable route patterns with stops, vehicle requirements, and operating days
- **Stops Management**: Manage pickup/delivery locations with contact information
- **Vehicle Fleet**: Track vehicles with capacity, type, and maintenance status
- **Driver Management**: Manage drivers with licenses, certifications, and hours tracking
- **Route Instances**: Create and dispatch daily routes from templates
- **Dashboard**: Real-time statistics on routes, vehicles, and drivers

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t transport-management-api .

# Run the container
docker run -p 8000:8000 transport-management-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Stops
- `GET /api/v1/stops` - List all stops
- `POST /api/v1/stops` - Create a new stop
- `GET /api/v1/stops/{id}` - Get stop details
- `PUT /api/v1/stops/{id}` - Update a stop
- `DELETE /api/v1/stops/{id}` - Delete a stop

### Route Templates
- `GET /api/v1/route-templates` - List route templates
- `POST /api/v1/route-templates` - Create a route template
- `GET /api/v1/route-templates/{id}` - Get template details
- `PUT /api/v1/route-templates/{id}` - Update a template
- `DELETE /api/v1/route-templates/{id}` - Delete a template
- `POST /api/v1/route-templates/{id}/clone` - Clone a template

### Vehicles
- `GET /api/v1/vehicles` - List vehicles
- `POST /api/v1/vehicles` - Add a vehicle
- `GET /api/v1/vehicles/{id}` - Get vehicle details
- `PUT /api/v1/vehicles/{id}` - Update a vehicle
- `DELETE /api/v1/vehicles/{id}` - Remove a vehicle

### Drivers
- `GET /api/v1/drivers` - List drivers
- `POST /api/v1/drivers` - Add a driver
- `GET /api/v1/drivers/{id}` - Get driver details
- `PUT /api/v1/drivers/{id}` - Update a driver
- `DELETE /api/v1/drivers/{id}` - Remove a driver

### Route Instances
- `GET /api/v1/route-instances` - List route instances
- `POST /api/v1/route-instances` - Create a route instance
- `GET /api/v1/route-instances/{id}` - Get instance details
- `PUT /api/v1/route-instances/{id}` - Update an instance
- `DELETE /api/v1/route-instances/{id}` - Delete an instance
- `POST /api/v1/route-instances/{id}/assign-vehicle` - Assign vehicle
- `POST /api/v1/route-instances/{id}/assign-driver` - Assign driver
- `POST /api/v1/route-instances/{id}/dispatch` - Dispatch route

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This application uses in-memory storage for simplicity. Data will be reset when the server restarts. The application seeds sample data on startup for testing purposes.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)