# Lead Management & CRM Automation API

API for lead capture, priority-based routing, follow-up task management, and CRM automation.

## Features

- **Lead Management**: Create, update, and manage sales leads with automatic priority scoring
- **Priority-Based Routing**: Automatic assignment of leads to sales reps based on priority and workload
- **Follow-up Tasks**: Automated task creation and management for lead follow-ups
- **Sales Rep Management**: Manage sales representatives with workload tracking
- **Dashboard**: Real-time statistics and analytics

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
docker build -t lead-crm-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 lead-crm-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Leads
- `GET /api/v1/leads` - List all leads (with filtering and pagination)
- `POST /api/v1/leads` - Create a new lead
- `GET /api/v1/leads/{lead_id}` - Get lead by ID
- `PUT /api/v1/leads/{lead_id}` - Update a lead
- `DELETE /api/v1/leads/{lead_id}` - Delete a lead
- `POST /api/v1/leads/{lead_id}/assign` - Manually assign lead to sales rep
- `POST /api/v1/leads/{lead_id}/override-priority` - Manager override of lead priority

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering and pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task
- `POST /api/v1/tasks/{task_id}/complete` - Mark task as completed

### Sales Reps
- `GET /api/v1/sales-reps` - List all sales representatives
- `POST /api/v1/sales-reps` - Create a sales representative
- `GET /api/v1/sales-reps/{rep_id}` - Get sales rep by ID
- `PUT /api/v1/sales-reps/{rep_id}` - Update a sales rep
- `DELETE /api/v1/sales-reps/{rep_id}` - Delete a sales rep
- `GET /api/v1/sales-reps/{rep_id}/workload` - Get workload stats for a sales rep

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-leads` - Get recent leads
- `GET /api/v1/dashboard/overdue-tasks` - Get overdue tasks

## Business Logic

### Lead Priority Calculation
- **Hot**: Lead score >= 61 AND revenue >= $50,000, OR score >= 80, OR revenue >= $100,000
- **Warm**: Lead score 31-60 AND revenue $10,000-$49,999
- **Cold**: Lead score <= 30 OR revenue < $10,000

### Priority Score Formula
`priority_score = (lead_score * 0.6) + revenue_points`

Revenue points:
- $100,000+: 20 points
- $50,000+: 15 points
- $10,000+: 10 points
- Below $10,000: 0 points

### Assignment Tiers
- **Senior**: Hot leads assigned to senior sales reps
- **Standard**: Warm leads assigned to any available rep
- **Queue**: Cold leads placed in queue
- **Unassigned**: Unqualified leads

### Workload Caps
- Senior reps: Max 15 hot leads
- Standard reps: Max 25 warm leads

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`