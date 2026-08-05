# Student Onboarding Application API

API for student onboarding with intake, validation, duplicate detection, eligibility screening, and review queue management.

## Features

- **Application Management**: Create, update, submit, and manage student applications
- **Duplicate Detection**: Automatic detection of potential duplicate applications using SSN, DOB, and name matching
- **Eligibility Screening**: Automated screening based on GPA, transfer credits, and other criteria
- **Review Queue**: Manage applications requiring manual review with SLA tracking
- **Transfer Credits**: Track and validate transfer credits from previous institutions
- **Dashboard Statistics**: Real-time statistics and metrics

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t student-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications with filtering and pagination
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application (draft only)
- `POST /api/v1/applications/{id}/submit` - Submit application for processing
- `GET /api/v1/applications/{id}/eligibility` - Get eligibility screening results

### Review Queue
- `GET /api/v1/review-queue` - List applications in review queue
- `GET /api/v1/review-queue/{id}` - Get review item by ID
- `PUT /api/v1/review-queue/{id}` - Update a review item
- `POST /api/v1/review-queue/{id}/resolve` - Resolve a review item with decision

### Transfer Credits
- `GET /api/v1/transfer-credits` - List transfer credits
- `POST /api/v1/transfer-credits` - Add transfer credit to an application
- `GET /api/v1/transfer-credits/{id}` - Get transfer credit by ID
- `PUT /api/v1/transfer-credits/{id}` - Update a transfer credit
- `DELETE /api/v1/transfer-credits/{id}` - Delete a transfer credit

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data persists only for the lifetime of the process. Sample data is automatically seeded on startup.

## Application Statuses

- `draft` - Initial state, can be edited
- `submitted` - Application submitted for processing
- `under_review` - Application flagged for manual review
- `approved` - Application approved
- `rejected` - Application rejected
- `withdrawn` - Application withdrawn or merged

## Eligibility Rules

- **EL-001**: Minimum GPA of 2.0 required
- **EL-002**: Maximum 60 transfer credits
- **EL-003**: Previous institution accreditation check
- **EL-004**: Enrollment gap check (< 5 years)
- **EL-005**: Complete transcript verification
- **EL-006**: Credit conflict detection
- **EL-007**: Disciplinary record check

## Review Hold Reasons

- `duplicate_detected` - Potential duplicate application found
- `eligibility_conflict` - Failed or warning on eligibility screening
- `credit_dispute` - Transfer credit issues
- `missing_information` - Required information missing