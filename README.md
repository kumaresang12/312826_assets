# Timezone Converter API

Backend API for timezone conversion with IANA timezone support, conversion history, and favorite timezones management.

## Features

- List and search all IANA timezones with filtering by region
- Get detailed timezone information including DST status
- Convert datetimes between timezones with DST handling
- Track conversion history per session
- Manage favorite timezones with custom labels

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
docker build -t timezone-converter-api .

# Run the container
docker run -p 8000:8000 timezone-converter-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Timezones
- `GET /api/v1/timezones` - List all timezones (supports search, region filter, limit)
- `GET /api/v1/timezones/{timezone_id}` - Get timezone details

### Conversions
- `POST /api/v1/conversions` - Convert datetime between timezones
- `GET /api/v1/conversions` - List conversion history for a session
- `GET /api/v1/conversions/{conversion_id}` - Get conversion details
- `DELETE /api/v1/conversions/{conversion_id}` - Delete a conversion
- `DELETE /api/v1/conversions/clear` - Clear all conversions for a session

### Favorites
- `GET /api/v1/favorites` - List favorite timezones for a session
- `POST /api/v1/favorites` - Add a timezone to favorites
- `GET /api/v1/favorites/{favorite_id}` - Get favorite details
- `PUT /api/v1/favorites/{favorite_id}` - Update a favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove a favorite

## Datetime Formats

The API accepts the following datetime formats:
- `YYYY-MM-DD HH:MM` (e.g., `2024-03-15 14:30`)
- `YYYY-MM-DD HH:MM:SS` (e.g., `2024-03-15 14:30:00`)
- `MM/DD/YYYY HH:MM` (e.g., `03/15/2024 14:30`)
- `MM/DD/YYYY HH:MM:SS` (e.g., `03/15/2024 14:30:00`)

## DST Handling

The API handles Daylight Saving Time transitions:
- **Gap (Spring Forward)**: Returns 422 error explaining the time doesn't exist
- **Overlap (Fall Back)**: Requires `dst_resolution` parameter (`earlier` or `later`)

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`