# Loan Management Platform API

A FastAPI-based customer portal for loan applications, document management, and payment tracking.

## Features

- **Loan Applications**: Create, update, and track loan applications with comprehensive workflow management
- **Document Management**: Upload, verify, and manage loan-related documents
- **Payment Processing**: Handle EMI payments, processing fees, and other loan-related payments
- **Credit Checks**: Integration with Equifax for credit verification
- **EMI Calculator**: Calculate monthly installments based on loan parameters

## API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t loan-platform .
docker run -p 8000:8000 loan-platform
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at http://localhost:8000

## API Endpoints

### Applications
- `GET /api/v1/applications` - List loan applications with filtering and pagination
- `POST /api/v1/applications` - Create new loan application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `POST /api/v1/applications/{id}/credit-check` - Initiate credit check
- `POST /api/v1/applications/{id}/calculate-emi` - Calculate EMI

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `DELETE /api/v1/documents/{id}` - Delete document

### Payments
- `GET /api/v1/payments` - List payments with filtering
- `POST /api/v1/payments` - Create payment
- `GET /api/v1/payments/{id}` - Get payment details
- `POST /api/v1/payments/{id}/process` - Process payment via Stripe

## Application Workflow

1. **Draft**: Initial application creation
2. **Submitted**: Application submitted for review
3. **Document Review**: Document verification in progress
4. **Credit Check**: Equifax credit verification
5. **Underwriting**: Risk assessment and approval decision
6. **Approved/Rejected**: Final decision
7. **Agreement Signing**: Legal documentation
8. **Disbursed**: Loan amount disbursed
9. **Active/Repayment**: Loan is active with ongoing payments
10. **Closed**: Loan fully repaid

## Data Models

### Application
- Personal information (name, DOB, contact details)
- Employment details (type, employer, income)
- Financial information (expenses, existing loans, bank details)
- Loan parameters (amount, tenure, purpose)

### Document
- Application reference
- Document type (identity, income, address, bank statement, etc.)
- File metadata and S3 storage reference
- Verification status and notes

### Payment
- Application reference
- Payment type (EMI, prepayment, processing fee, late fee)
- Amount and due date
- Processing status and transaction details

## Environment Variables

Copy `.env.example` to `.env` and configure:

- `APP_BASE_PATH`: Base path for API (optional)
- `STRIPE_SECRET_KEY`: Stripe API key for payment processing
- `AWS_S3_BUCKET`: S3 bucket for document storage
- `EQUIFAX_API_KEY`: Equifax API credentials

## Loan Types

- **Personal**: Unsecured personal loans
- **Home**: Home purchase/construction loans
- **Auto**: Vehicle financing
- **Business**: Business expansion loans

## Payment Methods

- Credit/Debit Cards
- Net Banking
- UPI

## Security Features

- Input validation with Pydantic
- File size and type restrictions
- CORS configuration
- Error handling and logging

## Sample Data

The application includes seed data with:
- 4 sample loan applications across different types
- Various application statuses
- Sample documents and payments
- Realistic Indian financial data

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application
├── database.py          # In-memory data store
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Running Tests
```bash
# Install test dependencies
pip install pytest httpx

# Run tests
pytest
```

## Production Deployment

1. Set production environment variables
2. Configure proper logging
3. Set up monitoring and health checks
4. Use production WSGI server (already configured with uvicorn)
5. Configure load balancing and SSL termination

## License

MIT License