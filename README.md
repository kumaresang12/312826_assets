# EVA Student Profile Registration API

API for EVA organization student profile registration and management.

## Features

- Submit new student profile registrations
- List all student profiles with search, filtering, sorting, and pagination
- Get individual student profile details
- Update existing student profiles
- Delete student profiles
- View registration statistics

## Quick Start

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

3. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:

```bash
docker build -t eva-student-registration .
docker run -p 8000:8000 eva-student-registration
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check |
| POST | `/api/v1/submit` | Submit a new student profile |
| GET | `/api/v1/student-profiles` | List all student profiles |
| GET | `/api/v1/student-profiles/stats` | Get registration statistics |
| GET | `/api/v1/student-profiles/{id}` | Get a student profile by ID |
| PUT | `/api/v1/student-profiles/{id}` | Update a student profile |
| DELETE | `/api/v1/student-profiles/{id}` | Delete a student profile |

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Query Parameters for List Endpoint

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search by full name or email |
| city | string | Filter by city (exact match) |
| state_province | string | Filter by state/province (exact match) |
| sort_by | string | Sort field: full_name, email, city, submitted_at |
| order | string | Sort order: asc, desc |
| page | integer | Page number (default: 1) |
| page_size | integer | Items per page (default: 20, max: 100) |

## Sample Request

```bash
curl -X POST http://localhost:8000/api/v1/submit \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "John Doe",
    "email": "john.doe@example.com",
    "phone": "+1-555-000-0000",
    "date_of_birth": "2000-01-15",
    "street_address": "123 Main Street",
    "city": "New York",
    "state_province": "New York",
    "postal_code": "10001"
  }'