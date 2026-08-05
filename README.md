# Partner Onboarding Service API

Enterprise customer onboarding API with partner management, customer onboarding, and webhook configuration.

## Features

- **Partner Management**: Create, update, and manage partner organizations
- **Customer Onboarding**: Full onboarding flow with verification status tracking
- **Webhook Configuration**: Configure webhooks for real-time event notifications
- **Dashboard Statistics**: Aggregated metrics and insights

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t partner-onboarding-service .
```

2. Run the container:
```bash
docker run -p 8000:8000 partner-onboarding-service
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Partners
- `GET /api/v1/partners` - List all partners
- `POST /api/v1/partners` - Create a new partner
- `GET /api/v1/partners/{partner_id}` - Get partner by ID
- `PUT /api/v1/partners/{partner_id}` - Update partner
- `DELETE /api/v1/partners/{partner_id}` - Delete partner

### Customers
- `GET /api/v1/customers` - List all customers
- `POST /api/v1/customers/onboard` - Onboard a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer by ID
- `PUT /api/v1/customers/{customer_id}` - Update customer
- `DELETE /api/v1/customers/{customer_id}` - Delete customer (GDPR erasure)

### Webhooks
- `GET /api/v1/webhooks` - List webhook configurations
- `POST /api/v1/webhooks` - Create webhook configuration
- `GET /api/v1/webhooks/{webhook_id}` - Get webhook by ID
- `PUT /api/v1/webhooks/{webhook_id}` - Update webhook
- `DELETE /api/v1/webhooks/{webhook_id}` - Delete webhook
- `POST /api/v1/webhooks/{webhook_id}/test` - Test webhook

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This service uses an in-memory data store. Data is seeded automatically on startup with sample partners, customers, and webhooks for demonstration purposes.

**Note**: Data will be lost when the service restarts.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes (for reverse proxy) | `` |