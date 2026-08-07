# Rejection Email Automation Service

API for automating decision-based rejection emails with template management, exception handling, and approval workflows.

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t rejection-email-automation .
```

2. Run the container:
```bash
docker run -p 8000:8000 rejection-email-automation
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Candidates
- `GET /api/v1/candidates` - List candidates with filtering and pagination
- `POST /api/v1/candidates` - Create a new candidate
- `GET /api/v1/candidates/{id}` - Get candidate by ID
- `PUT /api/v1/candidates/{id}` - Update a candidate
- `DELETE /api/v1/candidates/{id}` - Delete a candidate

### Email Templates
- `GET /api/v1/email-templates` - List templates with filtering
- `POST /api/v1/email-templates` - Create a new template
- `GET /api/v1/email-templates/{id}` - Get template by ID
- `PUT /api/v1/email-templates/{id}` - Update a template
- `DELETE /api/v1/email-templates/{id}` - Archive a template

### Rejection Emails
- `GET /api/v1/rejection-emails` - List rejection emails with filtering
- `POST /api/v1/rejection-emails` - Create a new rejection email
- `GET /api/v1/rejection-emails/{id}` - Get rejection email by ID
- `PUT /api/v1/rejection-emails/{id}` - Update a rejection email
- `DELETE /api/v1/rejection-emails/{id}` - Delete a rejection email
- `POST /api/v1/rejection-emails/{id}/approve` - Approve for sending
- `POST /api/v1/rejection-emails/{id}/reject` - Reject the email
- `POST /api/v1/rejection-emails/{id}/send` - Send the approved email

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs with filtering
- `GET /api/v1/audit-logs/{id}` - Get audit log by ID

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

## Business Logic

### Exception Types
- `EX-01`: Internal candidate (requires manual review)
- `EX-02`: Referral candidate (requires manual review)
- `EX-03`: Candidate with legal hold (requires manual review)
- `EX-08`: Executive candidate (requires manual review)

### Decision Trigger Points & SLA
- `DT-01`, `DT-02`: 24 hours SLA
- `DT-03`, `DT-04`: 48 hours SLA
- `DT-05`, `DT-06`, `DT-07`: 5 days SLA

### Status Workflow
1. `pending` - Initial state for standard rejections
2. `in_review` - Requires manual approval (exceptions detected)
3. `approved` - Ready to send
4. `rejected` - Email will not be sent
5. `sent` - Successfully sent
6. `failed` - Send failed

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes