# Hotel Management System API

A complete hotel guest check-in/check-out system with staff and self-service workflows built with FastAPI.

## Features

- **Guest Management**: Create, update, and manage guest profiles with VIP status and preferences
- **Room Management**: Manage hotel rooms with different types, amenities, and availability status  
- **Reservation System**: Complete booking workflow with date validation and capacity checking
- **Check-in/Check-out**: Staff-assisted check-in and check-out processes with notes and final charges
- **Search & Filtering**: Advanced filtering by status, dates, room types, and guest information
- **In-Memory Storage**: Fast, lightweight data persistence for development and testing

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t hotel-management-api .
docker run -p 8000:8000 hotel-management-api
```

### Using Python

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: `http://localhost:8000/docs`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Guests
- `GET /api/v1/guests` - List guests with search and filtering
- `POST /api/v1/guests` - Create new guest
- `GET /api/v1/guests/{id}` - Get guest details
- `PUT /api/v1/guests/{id}` - Update guest
- `DELETE /api/v1/guests/{id}` - Delete guest

### Rooms  
- `GET /api/v1/rooms` - List rooms with filtering by status/type/floor
- `POST /api/v1/rooms` - Create new room
- `GET /api/v1/rooms/{id}` - Get room details
- `PUT /api/v1/rooms/{id}` - Update room

### Reservations
- `GET /api/v1/reservations` - List reservations with filtering
- `POST /api/v1/reservations` - Create new reservation
- `GET /api/v1/reservations/{id}` - Get reservation details
- `PUT /api/v1/reservations/{id}` - Update reservation
- `DELETE /api/v1/reservations/{id}` - Cancel reservation
- `POST /api/v1/reservations/{id}/check-in` - Check in guest
- `POST /api/v1/reservations/{id}/check-out` - Check out guest

## Sample Data

The application includes sample data for testing:
- 4 sample guests with different profiles and VIP status
- 5 hotel rooms of different types (single, double, suite, deluxe)
- 3 sample reservations with different date ranges

## Business Rules

- **Email Uniqueness**: Each guest must have a unique email address
- **Room Availability**: Prevents double-booking by checking date overlaps
- **Capacity Validation**: Total guests cannot exceed room capacity
- **Status Transitions**: Reservations follow confirmed → checked_in → checked_out lifecycle
- **Cascading Updates**: Check-in sets room to 'occupied', check-out sets to 'available'

## Architecture

- **FastAPI Framework**: Modern, fast web framework with automatic API documentation
- **Pydantic Models**: Request/response validation and serialization
- **In-Memory Storage**: Simple dict-based persistence for development
- **Modular Design**: Separate layers for routes, services, and data models

## Development

The application follows a clean architecture with:
- `src/routes/` - API route handlers
- `src/services/` - Business logic and data operations  
- `src/schemas.py` - Request/response models
- `src/database.py` - In-memory data store
- `src/models.py` - Data model definitions

## Environment Variables

- `APP_BASE_PATH` - Base path for API routes (default: empty)
- `DEBUG` - Enable debug mode (default: false)
- `LOG_LEVEL` - Logging level (default: info)

## License

MIT License