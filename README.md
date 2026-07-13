# Transport Management System API

API for fleet management, driver operations, route optimization, and maintenance coordination.

## Features

- **Vehicle Management**: Track fleet vehicles with licensing, capacity, and maintenance status
- **Driver Operations**: Manage driver records, licenses, and availability
- **Route Planning**: Create and track delivery routes with real-time status updates
- **Maintenance Coordination**: Schedule and track vehicle maintenance activities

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

- **OpenAPI/Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Vehicles
- `GET /api/v1/vehicles` - List vehicles with filtering and pagination
- `POST /api/v1/vehicles` - Create new vehicle
- `GET /api/v1/vehicles/{id}` - Get vehicle by ID
- `PUT /api/v1/vehicles/{id}` - Update vehicle
- `DELETE /api/v1/vehicles/{id}` - Delete vehicle (soft delete)

### Drivers
- `GET /api/v1/drivers` - List drivers with filtering and pagination
- `POST /api/v1/drivers` - Create new driver
- `GET /api/v1/drivers/{id}` - Get driver by ID
- `PUT /api/v1/drivers/{id}` - Update driver
- `DELETE /api/v1/drivers/{id}` - Delete driver (soft delete)

### Routes
- `GET /api/v1/routes` - List routes with filtering and pagination
- `POST /api/v1/routes` - Create new route
- `GET /api/v1/routes/{id}` - Get route by ID
- `PUT /api/v1/routes/{id}` - Update route
- `DELETE /api/v1/routes/{id}` - Delete route

### Maintenance
- `GET /api/v1/maintenance` - List maintenance records with filtering
- `POST /api/v1/maintenance` - Create new maintenance record
- `GET /api/v1/maintenance/{id}` - Get maintenance record by ID
- `PUT /api/v1/maintenance/{id}` - Update maintenance record
- `DELETE /api/v1/maintenance/{id}` - Delete maintenance record

## Data Models

### Vehicle
- License plate, make, model, year, vehicle type
- Load capacity, fuel type, current mileage
- Status tracking (active, maintenance, inactive)

### Driver
- Personal information and contact details
- License information and expiration tracking
- Status management (available, assigned, off_duty, inactive)
- Hire date tracking

### Route
- Start/end locations and route naming
- Driver and vehicle assignments
- Scheduling with estimated and actual times
- Status progression (planned → active → completed)
- Distance and duration tracking

### Maintenance
- Vehicle assignment and maintenance type
- Scheduling and completion tracking
- Cost estimation and actual costs
- Priority levels and technician notes
- Status workflow (scheduled → in_progress → completed)

## Business Rules

- Vehicles must be 'active' to be assigned to routes
- Drivers must be 'available' to be assigned to routes
- Cannot delete vehicles/drivers with active routes
- License plate and driver license numbers must be unique
- Driver email addresses must be unique
- Route deletions only allowed for 'planned' status
- Maintenance deletions only allowed for 'scheduled' status
- Maintenance records auto-set completion date when marked completed

## Environment Variables

- `APP_BASE_PATH`: Base URL path for deployment (optional)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Sample Data

The application includes sample data for testing:
- 3 vehicles with different types and statuses
- 3 drivers with various license classes
- 2 sample routes (planned and active)
- 3 maintenance records with different priorities

All data is stored in-memory and will reset when the application restarts.