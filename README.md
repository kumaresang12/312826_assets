# Hotel Management System API

Complete hotel management system API for guest management, billing, and payment processing.

## Features

- **Guest Management**: Create, update, and manage hotel guests with personal information and emergency contacts
- **Reservation System**: Handle room reservations, check-ins, and check-outs with confirmation numbers
- **Billing & Invoicing**: Manage billing accounts, charges, and invoice generation
- **Payment Processing**: Process payments through multiple methods with transaction tracking
- **Room Management**: Track room types, availability, and assignments

## Quick Start

### Using Docker

1. **Build and run**:
   ```bash
   docker build -t hotel-management-api .
   docker run -p 8000:8000 hotel-management-api
   ```

2. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

## API Endpoints

### Guest Management
- `GET /api/v1/guests` - List all guests with search and filtering
- `POST /api/v1/guests` - Create a new guest
- `GET /api/v1/guests/{guest_id}` - Get guest details
- `PUT /api/v1/guests/{guest_id}` - Update guest information
- `POST /api/v1/guests/{guest_id}/checkin` - Check in guest
- `POST /api/v1/guests/{guest_id}/checkout` - Check out guest

### Reservations
- `GET /api/v1/reservations` - List all reservations
- `POST /api/v1/reservations` - Create new reservation
- `GET /api/v1/reservations/{reservation_id}` - Get reservation details

### Billing & Invoicing
- `GET /api/v1/billing-accounts` - List billing accounts
- `GET /api/v1/billing-accounts/{account_id}` - Get billing account details
- `GET /api/v1/billing-accounts/{account_id}/charges` - List charges for account
- `POST /api/v1/billing-accounts/{account_id}/charges` - Add charge to account
- `GET /api/v1/invoices` - List invoices
- `POST /api/v1/invoices` - Create invoice
- `GET /api/v1/invoices/{invoice_id}` - Get invoice details
- `POST /api/v1/invoices/{invoice_id}/send` - Send invoice to guest

### Payment Processing
- `GET /api/v1/payments` - List payments
- `POST /api/v1/payments` - Process payment
- `GET /api/v1/payments/{payment_id}` - Get payment details

## Sample Data

The application includes sample data with:
- 3 sample guests with different profiles
- Multiple reservations in various states (reserved, checked-in, checked-out)
- Sample billing accounts with charges and payments
- Complete payment workflow examples

## Data Model

### Guest
- Personal information (name, email, phone)
- Identification details (passport, driver's license, national ID)
- Emergency contact information
- Date of birth and nationality

### Reservation
- Guest association and room assignment
- Check-in/check-out dates and times
- Confirmation numbers and status tracking
- Base rates and total amounts

### Billing Account
- Guest-specific billing with account types
- Credit limits and payment terms
- Current balance calculations
- Account status management

### Charges & Invoices
- Multiple charge types (room, tax, service, incidental, fee)
- Invoice generation from charges
- Payment tracking and status updates
- Automatic balance calculations

## Configuration

Create a `.env` file for environment-specific settings:

```env
# Application Configuration
APP_BASE_PATH=

# Set to 'production' for production environment
ENVIRONMENT=development
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **In-Memory Storage**: Uses Python dictionaries for data persistence during runtime
- **Pydantic**: Data validation and serialization
- **Decimal**: Precise financial calculations
- **UUID**: Unique identifiers for all entities

## Business Logic

- **Email Uniqueness**: Guest emails must be unique across the system
- **Reservation Validation**: Check-out dates must be after check-in dates
- **Billing Integration**: Automatic billing account creation for new guests
- **Charge Calculation**: Room charges and taxes calculated during checkout
- **Payment Processing**: Support for multiple payment methods and gateways
- **Invoice Status**: Automatic status updates based on payments and due dates

The system maintains data consistency through validation rules and automatic balance calculations.