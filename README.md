# Health Claims Management System API

Cloud-native platform for health and medical claims processing with policyholder management, multi-stage claim workflows, and payment tracking.

## Features

- **Policyholder Management**: Create, update, and manage policyholders with coverage details
- **Claims Processing**: Multi-stage workflow for claim submission, review, and approval
- **Payment Tracking**: Track payments for approved claims
- **Eligibility Verification**: Verify policyholder eligibility and coverage status
- **Dashboard Statistics**: Real-time metrics and analytics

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

4. Access the API at http://localhost:8000

### Using Docker

1. Build the image:
   ```bash
   docker build -t health-claims-api .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 health-claims-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Policyholders
- `GET /api/v1/policyholders` - List all policyholders
- `POST /api/v1/policyholders` - Create a new policyholder
- `GET /api/v1/policyholders/{id}` - Get policyholder by ID
- `PUT /api/v1/policyholders/{id}` - Update a policyholder
- `DELETE /api/v1/policyholders/{id}` - Delete a policyholder
- `POST /api/v1/policyholders/{id}/verify-eligibility` - Verify eligibility

### Claims
- `GET /api/v1/claims` - List all claims
- `POST /api/v1/claims` - Submit a new claim
- `GET /api/v1/claims/{id}` - Get claim by ID
- `PUT /api/v1/claims/{id}` - Update a claim
- `DELETE /api/v1/claims/{id}` - Delete a claim
- `POST /api/v1/claims/{id}/advance-workflow` - Advance workflow stage

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Create a new payment
- `GET /api/v1/payments/{id}` - Get payment by ID
- `PUT /api/v1/payments/{id}` - Update a payment
- `POST /api/v1/payments/{id}/process` - Process a payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-claims` - Get recent claims
- `GET /api/v1/dashboard/pending-approvals` - Get pending approvals

## API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Data Model

### Policyholder
- Unique member ID (auto-generated)
- Personal information (name, DOB, contact)
- Coverage details (type, dates, deductible, out-of-pocket max)
- Status tracking (active, inactive, suspended)

### Claim
- Unique claim number (auto-generated)
- Service details (date, type, diagnosis, procedure)
- Provider information
- Workflow tracking (status, stage, priority)
- Approval levels (L1, L2, medical_reviewer)

### Payment
- Unique payment reference (auto-generated)
- Amount and payment method
- Payee information
- Status tracking (pending, processing, completed, failed, refunded)

## Workflow Stages

Claims progress through the following stages:
1. **Intake** - Initial submission
2. **Eligibility** - Coverage verification
3. **Medical Review** - Clinical review
4. **Approval** - Authorization decision
5. **Payment** - Payment processing
6. **Closed** - Completed

## Priority Levels

- **Standard**: Claims under $50,000
- **Complex**: Claims $50,000 - $250,000
- **High Risk**: Claims over $250,000