# AutoParts Request Platform API

API for mechanic portal and company dashboard for auto parts requests.

## Features

- **Vehicle Catalog**: Search and filter vehicles by make, model, and year
- **Parts Search**: Search parts by OEM number with fuzzy matching and category filtering
- **Request Management**: Create and track parts requests with status workflow
- **Quote System**: Company quotes with pricing and delivery information
- **Analytics Dashboard**: Real-time metrics and trends
- **Image Uploads**: Support for part images and documentation

## Quick Start

### Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t autoparts-api .

# Run the container
docker run -p 8000:8000 autoparts-api
```

## API Documentation

Once running, visit:
- **Interactive API docs**: `http://localhost:8000/docs`
- **ReDoc documentation**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/health` - Service health check

### Vehicles
- `GET /api/v1/vehicles` - Get vehicle catalog with filtering

### Parts
- `GET /api/v1/parts/search` - Search parts by OEM number and category

### Requests
- `GET /api/v1/requests` - List parts requests with filtering
- `POST /api/v1/requests` - Create new parts request
- `GET /api/v1/requests/{id}` - Get request details
- `PUT /api/v1/requests/{id}` - Update request

### Quotes
- `GET /api/v1/quotes` - List quotes with filtering
- `POST /api/v1/quotes` - Create new quote
- `GET /api/v1/quotes/{id}` - Get quote details
- `PUT /api/v1/quotes/{id}` - Update quote

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard metrics and trends

### File Uploads
- `POST /api/v1/uploads/images` - Upload part images

## Data Models

### Request Status Flow
- `pending` → `quoted` → `approved` → `fulfilled`
- Can be `cancelled` from any state

### Quote Status Flow
- `draft` → `sent` → `accepted`/`rejected`/`expired`

### Urgency Levels
- `normal` - Standard processing
- `urgent` - Priority handling
- `critical` - Emergency response

## Configuration

The application can be configured via environment variables:

- `APP_BASE_PATH` - Base path for the API (default: "")

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-memory storage** - Simple dict-based persistence
- **Uvicorn** - ASGI server for production

## Development Notes

- All data is stored in-memory and will be lost when the server restarts
- The application includes seed data for testing and development
- File uploads are mocked - in production, integrate with S3 or similar storage
- Authentication and authorization are not implemented - add as needed