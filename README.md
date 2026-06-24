# Texdvfdbdf Student Onboarding System API

API for student onboarding with fee processing, Canvas LMS integration, and portal access.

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

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

Build and run using Docker:

```bash
docker build -t student-onboarding-api .
docker run -p 8000:8000 student-onboarding-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get a student by ID
- `PUT /api/v1/students/{student_id}` - Update a student
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Cohorts
- `GET /api/v1/cohorts` - List all cohorts
- `POST /api/v1/cohorts` - Create a new cohort
- `GET /api/v1/cohorts/{cohort_id}` - Get a cohort by ID
- `PUT /api/v1/cohorts/{cohort_id}` - Update a cohort
- `DELETE /api/v1/cohorts/{cohort_id}` - Delete a cohort

### Fees
- `GET /api/v1/fees` - List all fees
- `POST /api/v1/fees` - Create a new fee
- `GET /api/v1/fees/{fee_id}` - Get a fee by ID
- `PUT /api/v1/fees/{fee_id}` - Update a fee
- `DELETE /api/v1/fees/{fee_id}` - Delete a fee

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Record a new payment
- `GET /api/v1/payments/{payment_id}` - Get a payment by ID

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This application uses an in-memory data store. All data will be reset when the application restarts. Sample data is seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)