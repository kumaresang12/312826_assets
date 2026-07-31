# Time Zone Conversion API

RESTful API for time zone conversions with OAuth 2.0 authentication, rate limiting, and comprehensive timezone support.

## Features

- **Client Management**: Register and manage API clients with different tiers (free, standard, premium)
- **Time Zone Conversion**: Convert datetimes between IANA time zones
- **Batch Conversion**: Convert up to 100 datetimes in a single request
- **Timezone Information**: List all available timezones with current offset and DST status
- **Current Time**: Get current time in any timezone
- **Audit Logging**: Track all API usage and authentication events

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

3. Access the API at `http://localhost:8000/api/v1`

### Docker

1. Build the image:
```bash
docker build -t timezone-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 timezone-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client details
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client
- `POST /api/v1/clients/{client_id}/regenerate-secret` - Regenerate client secret

### Time Zone Conversion
- `POST /api/v1/convert` - Convert a datetime between timezones
- `POST /api/v1/convert/batch` - Batch convert multiple datetimes

### Timezones
- `GET /api/v1/timezones` - List all available timezones
- `GET /api/v1/timezones/{tz_name}` - Get timezone details
- `GET /api/v1/current?timezone={tz_name}` - Get current time in timezone

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs
- `GET /api/v1/audit-logs/{log_id}` - Get audit log details

## Rate Limits

| Tier | Rate Limit (per hour) |
|------|----------------------|
| Free | 1,000 |
| Standard | 10,000 |
| Premium | 100,000 |

## Example Usage

### Convert Timezone
```bash
curl -X POST http://localhost:8000/api/v1/convert \
  -H "Content-Type: application/json" \
  -d '{
    "datetime": "2024-01-15T10:30:00",
    "source_timezone": "America/New_York",
    "target_timezone": "Europe/London"
  }'
```

### Get Current Time
```bash
curl "http://localhost:8000/api/v1/current?timezone=Asia/Tokyo"
```

### Create Client
```bash
curl -X POST http://localhost:8000/api/v1/clients \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Application",
    "tier": "standard",
    "contact_email": "dev@example.com"
  }'
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## License

MIT