# Travel Request Management API

Enterprise travel request processing and automation system built with FastAPI.

## Features

- **Travel Request Management**: Create, update, submit and track travel requests
- **Approval Workflow**: Multi-step approval process with due dates and priorities
- **Booking Management**: Flight, hotel, and car rental booking tracking
- **Dashboard Analytics**: Real-time statistics and activity monitoring
- **RESTful API**: Complete OpenAPI 3.0 specification compliance

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t travel-request-api .
docker run -p 8000:8000 travel-request-api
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

- **Interactive Docs**: http://localhost:8000/docs (Swagger UI)
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Travel Requests
- `GET /api/v1/travel-requests` - List travel requests with filtering and pagination
- `POST /api/v1/travel-requests` - Create new travel request
- `GET /api/v1/travel-requests/{id}` - Get travel request details
- `PUT /api/v1/travel-requests/{id}` - Update travel request
- `DELETE /api/v1/travel-requests/{id}` - Delete draft travel request
- `POST /api/v1/travel-requests/{id}/submit` - Submit request for approval

### Approvals
- `GET /api/v1/approvals` - List pending approvals with filtering
- `GET /api/v1/approvals/{id}` - Get approval details
- `POST /api/v1/approvals/{id}/approve` - Approve travel request
- `POST /api/v1/approvals/{id}/reject` - Reject travel request

### Bookings
- `GET /api/v1/bookings` - List travel bookings with filtering
- `GET /api/v1/bookings/{id}` - Get booking details
- `POST /api/v1/bookings/{id}/cancel` - Cancel booking

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics and recent activity

## Data Model

### Travel Request Statuses
- `draft` - Initial state, can be edited/deleted
- `pending` - Submitted for approval
- `approved` - Approved and ready for booking
- `rejected` - Denied approval
- `booked` - Has confirmed bookings

### Approval Workflow
- Automatic approval creation when request is submitted
- Multiple approvers supported per request
- Priority levels: low, medium, high, urgent
- Due date tracking for overdue approvals

### Booking Types
- Flight bookings with airline and confirmation details
- Hotel bookings with room and stay information
- Car rental bookings with pickup/return details

## Sample Data

The application includes sample data for testing:
- 4 travel requests (various statuses and departments)
- Approval records for submitted requests
- Sample flight and hotel bookings
- Realistic traveler and business scenarios

## Configuration

Environment variables can be set in `.env` file:

```bash
# Application base path for reverse proxy deployments
APP_BASE_PATH=""
```

## Architecture

- **Framework**: FastAPI with Pydantic v2 validation
- **Storage**: In-memory dictionary (for demo purposes)
- **Authentication**: None (add middleware for production)
- **Documentation**: Auto-generated OpenAPI/Swagger docs

## Development

The application uses a clean architecture with:
- `src/main.py` - FastAPI application setup and static file serving
- `src/routes/api.py` - HTTP route handlers
- `src/services/core.py` - Business logic and data operations
- `src/schemas.py` - Pydantic models for validation
- `src/database.py` - In-memory storage abstraction

## Production Considerations

For production deployment, consider:
- Replace in-memory storage with persistent database
- Add authentication and authorization
- Implement proper logging and monitoring
- Add rate limiting and security middleware
- Configure CORS for specific origins
- Add data backup and recovery procedures

## License

MIT License - see LICENSE file for details