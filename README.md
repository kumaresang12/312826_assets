# Customer Registration API

A FastAPI application for customer registration with SMS OTP verification, profile management, and GDPR compliance.

## Features

- **SMS OTP Verification**: Secure phone number verification with 6-digit OTP codes
- **Customer Registration**: Complete customer profile creation with validation
- **Profile Management**: Update customer information and status
- **GDPR Compliance**: Consent management, data export, and right to erasure
- **Audit Logging**: Complete audit trail for all customer data operations
- **Email Verification**: Email verification workflow with tokens

## API Endpoints

### Authentication
- `POST /api/v1/auth/send-otp` - Send SMS OTP to phone number
- `POST /api/v1/auth/verify-otp` - Verify SMS OTP code

### Customer Management  
- `POST /api/v1/customers` - Create new customer profile
- `GET /api/v1/customers` - List customers with filtering and pagination
- `GET /api/v1/customers/{id}` - Get customer by ID
- `PUT /api/v1/customers/{id}` - Update customer profile
- `DELETE /api/v1/customers/{id}` - Delete customer (GDPR erasure)
- `GET /api/v1/customers/{id}/export` - Export customer data (JSON/CSV)
- `POST /api/v1/customers/{id}/verify-email` - Verify customer email

### GDPR Compliance
- `GET /api/v1/gdpr/consents` - List consent records
- `PUT /api/v1/gdpr/consents/{id}` - Update consent status

### Audit Trail
- `GET /api/v1/audit/logs` - List audit log entries

### Health Check
- `GET /api/health` - Service health status

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the application**:
   - API: http://localhost:8000
   - Interactive API docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/health

### Docker Deployment

1. **Build the image**:
   ```bash
   docker build -t customer-registration-api .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8000:8000 customer-registration-api
   ```

## Configuration

Environment variables can be configured in `.env` file:

- `APP_BASE_PATH`: Base path for API routes (default: empty)

## Data Model

The application uses in-memory storage with the following entities:

- **Customer**: User profiles with personal and business information
- **OtpSession**: SMS OTP verification sessions with rate limiting
- **GdprConsent**: Consent records for GDPR compliance
- **AuditLog**: Complete audit trail of all operations
- **VerificationToken**: Email and phone verification tokens

## Sample Data

The application seeds sample data on startup including:
- 3 demo customer profiles
- Sample GDPR consent records
- Audit log entries

## Business Rules

### Registration Process
1. Customer requests OTP via phone number
2. System sends 6-digit SMS code (5-minute expiry, 3 attempts max)
3. Customer verifies OTP and receives verification token
4. Customer completes registration form with verification token
5. System validates required consents and password strength
6. Customer account created in "pending" status
7. Email verification sent, account activated upon verification

### GDPR Compliance
- **Consent Management**: Track granular consent for different data processing purposes
- **Right to Portability**: Export customer data in JSON or CSV format
- **Right to Erasure**: Complete data deletion including cascaded records
- **Audit Trail**: Log all access and modifications to personal data

### Security Features
- Password strength validation (12+ chars, uppercase, number, special character)
- Age verification (18+ years required)
- Rate limiting on OTP requests (30-second cooldown)
- Phone number verification required before registration
- Email uniqueness validation

## Error Handling

The API returns structured error responses with:
- HTTP status codes (400, 404, 422, etc.)
- Error type classification
- Human-readable error messages
- Additional details when applicable

## Development Notes

- Uses in-memory storage for demo purposes
- In production, integrate with real SMS service (Twilio)
- Email notifications are logged to console
- JWT tokens simulated for email verification
- Audit logging captures all PII access patterns