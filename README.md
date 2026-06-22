# Field Sales Route Management API

API for mobile field sales route planning, visit check-in, and activity capture.

## Features

- **Route Management**: Create, update, and optimize sales routes
- **Store Management**: Manage store locations with coordinates and priorities
- **Visit Tracking**: Plan visits, check-in/check-out with GPS coordinates
- **Activity Capture**: Record activities performed during visits
- **Dashboard Statistics**: View aggregated performance metrics

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t field-sales-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 field-sales-api
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Routes
- `GET /api/v1/routes` - List all routes
- `POST /api/v1/routes` - Create a new route
- `GET /api/v1/routes/{route_id}` - Get route details
- `PUT /api/v1/routes/{route_id}` - Update a route
- `DELETE /api/v1/routes/{route_id}` - Delete a route
- `POST /api/v1/routes/{route_id}/optimize` - Optimize route sequencing

### Stores
- `GET /api/v1/stores` - List all stores
- `POST /api/v1/stores` - Create a new store
- `GET /api/v1/stores/{store_id}` - Get store details
- `PUT /api/v1/stores/{store_id}` - Update a store
- `DELETE /api/v1/stores/{store_id}` - Delete a store

### Visits
- `GET /api/v1/visits` - List all visits
- `POST /api/v1/visits` - Create a new visit
- `GET /api/v1/visits/{visit_id}` - Get visit details
- `PUT /api/v1/visits/{visit_id}` - Update a visit
- `DELETE /api/v1/visits/{visit_id}` - Delete a visit
- `POST /api/v1/visits/{visit_id}/checkin` - Check in to a visit
- `POST /api/v1/visits/{visit_id}/checkout` - Check out from a visit

### Activities
- `GET /api/v1/activities` - List all activities
- `POST /api/v1/activities` - Create a new activity
- `GET /api/v1/activities/{activity_id}` - Get activity details
- `PUT /api/v1/activities/{activity_id}` - Update an activity
- `DELETE /api/v1/activities/{activity_id}` - Delete an activity

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## Data Storage

This application uses in-memory storage for simplicity. Data will be reset when the server restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)