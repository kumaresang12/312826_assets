# Customer Registration Management API

A FastAPI application for managing customer registration, email verification, notifications, and audit logging workflows.

## Features

- **Customer Management**: Registration, profile updates, account status management
- **Email Verification**: Token-based email verification with resend capability
- **Notifications**: Email notifications via SMTP, SendGrid, and Mailchimp channels
- **Audit Logging**: Comprehensive audit trail for compliance and monitoring
- **Risk Scoring**: Automated risk assessment during registration
- **GDPR/CCPA Compliance**: Built-in consent management and privacy controls

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t customer-registration-api .
docker run -p 8000:8000 customer-registration-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## Key Endpoints

### Customer Management
- `POST /api/v1/customers` - Register new customer
- `GET /api/v1/customers` - List customers with filtering
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer profile
- `DELETE /api/v1/customers/{id}` - Delete customer (soft delete)

### Email Verification
- `POST /api/v1/verify-email` - Verify email with token
- `POST /api/v1/resend-verification` - Resend verification email

### Notifications
- `GET /api/v1/notifications` - List notification history
- `POST /api/v1/notifications/{id}/retry` - Retry failed notifications

### Audit Logs
- `GET /api/v1/audit-logs` - View audit trail with filtering

## Data Model

### Customer
- Registration with email/password authentication
- Profile information (name, phone)
- Account status (pending, active, suspended, deleted)
- Email verification status and timestamps
- Risk scoring and fraud detection flags
- GDPR/CCPA consent tracking
- Registration source and metadata

### Notifications
- Multi-channel email delivery (SMTP, SendGrid, Mailchimp)
- Verification, welcome, and marketing email types
- Retry logic with exponential backoff
- Delivery status tracking

### Audit Logs
- Complete activity trail for compliance
- IP address and user agent capture
- Structured metadata for detailed analysis
- Retention policies and data governance

## Security Features

- **Password Security**: bcrypt hashing with 12 rounds
- **Email Verification**: SHA-256 hashed tokens with 24-hour expiry
- **Risk Assessment**: Automated scoring based on email domain and registration patterns
- **Rate Limiting**: Protection against abuse (5 registrations/hour per IP)
- **Audit Trail**: Comprehensive logging for security monitoring

## Configuration

Environment variables can be set in `.env` file:

```bash
# Application Configuration
APP_BASE_PATH=           # Base path for API routes (optional)
DEBUG=false             # Enable debug mode
```

## Development

### Sample Data

The application includes realistic sample data:
- 4 sample customers with different verification states
- Various notification types and delivery statuses
- Audit log entries showing typical customer activities

### In-Memory Storage

This implementation uses in-memory dictionary storage for simplicity. In production, you would typically use:
- PostgreSQL or MySQL for relational data
- Redis for caching and rate limiting
- External email services for delivery
- Logging infrastructure for audit trails

## Production Considerations

- **Database**: Replace in-memory storage with persistent database
- **Email Delivery**: Integrate with actual SMTP/API services
- **Rate Limiting**: Implement Redis-based rate limiting
- **Monitoring**: Add application performance monitoring
- **Security**: Implement proper authentication and authorization
- **Compliance**: Ensure data retention and privacy policies

## License

This project is for demonstration purposes.