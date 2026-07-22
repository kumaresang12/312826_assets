# Loan Portal API

Customer portal for loan applications, payments, and account management built with FastAPI.

## Features

- **Customer Management**: Registration, profile management, and account status tracking
- **Loan Applications**: Submit and track loan applications for Personal, Home, Auto, and SME loans
- **Loan Management**: View active loans, EMI schedules, and loan details
- **Payment Processing**: Record payments, view payment history, and download receipts
- **Document Management**: Upload and manage loan application documents
- **Dashboard**: View key statistics and metrics
- **Authentication**: User login and token refresh functionality

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh access token

### Customers
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer information

### Loan Applications
- `GET /api/v1/loan-applications` - List loan applications
- `POST /api/v1/loan-applications` - Submit new loan application
- `GET /api/v1/loan-applications/{id}` - Get application details
- `PUT /api/v1/loan-applications/{id}` - Update application status

### Loans
- `GET /api/v1/loans` - List active loans
- `GET /api/v1/loans/{id}` - Get loan details
- `GET /api/v1/loans/{id}/emi-schedule` - Get EMI payment schedule

### Payments
- `GET /api/v1/payments` - List payment history
- `POST /api/v1/payments` - Record a payment
- `GET /api/v1/payments/{id}` - Get payment details
- `GET /api/v1/payments/{id}/receipt` - Download payment receipt

### Documents
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document metadata
- `GET /api/v1/documents/{id}/download` - Download document
- `DELETE /api/v1/documents/{id}` - Delete document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Quick Start

### Using Docker

1. **Build and run the container:**
   ```bash
   docker build -t loan-portal-api .
   docker run -p 8000:8000 loan-portal-api
   ```

2. **Access the API:**
   - API: http://localhost:8000/api/v1/
   - Documentation: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the API:**
   - API: http://localhost:8000/api/v1/
   - Documentation: http://localhost:8000/docs

## Sample Data

The application comes with pre-seeded sample data:

### Sample Customers
- **John Doe**: john.doe@example.com (Personal loan application)
- **Jane Smith**: jane.smith@example.com (Home loan - approved and disbursed)
- **Raj Patel**: raj.patel@example.com (Auto loan - approved and disbursed)

### Sample Login Credentials
- Email: Any of the customer emails above
- Password: `password123`

### Loan Types Supported
- **PERSONAL**: ₹50K - ₹10L, 12-24% interest
- **HOME**: ₹5L - ₹5Cr, 8-12% interest  
- **AUTO**: ₹1L - ₹50L, 10-18% interest
- **SME**: ₹1L - ₹1Cr, 14-20% interest

## Architecture

- **Backend Framework**: FastAPI with Pydantic v2 for data validation
- **Data Storage**: In-memory dictionary store (no external database required)
- **Authentication**: Simple token-based authentication with refresh tokens
- **File Handling**: Mock document upload/download (simulated S3-style storage)
- **API Documentation**: Auto-generated OpenAPI/Swagger documentation

## Configuration

Set environment variables in `.env` file:

```env
APP_BASE_PATH=          # Optional base path for API routes
API_PREFIX=api/v1       # API version prefix
CORS_ORIGINS=*          # CORS allowed origins
```

## Business Rules

- **Account Security**: Account locked for 30 minutes after 5 failed login attempts
- **Age Verification**: Customers must be at least 18 years old
- **Loan Limits**: Each loan type has specific amount and tenure limits
- **EMI Calculation**: Standard EMI formula with compound interest
- **Payment Allocation**: Payments applied first to interest, then principal
- **Document Requirements**: Vary by loan type (Identity + Income + type-specific docs)

## Development Notes

- Uses in-memory storage - data resets on application restart
- All monetary amounts handled with Decimal for precision
- Comprehensive input validation with Pydantic schemas
- RESTful API design following OpenAPI 3.0.3 specification
- Modular architecture with clear separation of concerns

## API Documentation

Complete API documentation is available at `/docs` when running the application, including:
- Interactive API explorer
- Request/response schemas
- Authentication requirements
- Error response formats