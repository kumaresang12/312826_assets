# Personal Loan Platform API

Personal loan application, approval, and management system built with FastAPI.

## Features

- **Loan Applications**: Create, update, and submit loan applications
- **Application Processing**: Automated credit scoring and approval workflow
- **Loan Management**: Track active loans, payments, and balances
- **Document Upload**: Support for KYC and income documents
- **Payment Processing**: Manual payment recording with EMI calculations

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t personal-loan-platform .
docker run -p 8000:8000 personal-loan-platform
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

- **Interactive Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Loan Applications
- `GET /api/v1/loan-applications` - List applications with filtering and pagination
- `POST /api/v1/loan-applications` - Create new application
- `GET /api/v1/loan-applications/{id}` - Get application details
- `PUT /api/v1/loan-applications/{id}` - Update application (DRAFT status only)
- `POST /api/v1/loan-applications/{id}/submit` - Submit for processing

### Loans
- `GET /api/v1/loans` - List active loans with filtering
- `GET /api/v1/loans/{id}` - Get loan details
- `GET /api/v1/loans/{id}/payments` - Get payment history
- `POST /api/v1/loans/{id}/payments` - Record manual payment

### Documents
- `POST /api/v1/documents` - Upload document (multipart/form-data)
- `GET /api/v1/documents/{id}` - Download document

## Business Logic

### Application Workflow
1. **DRAFT**: Initial creation, can be updated
2. **SUBMITTED**: Under review, triggers credit scoring
3. **APPROVED/REJECTED**: Based on credit score (>=750 auto-approve, <650 auto-reject)
4. **DISBURSED**: Loan created and funds released
5. **ACTIVE/CLOSED**: Loan lifecycle management

### Credit Scoring
- Base score: 650
- Income factor: +100 (>₹1L), +50 (>₹50K), -50 (<₹25K)
- Employment: +30 (Salaried), +10 (Business)
- Experience: +20 (>5 years), +10 (>2 years)
- Random variation: ±50 points

### Payment Processing
- EMI calculation using standard formula
- Principal/interest split based on outstanding balance
- Auto-update loan status when fully paid
- Next due date calculation (30-day cycle)

## Data Storage

This application uses **in-memory storage** for demonstration purposes. Data is not persisted between restarts.

### Sample Data
The application includes seed data with 4 sample loan applications:
- 2 submitted and processed (1 with payment history)
- 2 remaining in draft status

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: URL prefix for deployment (default: empty)
- `HOST`: Server host (default: 0.0.0.0)
- `PORT`: Server port (default: 8000)

## Production Considerations

For production deployment:
1. Replace in-memory storage with PostgreSQL/MongoDB
2. Implement file storage (AWS S3, local filesystem)
3. Add authentication and authorization
4. Implement proper credit bureau integration
5. Add comprehensive logging and monitoring
6. Set up automated EMI processing
7. Implement SMS/email notifications

## License

MIT License