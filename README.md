# Employee Onboarding API

API for managing employee onboarding workflows including document tracking, equipment requests, and orientation tasks.

## Features

- **Worker Management**: Create, update, and track onboarding workers
- **Document Tracking**: Manage required documents with due dates and expiry tracking
- **Equipment Requests**: Handle IT equipment provisioning workflow
- **Orientation Tasks**: Schedule and track orientation activities
- **Dashboard**: View statistics and alerts for HR administrators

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

### Using Docker

1. Build the image:
```bash
docker build -t employee-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 employee-onboarding-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Workers
- `GET /api/v1/workers` - List all workers with filtering and pagination
- `POST /api/v1/workers` - Create a new worker profile
- `GET /api/v1/workers/{worker_id}` - Get worker by ID
- `PUT /api/v1/workers/{worker_id}` - Update worker profile
- `DELETE /api/v1/workers/{worker_id}` - Delete worker profile
- `GET /api/v1/workers/{worker_id}/progress` - Get onboarding progress summary

### Documents
- `GET /api/v1/documents` - List all documents with filtering
- `POST /api/v1/documents` - Create a new document checklist item
- `GET /api/v1/documents/{document_id}` - Get document by ID
- `PUT /api/v1/documents/{document_id}` - Update document
- `DELETE /api/v1/documents/{document_id}` - Delete document

### Equipment Requests
- `GET /api/v1/equipment-requests` - List all equipment requests
- `POST /api/v1/equipment-requests` - Create a new equipment request
- `GET /api/v1/equipment-requests/{request_id}` - Get request by ID
- `PUT /api/v1/equipment-requests/{request_id}` - Update request
- `DELETE /api/v1/equipment-requests/{request_id}` - Delete request

### Orientation Tasks
- `GET /api/v1/orientation-tasks` - List all orientation tasks
- `POST /api/v1/orientation-tasks` - Create a new task
- `GET /api/v1/orientation-tasks/{task_id}` - Get task by ID
- `PUT /api/v1/orientation-tasks/{task_id}` - Update task
- `DELETE /api/v1/orientation-tasks/{task_id}` - Delete task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get HR dashboard statistics
- `GET /api/v1/dashboard/alerts` - Get active alerts

### Health Check
- `GET /api/v1/health` - Service health check

## Worker Types
- FTE (Full-Time Employee)
- Contractor
- Temporary
- Intern

## Worker Status
- Not Started
- In Progress
- At Risk (has overdue items)
- Blocked (manual override)
- Complete

## Document Status
- Pending
- Uploaded
- Verified
- Rejected
- Expired

## Equipment Status
- Pending
- Ordered
- Shipped
- Delivered
- Cancelled

## Orientation Task Status
- Scheduled
- Completed
- Missed
- Cancelled