# Global Time Converter API

API for managing team timezone locations and admin operations for a mobile-first time converter application.

## Features

- **Team Locations Management**: CRUD operations for team timezone locations
- **Timezone Validation**: Validates IANA timezone identifiers
- **Bulk Import**: Import locations from CSV or JSON format
- **Admin Authentication**: Password-protected admin operations with session management
- **Rate Limiting**: Protection against brute-force login attempts
- **Audit Logging**: Track all admin actions with timestamps and IP addresses

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t global-time-converter .

# Run the container
docker run -p 8000:8000 global-time-converter
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Locations
- `GET /api/v1/locations` - List all locations (with search, sort, filter)
- `POST /api/v1/locations` - Create a new location (admin only)
- `GET /api/v1/locations/{id}` - Get a specific location
- `PUT /api/v1/locations/{id}` - Update a location (admin only)
- `DELETE /api/v1/locations/{id}` - Delete a location (admin only)
- `POST /api/v1/locations/bulk-import` - Bulk import locations (admin only)
- `POST /api/v1/locations/validate-import` - Validate import data (admin only)

### Timezones
- `GET /api/v1/timezones` - List valid IANA timezones

### Admin
- `POST /api/v1/admin/login` - Admin login
- `POST /api/v1/admin/logout` - Admin logout
- `GET /api/v1/admin/session` - Check session status
- `GET /api/v1/admin/audit-logs` - View audit trail (admin only)

## Authentication

Admin endpoints require authentication. Use the login endpoint with password `admin123`:

```bash
curl -X POST http://localhost:8000/api/v1/admin/login \
  -H "Content-Type: application/json" \
  -d '{"password": "admin123"}'
```

The session token is returned as an HttpOnly cookie and automatically included in subsequent requests.

## Sample Data

The API comes pre-loaded with 5 sample team locations:
- New York (HQ)
- London (EMEA Office)
- Tokyo (APAC Office)
- Sydney (Australia Office)
- Berlin (Engineering)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` (empty) |

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`