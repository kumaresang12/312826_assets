# Webinar Registration API

Cloud-native webinar registration and management platform built with FastAPI.

## Features

- **Webinar Management**: Create, update, and manage webinars with scheduling and capacity controls
- **Registration System**: Handle attendee registrations with validation and duplicate prevention
- **Multi-language Support**: Support for English, Spanish, French, German, and Japanese
- **Analytics Tracking**: UTM parameter tracking for marketing campaigns
- **Dashboard Statistics**: Real-time stats and recent registrations overview
- **Input Validation**: Email format, phone number (E.164), and business rule validation

## Quick Start

### Using Docker (Recommended)

1. **Build and run the container:**
   ```bash
   docker build -t webinar-api .
   docker run -p 8000:8000 webinar-api
   ```

2. **Access the API:**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the development server:**
   ```bash
   python app.py
   # or
   uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
   ```

## API Endpoints

### Webinars
- `GET /api/v1/webinars` - List webinars with filtering and pagination
- `POST /api/v1/webinars` - Create new webinar
- `GET /api/v1/webinars/{id}` - Get webinar details
- `PUT /api/v1/webinars/{id}` - Update webinar
- `DELETE /api/v1/webinars/{id}` - Delete webinar

### Registrations
- `GET /api/v1/registrations` - List registrations with filtering
- `POST /api/v1/registrations` - Register for webinar
- `GET /api/v1/registrations/{id}` - Get registration details
- `DELETE /api/v1/registrations/{id}` - Cancel registration

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

- **Webinar Scheduling**: Scheduled time must be in the future for new webinars
- **Registration Limits**: Respect max_attendees capacity per webinar
- **Status Transitions**: Draft → Scheduled → Live → Completed (or Cancelled from any state)
- **Duplicate Prevention**: One registration per email per webinar
- **Closed Registration**: Cannot register for completed or cancelled webinars

## Data Models

### Webinar
- **Status**: draft, scheduled, live, completed, cancelled
- **Duration**: 15-480 minutes
- **Capacity**: 1-10,000 attendees (optional limit)
- **Automatic**: Registration count calculation

### Registration
- **Validation**: Email format and E.164 phone numbers
- **Tracking**: IP address, user agent, UTM parameters
- **Languages**: en, es, fr, de, ja
- **Audit Trail**: Creation timestamp with automatic capture

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Application base path (for reverse proxy deployments)
APP_BASE_PATH=""

# Development settings
DEBUG=false
LOG_LEVEL=INFO
```

## Sample Data

The application includes realistic sample data:
- 4 webinars across different statuses and time periods
- 5 registrations demonstrating various scenarios
- International attendees with multiple languages
- UTM tracking examples from different marketing channels

## Development

### Project Structure
```
src/
├── main.py           # FastAPI application and static file serving
├── schemas.py        # Pydantic models for request/response validation
├── database.py       # In-memory store singleton
├── models.py         # Entity collection keys
├── routes/
│   └── api.py        # API route handlers
└── services/
    └── core.py       # Business logic and CRUD operations
```

### Key Features
- **In-memory Storage**: No external database required
- **Automatic Validation**: Pydantic v2 request/response validation
- **CORS Enabled**: Ready for frontend integration
- **Static File Serving**: Serves React/Vue SPA applications
- **Health Checks**: Built-in health monitoring endpoint

### Testing the API

Use the interactive documentation at `/docs` or test with curl:

```bash
# Create a webinar
curl -X POST "http://localhost:8000/api/v1/webinars" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Webinar",
    "description": "A test webinar",
    "scheduled_at": "2024-12-25T10:00:00Z",
    "duration_minutes": 60,
    "status": "scheduled"
  }'

# Register for the webinar
curl -X POST "http://localhost:8000/api/v1/registrations" \
  -H "Content-Type: application/json" \
  -d '{
    "webinar_id": "your-webinar-id",
    "email": "test@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "language": "en"
  }'
```

## Production Deployment

The application is containerized and ready for cloud deployment:

- **Docker**: Single-container deployment with Python 3.11
- **Scaling**: Stateless design supports horizontal scaling
- **Monitoring**: Built-in health checks and request logging
- **Security**: Input validation, CORS configuration, and rate limiting ready