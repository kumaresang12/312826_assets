# Customer Onboarding API

Web onboarding application with dual OTP verification, customer ID generation, and welcome messaging.

## Features

- Multi-step onboarding flow with progress tracking
- Dual OTP verification (email and SMS)
- Configurable customer ID generation (sequential or alphanumeric)
- Welcome message delivery on completion
- Customer profile management with search and filtering
- Configurable system settings

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t customer-onboarding-api .

# Run the container
docker run -p 8000:8000 customer-onboarding-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Onboarding
- `POST /api/v1/onboarding/start` - Start new onboarding session
- `GET /api/v1/onboarding/{session_id}` - Get session details
- `PUT /api/v1/onboarding/{session_id}` - Update session with form data
- `POST /api/v1/onboarding/{session_id}/send-email-otp` - Send email OTP
- `POST /api/v1/onboarding/{session_id}/verify-email-otp` - Verify email OTP
- `POST /api/v1/onboarding/{session_id}/send-sms-otp` - Send SMS OTP
- `POST /api/v1/onboarding/{session_id}/verify-sms-otp` - Verify SMS OTP
- `POST /api/v1/onboarding/{session_id}/complete` - Complete onboarding

### Customers
- `GET /api/v1/customers` - List customers with filtering and pagination
- `GET /api/v1/customers/{customer_id}` - Get customer details
- `PUT /api/v1/customers/{customer_id}` - Update customer
- `DELETE /api/v1/customers/{customer_id}` - Delete customer
- `POST /api/v1/customers/{customer_id}/resend-welcome` - Resend welcome messages

### Settings
- `GET /api/v1/settings` - Get system settings
- `PUT /api/v1/settings` - Update system settings

### Reference Data
- `GET /api/v1/countries` - List available countries

## Onboarding Flow

1. **Start Session** - Create a new onboarding session
2. **Personal Info (Step 1)** - Provide first name, last name, date of birth
3. **Contact Details (Step 2)** - Provide email and mobile number
4. **Address (Step 3)** - Provide address details
5. **Email Verification (Step 4)** - Verify email via OTP
6. **SMS Verification** - Verify mobile via OTP
7. **Complete** - Finalize onboarding and create customer profile

## Configuration

System settings can be modified via the `/api/v1/settings` endpoint:

| Setting | Default | Description |
|---------|---------|-------------|
| `id_generation_method` | sequential | Customer ID generation method |
| `id_prefix` | CUS | Prefix for alphanumeric IDs |
| `otp_expiry_minutes` | 10 | OTP validity duration |
| `otp_max_attempts` | 3 | Max OTP verification attempts |
| `otp_resend_cooldown_seconds` | 60 | Cooldown between OTP resends |
| `max_resends` | 2 | Maximum OTP resends per session |
| `account_lock_duration_minutes` | 30 | Lock duration after max failed attempts |

## Sample Data

The application comes pre-seeded with:
- 4 sample customer profiles
- 15 countries for dropdown selection
- Default system settings

## Notes

- OTPs are printed to console in debug mode for testing
- Session expires 30 minutes after creation
- All data is stored in-memory (resets on restart)