# Transport Route Optimizer API

Capacity-aware route optimization system for transport management.

## Features

- **Depot Management**: Create and manage distribution depots with location data
- **Vehicle Fleet**: Track vehicles with capacity (weight/volume) and status
- **Shipment Tracking**: Manage shipments with pickup/delivery locations and priorities
- **Route Planning**: Create and manage delivery routes with waypoints
- **Route Optimization**: Automated capacity-aware route optimization
- **Dashboard Statistics**: Real-time fleet and delivery statistics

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t transport-route-optimizer .
```

2. Run the container:
```bash
docker run -p 8000:8000 transport-route-optimizer
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Depots
- `GET /api/v1/depots` - List all depots
- `POST /api/v1/depots` - Create a new depot
- `GET /api/v1/depots/{depot_id}` - Get depot by ID
- `PUT /api/v1/depots/{depot_id}` - Update depot
- `DELETE /api/v1/depots/{depot_id}` - Delete depot

### Vehicles
- `GET /api/v1/vehicles` - List all vehicles
- `POST /api/v1/vehicles` - Create a new vehicle
- `GET /api/v1/vehicles/{vehicle_id}` - Get vehicle by ID
- `PUT /api/v1/vehicles/{vehicle_id}` - Update vehicle
- `DELETE /api/v1/vehicles/{vehicle_id}` - Delete vehicle

### Shipments
- `GET /api/v1/shipments` - List all shipments
- `POST /api/v1/shipments` - Create a new shipment
- `GET /api/v1/shipments/{shipment_id}` - Get shipment by ID
- `PUT /api/v1/shipments/{shipment_id}` - Update shipment
- `DELETE /api/v1/shipments/{shipment_id}` - Delete shipment

### Routes
- `GET /api/v1/routes` - List all routes
- `POST /api/v1/routes` - Create a new route
- `GET /api/v1/routes/{route_id}` - Get route by ID
- `PUT /api/v1/routes/{route_id}` - Update route
- `DELETE /api/v1/routes/{route_id}` - Delete route
- `POST /api/v1/routes/{route_id}/approve` - Approve an optimized route

### Optimization
- `POST /api/v1/optimization/run` - Run route optimization
- `GET /api/v1/optimization/{job_id}` - Get optimization job status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Model

### Depot
- Distribution center with location coordinates
- Operating hours and active status
- Linked to vehicles

### Vehicle
- Transport vehicle with capacity constraints (weight/volume)
- Status: available, in_transit, maintenance, offline
- Assigned to a depot

### Shipment
- Delivery request with pickup and delivery locations
- Weight and volume dimensions
- Priority levels: low, normal, high, urgent
- Status tracking through delivery lifecycle

### Route
- Planned delivery route for a vehicle
- Contains ordered waypoints (depot, pickup, delivery)
- Status: draft, optimized, approved, in_progress, completed

### Optimization Job
- Background job for route optimization
- Tracks before/after metrics and distance reduction