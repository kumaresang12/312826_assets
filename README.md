# Historical Time Calculator API

API for historical time calculations including age, anniversary, and elapsed time calculations with history tracking.

## Features

- **Age Calculation**: Calculate precise age between two dates with years, months, days, hours, and minutes precision
- **Anniversary Calculation**: Find anniversary dates (yearly, monthly, weekly, daily, custom) with milestone tracking
- **Elapsed Time Calculation**: Calculate exact elapsed time with multiple precision levels and alternative formats
- **History Tracking**: Save and retrieve calculation history
- **Saved Dates**: Store important dates for quick access
- **Share Links**: Generate shareable links for calculations

## Setup

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t historical-time-calculator .
```

2. Run the container:
```bash
docker run -p 8000:8000 historical-time-calculator
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Calculations
- `POST /api/v1/calculations/age` - Calculate precise age
- `POST /api/v1/calculations/anniversary` - Calculate anniversary dates
- `POST /api/v1/calculations/elapsed` - Calculate elapsed time

### History
- `GET /api/v1/history` - List calculation history
- `POST /api/v1/history` - Save calculation to history
- `GET /api/v1/history/{id}` - Get specific history entry
- `DELETE /api/v1/history/{id}` - Delete history entry
- `DELETE /api/v1/history` - Clear all history

### Saved Dates
- `GET /api/v1/saved-dates` - List saved dates
- `POST /api/v1/saved-dates` - Create saved date
- `GET /api/v1/saved-dates/{id}` - Get specific saved date
- `PUT /api/v1/saved-dates/{id}` - Update saved date
- `DELETE /api/v1/saved-dates/{id}` - Delete saved date

### Share Links
- `POST /api/v1/share` - Create shareable link
- `GET /api/v1/share/{code}` - Get calculation parameters from share code

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Example Requests

### Calculate Age
```bash
curl -X POST http://localhost:8000/api/v1/calculations/age \
  -H "Content-Type: application/json" \
  -d '{"birth_date": "1990-05-15T00:00:00Z", "include_time": false}'
```

### Calculate Anniversary
```bash
curl -X POST http://localhost:8000/api/v1/calculations/anniversary \
  -H "Content-Type: application/json" \
  -d '{"start_date": "2015-08-22T00:00:00Z", "anniversary_type": "yearly", "milestone_count": 10}'
```

### Calculate Elapsed Time
```bash
curl -X POST http://localhost:8000/api/v1/calculations/elapsed \
  -H "Content-Type: application/json" \
  -d '{"start_date": "2020-01-01T00:00:00Z", "end_date": "2024-12-27T00:00:00Z", "precision": "full"}'