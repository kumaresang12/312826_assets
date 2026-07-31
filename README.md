# Transport Management System API

API for managing bookings, dispatch, trips, and drivers in a transport management system.

## Features

- **Customer Management**: Create, read, update, delete customers
- **Driver Management**: Manage drivers, track locations, update status
- **Vehicle Management**: Register and manage fleet vehicles
- **Booking Management**: Create and manage transport bookings
- **Trip Management**: Track trip status, milestones, and proof of delivery
- **Dispatch System**: Auto-assign drivers to bookings based on scoring algorithm
- **Rating System**: Customers can rate completed trips
- **Dashboard**: View aggregated statistics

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
docker build -t transport-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 transport-management-api
```

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List customers
- `POST /api/v1/customers` - Create customer
- `GET /api/v1/customers/{id}` - Get customer
- `PUT /api/v1/customers/{id}` - Update customer
- `DELETE /api/v1/customers/{id}` - Delete customer

### Drivers
- `GET /api/v1/drivers` - List drivers
- `POST /api/v1/drivers` - Create driver
- `GET /api/v1/drivers/{id}` - Get driver
- `PUT /api/v1/drivers/{id}` - Update driver
- `DELETE /api/v1/drivers/{id}` - Delete driver
- `PUT /api/v1/drivers/{id}/location` - Update driver location

### Vehicles
- `GET /api/v1/vehicles` - List vehicles
- `POST /api/v1/vehicles` - Create vehicle
- `GET /api/v1/vehicles/{id}` - Get vehicle
- `PUT /api/v1/vehicles/{id}` - Update vehicle
- `DELETE /api/v1/vehicles/{id}` - Delete vehicle

### Bookings
- `GET /api/v1/bookings` - List bookings
- `POST /api/v1/bookings` - Create booking
- `GET /api/v1/bookings/{id}` - Get booking
- `PUT /api/v1/bookings/{id}` - Update booking
- `DELETE /api/v1/bookings/{id}` - Cancel booking
- `GET /api/v1/bookings/{id}/estimate-fare` - Get fare estimate

### Trips
- `GET /api/v1/trips` - List trips
- `GET /api/v1/trips/{id}` - Get trip
- `PUT /api/v1/trips/{id}/status` - Update trip status
- `POST /api/v1/trips/{id}/proof-of-delivery` - Upload proof of delivery
- `POST /api/v1/trips/{id}/reassign` - Reassign trip to another driver

### Dispatch
- `POST /api/v1/dispatch/auto-assign` - Auto-assign driver to booking
- `GET /api/v1/dispatch/available-drivers` - List available drivers with scores

### Ratings
- `GET /api/v1/ratings` - List ratings
- `POST /api/v1/ratings` - Create rating

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Dispatch Algorithm

The auto-assign feature uses a weighted scoring algorithm:
- **Proximity Score (40%)**: Based on distance from pickup location
- **Utilization Score (30%)**: Based on trips completed today
- **Rating Score (20%)**: Based on driver's average rating
- **Acceptance Score (10%)**: Based on driver's acceptance rate

Eligible drivers must:
- Have status `available` or `on_duty`
- Have rating >= 3.5
- Have a vehicle assigned matching the booking's vehicle type

## Data Storage

This application uses in-memory storage. Data persists only while the application is running. Restarting the application resets all data and re-seeds sample data.

## Sample Data

On startup, the application seeds:
- 4 customers
- 4 vehicles (sedan, SUV, van, truck)
- 4 drivers (2 available, 2 on duty)
- 3 confirmed bookings ready for dispatch