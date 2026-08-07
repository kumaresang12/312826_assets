# Mortgage Workflow API

Mobile-first mortgage application workflow system with document processing, credit decisioning, and approval workflows.

## Features

- **Application Management**: Create, update, submit, and track mortgage applications
- **Document Processing**: Upload and validate documents with OCR simulation
- **Task Workflow**: Role-based task assignment and completion tracking
- **Credit Decisioning**: Automated decision classification based on DTI, credit score, and loan amount
- **Dashboard Statistics**: Real-time metrics for application pipeline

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
docker build -t mortgage-workflow-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 mortgage-workflow-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications (with filters)
- `POST /api/v1/applications` - Create new application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application
- `POST /api/v1/applications/{id}/submit` - Submit for review
- `POST /api/v1/applications/{id}/decision` - Record underwriter decision

### Documents
- `GET /api/v1/documents` - List documents (with filters)
- `POST /api/v1/documents` - Upload document metadata
- `GET /api/v1/documents/{id}` - Get document by ID
- `PUT /api/v1/documents/{id}` - Update document
- `DELETE /api/v1/documents/{id}` - Delete document
- `POST /api/v1/documents/{id}/validate` - Trigger OCR validation

### Tasks
- `GET /api/v1/tasks` - List tasks (with filters)
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update task
- `POST /api/v1/tasks/{id}/complete` - Mark task complete

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

### Decision Classification
- **Auto-Approved**: DTI ≤40%, credit score ≥740, loan ≤$750K
- **Conditional**: DTI 40-43%
- **Manual Underwriting**: DTI 43-45%
- **Committee Required**: DTI >45%, loan >$1M, or credit <620

### Application Workflow
1. Draft → Submit (requires documents, income, debt)
2. Submitted → Under Review / Documents Pending
3. Decision: Approved / Conditionally Approved / Denied / Committee Review

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | "" |

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`