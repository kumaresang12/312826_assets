# Personal Loan Application Platform API

API for personal loan application processing with document validation, credit review, and approval workflows.

## Features

- **Application Management**: Create, update, submit, and track loan applications
- **Document Handling**: Upload and validate supporting documents
- **Review Workflow**: Multi-tier approval process with reviewer assignment
- **Notifications**: Real-time notification system for applicants and reviewers
- **Dashboard**: Comprehensive statistics and analytics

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

3. Access the API:
- API Base URL: http://localhost:8000/api/v1
- Interactive Docs: http://localhost:8000/docs
- OpenAPI Schema: http://localhost:8000/openapi.json

### Docker

1. Build the image:
```bash
docker build -t loan-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications (with filtering)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application
- `POST /api/v1/applications/{id}/submit` - Submit for review

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{id}` - Get document details
- `DELETE /api/v1/documents/{id}` - Delete a document
- `POST /api/v1/documents/{id}/validate` - Trigger validation

### Reviews
- `GET /api/v1/reviews` - List all reviews (worklist)
- `POST /api/v1/reviews` - Create a review task
- `GET /api/v1/reviews/{id}` - Get review details
- `PUT /api/v1/reviews/{id}` - Update review with decision
- `POST /api/v1/reviews/{id}/assign` - Assign to reviewer

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Create a notification
- `POST /api/v1/notifications/{id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Risk Tiers

Applications are automatically categorized based on risk score:
- **auto_approve** (≤25): Low risk, eligible for auto-approval
- **single_review** (26-50): Medium risk, requires one approval
- **dual_approval** (51-75): Higher risk, requires two approvals
- **auto_reject** (>75): High risk, automatically rejected

## Application Status Flow

```
draft → submitted → under_review → approved/rejected/info_requested
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for reverse proxy | (empty) |

## Data Storage

This application uses in-memory storage. Data persists only during the application lifetime.