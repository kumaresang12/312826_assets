# Personal Loan Application System API

API for personal loan intake, document validation, credit review, and approval workflow.

## Features

- Loan application management with full lifecycle support
- Document upload and validation
- Credit review workflow with single and dual approval paths
- User management with role-based access
- Notification system
- Configurable business rules
- Dashboard statistics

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
docker build -t loan-application-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-application-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Applications
- `GET /api/v1/applications` - List applications with filters
- `POST /api/v1/applications` - Create new application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete draft application
- `POST /api/v1/applications/{id}/submit` - Submit application for review

### Documents
- `GET /api/v1/applications/{id}/documents` - List application documents
- `POST /api/v1/applications/{id}/documents` - Upload document
- `DELETE /api/v1/documents/{id}` - Delete document

### Reviews
- `GET /api/v1/reviews` - List review worklist
- `GET /api/v1/reviews/{id}` - Get review details
- `PUT /api/v1/reviews/{id}` - Update review
- `POST /api/v1/reviews/{id}/assign` - Assign reviewer
- `POST /api/v1/reviews/{id}/decision` - Submit review decision

### Decisions
- `GET /api/v1/decisions` - List all decisions

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Deactivate user

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications/{id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### Business Rules
- `GET /api/v1/business-rules` - List rules
- `POST /api/v1/business-rules` - Create rule
- `GET /api/v1/business-rules/{id}` - Get rule
- `PUT /api/v1/business-rules/{id}` - Update rule
- `DELETE /api/v1/business-rules/{id}` - Delete rule

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Logic

### Risk Tier Calculation
- Credit Score < 620: Very High Risk
- Credit Score < 670: High Risk
- Credit Score < 720: Medium Risk
- Credit Score >= 720: Low Risk

### Dual Approval Required When
- Credit score < 620
- DTI ratio > 45%
- Loan amount > $50,000

### SLA Timelines
- Urgent: 24 hours
- High: 48 hours
- Medium: 72 hours
- Low: 96 hours

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes