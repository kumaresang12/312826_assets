# Transport Management System API

A FastAPI-based transport management system for managing shipments, carriers, and tracking events.

## Features

- **Shipment Management**: Create, update, track, and manage shipments
- **Carrier Management**: Manage carrier information and ratings
- **Tracking Events**: Real-time tracking with location and event logging
- **Dashboard Analytics**: Business intelligence and reporting
- **In-Memory Storage**: Fast, lightweight data persistence

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Shipments
- `GET /api/v1/shipments` - List shipments with filtering and pagination
- `POST /api/v1/shipments` - Create new shipment
- `GET /api/v1/shipments/{id}` - Get shipment details
- `PUT /api/v1/shipments/{id}` - Update shipment
- `DELETE /api/v1/shipments/{id}` - Delete shipment
- `GET /api/v1/shipments/{id}/tracking` - Get shipment tracking events

### Carriers
- `GET /api/v1/carriers` - List carriers with filtering
- `POST /api/v1/carriers` - Create new carrier
- `GET /api/v1/carriers/{id}` - Get carrier details
- `PUT /api/v1/carriers/{id}` - Update carrier
- `DELETE /api/v1/carriers/{id}` - Delete carrier

### Tracking Events
- `POST /api/v1/tracking-events` - Create tracking event

### Dashboard
- `GET /api/v1/reports/dashboard` - Get dashboard statistics

## Quick Start

### Prerequisites
- Python 3.11+
- pip

### Installation & Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd transport-management-api
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the application**
   ```bash
   python app.py
   ```

4. **Access the API**
   - API: http://localhost:8000/api/v1/
   - Interactive docs: http://localhost:8000/docs
   - OpenAPI spec: http://localhost:8000/openapi.json

### Docker Deployment

1. **Build the image**
   ```bash
   docker build -t transport-management-api .
   ```

2. **Run the container**
   ```bash
   docker run -p 8000:8000 transport-management-api
   ```

## Configuration

The application uses environment variables for configuration:

- `APP_BASE_PATH`: Base path for the API (optional)
- `API_VERSION`: API version (default: v1)
- `HOST`: Server host (default: 0.0.0.0)
- `PORT`: Server port (default: 8000)

Copy `.env.example` to `.env` and modify as needed.

## Data Models

### Shipment
- Unique shipment number (auto-generated)
- Origin and destination addresses
- Pickup and delivery dates
- Weight and volume specifications
- Carrier assignment
- Status tracking (PENDING, IN_TRANSIT, DELIVERED, CANCELLED)
- Commodity and special instructions

### Carrier
- Company information and contacts
- Equipment types and service areas
- Rating and performance metrics
- Active/inactive status

### Tracking Event
- Event type (PICKUP, IN_TRANSIT, DELIVERY, EXCEPTION)
- Location and coordinates
- Timestamp and notes

## Business Logic

- **Shipment Validation**: Pickup date must be before delivery date
- **Carrier Validation**: Only active carriers can be assigned to shipments
- **Status Automation**: Shipment status updates automatically based on tracking events
- **Referential Integrity**: Carrier deletion handles existing shipment relationships
- **Sequential Numbers**: Shipment numbers auto-generate as SHP-0001, SHP-0002, etc.

## Development

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI application setup
├── schemas.py           # Pydantic request/response models
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
├── services/
│   ├── __init__.py
│   └── core.py         # Business logic and data operations
├── database.py         # In-memory data store
└── models.py           # Data model definitions

app.py                  # Application entry point
requirements.txt        # Python dependencies
Dockerfile             # Container image definition
```

### Sample Data

The application automatically seeds sample data on startup:
- 3 carriers with different equipment types and service areas
- 4 shipments in various stages (pending, in-transit, delivered)
- Tracking events for completed shipments

### API Documentation

FastAPI automatically generates interactive API documentation available at `/docs` when running the application.

## License

This project is licensed under the MIT License.