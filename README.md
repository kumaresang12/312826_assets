# Leave Management API

A FastAPI-based employee leave request management system with approval workflow, balance management, and notifications.

## Features

- Employee management
- Leave request submission and approval workflow  
- Leave balance tracking and management
- Multiple leave types (Annual, Sick, Personal)
- Notification system for request status updates
- Dashboard statistics and analytics

## Quick Start

### Using Docker

1. **Build and run**:
   ```bash
   docker build -t leave-management-api .
   docker run -p 8000:8000 leave-management-api
   ```

2. **Access the application**:
   - API: http://localhost:8000/api/v1/
   - Health check: http://localhost:8000/api/health
   - Interactive docs: http://localhost:8000/docs

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

## API Endpoints

### Health Check
- `GET /api/health` - Service health status

### Employees  
- `GET /api/v1/employees` - List employees with search and pagination
- `GET /api/v1/employees/{id}` - Get employee details

### Leave Requests
- `GET /api/v1/leave-requests` - List leave requests with filters
- `POST /api/v1/leave-requests` - Create new leave request
- `GET /api/v1/leave-requests/{id}` - Get leave request details
- `PUT /api/v1/leave-requests/{id}` - Update leave request (draft only)
- `POST /api/v1/leave-requests/{id}/approve` - Approve leave request  
- `POST /api/v1/leave-requests/{id}/reject` - Reject leave request

### Leave Balances
- `GET /api/v1/leave-balances` - Get leave balances
- `PUT /api/v1/leave-balances/{id}` - Update leave balance (HR only)

### Leave Types
- `GET /api/v1/leave-types` - Get available leave types

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Notifications
- `GET /api/v1/notifications` - Get notifications with filters
- `POST /api/v1/notifications/{id}/mark-read` - Mark notification as read

## Data Storage

This implementation uses an in-memory dictionary for data storage. Data will be reset when the application restarts. The system includes seed data with:

- 3 sample employees (John Smith, Sarah Johnson, Mike Davis)
- 3 leave types (Annual, Sick, Personal)  
- Leave balances for all employees
- Sample organizational hierarchy

## Leave Request Workflow

1. **DRAFT** - Initial creation, can be edited
2. **SUBMITTED** - Submitted for approval, read-only
3. **MANAGER_REVIEW** - Under manager review
4. **APPROVED** - Approved by manager
5. **DENIED** - Rejected by manager
6. **ESCALATED** - Escalated to higher approval

## Business Rules

- Leave requests can only be edited in DRAFT status
- Business days calculation excludes weekends  
- Half-day requests subtract 0.5 from total days
- Leave balances show real-time used/pending/available days
- Notifications are auto-created for status changes
- Employee hierarchy supports manager assignments

## Environment Variables

Create a `.env` file (optional):
```
APP_BASE_PATH=""
```

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-memory storage** - Dictionary-based data persistence
- **Modular design** - Separated routes, services, and schemas
- **Docker ready** - Production deployment container