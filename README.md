# Transport Management System API

A FastAPI-based transport management system for handling bookings, dispatching, fleet operations, and billing.

## Features

- **Booking Management**: Create, update, and track transportation bookings
- **Driver Management**: Manage driver profiles, availability, and assignments
- **Fleet Management**: Track vehicles, maintenance, and assignments
- **Assignment System**: Dispatch drivers to bookings with real-time tracking
- **Dashboard Analytics**: Monitor key performance metrics and statistics
- **Geographic Search**: Find drivers within specified radius

## Quick Start

### Using Docker

```bash
# Build and run the container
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

## API Documentation

Once running, visit:
- API Documentation: http://localhost:8000/docs
- Alternative API Docs: http://localhost:8000/redoc
- Health Check: http://localhost:8000/api/v1/health

## Core Entities

### Bookings
- Customer information and contact details
- Pickup and dropoff locations with coordinates
- Vehicle type requirements and scheduling
- Fare calculation based on distance and surge pricing
- Status tracking through booking lifecycle

### Drivers
- Profile management with license verification
- Real-time location tracking
- Availability status and rating system
- Vehicle assignment and trip history

### Vehicles
- Fleet inventory with specifications
- Maintenance tracking and status management
- Capacity and vehicle type categorization
- Driver assignment relationships

### Assignments
- Driver-to-booking dispatch system
- Estimated vs actual pickup/dropoff times
- Duration tracking and completion status
- Assignment lifecycle management

## Business Logic

### Fare Calculation
- Base fare: $5.00
- Per-km rates vary by vehicle type:
  - Car: $2.00/km
  - Van: $3.00/km  
  - Truck: $4.00/km
  - Motorcycle: $1.50/km
- Surge pricing (1.5x) during peak hours (6-9 AM, 5-8 PM)

### Distance Calculation
Uses Haversine formula for accurate distance calculation between pickup and dropoff coordinates.

### Status Workflows

**Booking Status Flow:**
pending → confirmed → in_progress → completed/cancelled

**Assignment Status Flow:**
pending → accepted → in_progress → completed/cancelled

**Driver Status:**
- active/inactive (employment status)
- available/busy/offline (availability status)

## API Endpoints

### Bookings
- `GET /api/v1/bookings` - List bookings with filtering
- `POST /api/v1/bookings` - Create new booking
- `GET /api/v1/bookings/{id}` - Get booking details
- `PUT /api/v1/bookings/{id}` - Update booking
- `DELETE /api/v1/bookings/{id}` - Cancel booking

### Drivers
- `GET /api/v1/drivers` - List drivers with location search
- `POST /api/v1/drivers` - Create new driver
- `GET /api/v1/drivers/{id}` - Get driver details
- `PUT /api/v1/drivers/{id}` - Update driver
- `DELETE /api/v1/drivers/{id}` - Deactivate driver

### Vehicles
- `GET /api/v1/vehicles` - List vehicles with filtering
- `POST /api/v1/vehicles` - Add new vehicle
- `GET /api/v1/vehicles/{id}` - Get vehicle details
- `PUT /api/v1/vehicles/{id}` - Update vehicle
- `DELETE /api/v1/vehicles/{id}` - Remove vehicle

### Assignments
- `GET /api/v1/assignments` - List assignments
- `POST /api/v1/assignments` - Create new assignment
- `GET /api/v1/assignments/{id}` - Get assignment details
- `PUT /api/v1/assignments/{id}` - Update assignment
- `DELETE /api/v1/assignments/{id}` - Cancel assignment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get analytics and KPIs

## Configuration

Create a `.env` file based on `.env.example`:

```bash
APP_BASE_PATH=""  # Optional path prefix for deployment
DEBUG=false
```

## Development

The application uses an in-memory data store that's populated with sample data on startup. This makes it perfect for development and testing without requiring external databases.

Sample data includes:
- 3 vehicles (car, van, truck)
- 3 drivers with different availability statuses
- 3 bookings with various requirements
- 2 active assignments

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development
- **Geographic Calculations**: Haversine formula for distance calculations
- **Business Logic**: Comprehensive fare calculation and status management