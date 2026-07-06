# Customer Registration API

SMS OTP customer registration system with automated welcome messaging

## Features

- **Customer Management**: Complete CRUD operations for customer registration and profile management
- **SMS OTP Verification**: Secure phone number verification with 6-digit OTP codes
- **Status Management**: Track customer verification status (pending, verified, suspended)
- **Dashboard Analytics**: Real-time statistics and registration metrics
- **Settings Configuration**: Configurable OTP timeouts, attempt limits, and welcome message settings
- **Sequential Customer IDs**: Auto-generated customer identifiers (CUS00001, CUS00002, etc.)

## Quick Start

### Development Setup

1. **Clone and install dependencies**:
```bash
git clone <repository-url>
cd customer-registration-api
pip install -r requirements.txt
```

2. **Start the development server**:
```bash
python app.py
```

3. **Access the application**:
- API: http://localhost:8000/api/v1
- Health Check: http://localhost:8000/api/v1/health
- API Documentation: http://localhost:8000/docs

### Docker Deployment

```bash
docker build -t customer-registration-api .
docker run -p 8000:8000 customer-registration-api
```

## API Endpoints

### Customer Management
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Create new customer registration
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer profile
- `PATCH /api/v1/customers/{id}/status` - Update customer status

### OTP Verification
- `POST /api/v1/otp/send` - Send OTP to customer phone
- `POST /api/v1/otp/verify` - Verify OTP code
- `POST /api/v1/otp/resend` - Resend OTP with cooldown

### Analytics & Settings
- `GET /api/v1/dashboard/stats` - Get registration statistics
- `GET /api/v1/settings` - Get application settings
- `PUT /api/v1/settings` - Update OTP and welcome message settings

## Sample Data

The application starts with 4 pre-loaded sample customers:

1. **John Smith** (Verified) - john.smith@email.com, +12025551234
2. **Sarah Johnson** (Pending) - sarah.johnson@email.com, +12025555678
3. **Michael Brown** (Pending) - michael.brown@email.com, +12025559012
4. **Emily Davis** (Pending) - emily.davis@email.com, +12025553456

## Business Logic

### Password Requirements
- Minimum 12 characters
- Must include: uppercase, lowercase, number, special character
- Hashed using PBKDF2 with salt

### Phone Number Format
- E.164 international format required (+1234567890)
- Unique constraint across all customers

### OTP Security
- 6-digit codes with SHA-256 hashing
- Timing-safe comparison prevents timing attacks
- Configurable expiry (default: 10 minutes)
- Rate limiting with cooldown periods

### Customer Status Flow
- `pending` → `verified` (via OTP verification)
- Any status → `suspended` (admin action)
- Verification triggers welcome email/SMS

## Configuration

Settings can be updated via the `/api/v1/settings` endpoint:

- `otp_expiry_minutes`: OTP code validity (1-60 minutes)
- `otp_max_attempts`: Maximum verification attempts (1-10)
- `otp_resend_cooldown_seconds`: Resend delay (10-300 seconds)  
- `otp_max_resends`: Maximum resend count (1-10)
- `welcome_email_enabled`: Send welcome emails
- `welcome_sms_enabled`: Send welcome SMS
- `crm_integration_enabled`: Enable CRM sync

## Development Notes

- **In-Memory Storage**: Uses Python dictionaries for data persistence
- **No External Dependencies**: No database, Redis, or external services required
- **Production Ready**: Includes proper error handling, validation, and security measures
- **API-First Design**: Complete OpenAPI 3.0 specification compliance

## Environment Variables

Create `.env` file for configuration:

```bash
APP_BASE_PATH=""  # Optional URL prefix for deployment
DEBUG=false       # Enable debug mode
```

## Architecture

- **FastAPI**: High-performance async web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Store**: Thread-safe dict-based persistence
- **Modular Design**: Separated routes, services, and schemas
- **Docker Ready**: Multi-stage build with Python 3.11 slim base