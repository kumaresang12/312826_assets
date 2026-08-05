# Software Installation Request System API

API for managing software installation requests with multi-level approval workflows.

## Features

- **User Management**: Create, update, delete users with role-based access control
- **Request Management**: Submit, track, and cancel software installation requests
- **Multi-Level Approval Workflow**: L1 and L2 approval process based on configurable rules
- **Audit Trail**: Full audit capabilities for compliance and tracking
- **Approval Rules**: Configurable rules based on software category and cost thresholds

## User Roles

- **REQUESTER**: Can submit and cancel their own requests
- **APPROVER_L1**: Can approve/reject requests at Level 1
- **APPROVER_L2**: Can approve/reject requests at Level 2
- **AUDITOR**: Can view all requests and approval history
- **ADMIN**: Full system access including user and rule management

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
4. API documentation available at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t software-request-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 software-request-api
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout

### Users
- `GET /api/v1/users` - List all users
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Requests
- `GET /api/v1/requests` - List requests
- `POST /api/v1/requests` - Submit new request
- `GET /api/v1/requests/{id}` - Get request details
- `PUT /api/v1/requests/{id}/cancel` - Cancel pending request

### Approvals
- `GET /api/v1/approvals/pending` - List pending approvals
- `POST /api/v1/approvals/{request_id}/approve` - Approve request
- `POST /api/v1/approvals/{request_id}/reject` - Reject request

### Audit
- `GET /api/v1/audit/requests` - List all requests for audit
- `GET /api/v1/audit/requests/{id}` - Get request with full history

### Approval Rules
- `GET /api/v1/approval-rules` - List approval rules
- `POST /api/v1/approval-rules` - Create approval rule
- `GET /api/v1/approval-rules/{id}` - Get approval rule
- `PUT /api/v1/approval-rules/{id}` - Update approval rule
- `DELETE /api/v1/approval-rules/{id}` - Delete approval rule

### Health
- `GET /api/v1/health` - Health check endpoint

## Sample Users

The system comes pre-seeded with the following users:

| Username | Password | Role |
|----------|----------|------|
| admin | Admin@123 | ADMIN |
| john.smith | John@123 | REQUESTER |
| jane.doe | Jane@123 | APPROVER_L1 |
| mike.johnson | Mike@123 | APPROVER_L2 |
| sarah.wilson | Sarah@123 | AUDITOR |

## Approval Workflow

1. User submits a software installation request
2. System determines required approval levels based on category and cost
3. Request goes to PENDING_L1 status
4. L1 Approver reviews and approves/rejects
5. If L2 approval required, request moves to PENDING_L2
6. L2 Approver reviews and approves/rejects
7. Final status: APPROVED or REJECTED

## Environment Variables

- `APP_BASE_PATH` - Base path for API routes (default: empty)