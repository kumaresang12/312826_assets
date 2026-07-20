# Hostel Management System API

A comprehensive REST API for managing hostel operations including rooms, bookings, payments, and reporting.

## Features

- **Room Management**: Create, update, and manage hostel rooms with different types and amenities
- **Booking System**: Handle guest reservations with check-in/check-out functionality
- **Payment Processing**: Track payments and process refunds
- **Reporting**: Generate occupancy and revenue reports
- **Real-time Status Updates**: Monitor room availability and booking status

## Quick Start

### Using Docker

```bash
docker build -t hostel-management .
docker run -p 8000:8000 hostel-management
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

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Key Endpoints

### Health Check
- `GET /api/health` - Service health status

### Room Management
- `GET /api/v1/properties/{property_id}/rooms` - List rooms with filters
- `POST /api/v1/properties/{property_id}/rooms` - Create new room
- `GET /api/v1/rooms/{room_id}` - Get room details
- `PUT /api/v1/rooms/{room_id}` - Update room
- `PATCH /api/v1/rooms/{room_id}/status` - Update room status

### Booking Management
- `GET /api/v1/bookings` - List bookings with filters
- `POST /api/v1/bookings` - Create new booking
- `GET /api/v1/bookings/{booking_id}` - Get booking details
- `PUT /api/v1/bookings/{booking_id}` - Update booking
- `POST /api/v1/bookings/{booking_id}/check-in` - Check in guest
- `POST /api/v1/bookings/{booking_id}/check-out` - Check out guest
- `POST /api/v1/bookings/{booking_id}/cancel` - Cancel booking

### Payment Management
- `GET /api/v1/bookings/{booking_id}/payments` - List booking payments
- `POST /api/v1/bookings/{booking_id}/payments` - Create payment
- `POST /api/v1/payments/{payment_id}/refund` - Process refund

### Reporting
- `GET /api/v1/properties/{property_id}/reports/occupancy` - Occupancy report
- `GET /api/v1/properties/{property_id}/reports/revenue` - Revenue report

## Data Model

### Room
- Support for private, shared, and dormitory room types
- Configurable amenities and capacity
- Real-time status tracking (available, occupied, dirty, maintenance, blocked)

### Booking
- Complete guest information management
- Automatic pricing calculation based on room rates and stay duration
- Status workflow: confirmed → checked_in → checked_out
- Cancellation support with reason tracking

### Payment
- Multiple payment methods (cash, card, bank transfer, e-wallet)
- Automatic balance calculation
- Refund processing capabilities

### Reporting
- Occupancy rates with daily breakdown
- Revenue analytics including ADR and RevPAR
- Date range filtering for historical analysis

## Sample Data

The application includes sample data for testing:
- 2 properties: "Downtown Backpackers Hostel" and "Seaside Youth Hostel"
- 5 rooms with different types and amenities
- Sample bookings and payments for demonstration

## Environment Configuration

Copy `.env.example` to `.env` and configure:

```bash
# Application base path (for reverse proxy deployments)
APP_BASE_PATH=

# Development mode
DEBUG=true
```

## Architecture

- **FastAPI**: Modern, fast web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-memory Storage**: Simple dict-based storage for development and testing
- **Modular Design**: Clean separation of routes, services, and data models

## Development

The application uses an in-memory data store that's perfect for development and testing. All data is automatically seeded on startup and persists for the lifetime of the application process.

For production deployments, the modular architecture makes it easy to replace the in-memory store with a proper database backend.