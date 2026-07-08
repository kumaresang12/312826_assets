# TimeCrafter API

API for timezone conversion, meeting planning, and calendar synchronization.

## Features

- **Timezone Conversion**: Convert times between different timezones with history tracking
- **Favorite Timezone Pairs**: Save frequently used timezone combinations
- **Meeting Management**: Schedule and manage meetings across timezones
- **Calendar Integration**: Connect and sync with external calendar providers
- **Timezone Database**: Browse available IANA timezones

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t timecrafter-api .
docker run -p 8000:8000 timecrafter-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API docs**: `http://localhost:8000/docs`
- **API specification**: `http://localhost:8000/openapi.json`

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
APP_BASE_PATH=""        # Optional base path for deployment
DEBUG=false             # Enable debug mode
LOG_LEVEL=info         # Logging level
CORS_ORIGINS="*"       # CORS allowed origins
```

## API Endpoints

### Timezone Conversions
- `POST /api/v1/conversions` - Convert time between timezones
- `GET /api/v1/conversions` - Get conversion history

### Favorite Timezone Pairs
- `GET /api/v1/favorites` - List favorite timezone pairs
- `POST /api/v1/favorites` - Create new favorite
- `PUT /api/v1/favorites/{id}` - Update favorite
- `DELETE /api/v1/favorites/{id}` - Delete favorite

### Meetings
- `GET /api/v1/meetings` - List meetings
- `POST /api/v1/meetings` - Create meeting
- `GET /api/v1/meetings/{id}` - Get meeting details
- `PUT /api/v1/meetings/{id}` - Update meeting
- `DELETE /api/v1/meetings/{id}` - Delete meeting

### Calendars
- `GET /api/v1/calendars` - List connected calendars
- `POST /api/v1/calendars` - Connect new calendar
- `PUT /api/v1/calendars/{id}` - Update calendar settings
- `DELETE /api/v1/calendars/{id}` - Disconnect calendar

### Timezones
- `GET /api/v1/timezones` - Browse available timezones

### Health Check
- `GET /api/v1/health` - Service health status

## Data Storage

This application uses in-memory storage for development and testing. Data will be reset when the application restarts.

## Business Rules

### Favorites
- Maximum 10 favorites per user
- Only one favorite can be marked as primary
- Usage count is incremented when favorites are accessed
- Duplicate timezone pairs are not allowed

### Conversions
- History is limited to the last 100 conversions
- Automatic cleanup of old records
- Timezone validation using IANA database

### Meetings
- End time must be after start time
- Support for up to 50 participants per meeting
- Automatic status management based on scheduling

### Calendars
- Unique provider + external_id combinations
- Sync status tracking
- Color coding support

## License

MIT License