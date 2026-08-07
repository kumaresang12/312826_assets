# Sales Lead Automation API

API for managing sales leads, routing assignments, follow-up sequences, and team capacity.

## Features

- **Lead Management**: Create, update, delete, and list sales leads with automatic routing
- **Sales Rep Management**: Manage sales representatives with team assignments and capacity tracking
- **Follow-Up Tasks**: Schedule and track follow-up tasks for leads
- **Dashboard**: View summary statistics and team capacity metrics
- **Automatic Lead Routing**: Leads are automatically assigned to the least-loaded rep on the matching team
- **SLA Tracking**: Automatic SLA deadline calculation and breach detection
- **Priority Calculation**: Automatic priority assignment based on product category, lead source, and company size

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
docker build -t sales-lead-automation .
```

2. Run the container:
```bash
docker run -p 8000:8000 sales-lead-automation
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Leads
- `GET /api/v1/leads` - List all leads with filtering and pagination
- `POST /api/v1/leads` - Create a new lead with automatic routing
- `GET /api/v1/leads/{lead_id}` - Get a specific lead
- `PUT /api/v1/leads/{lead_id}` - Update a lead
- `DELETE /api/v1/leads/{lead_id}` - Delete a lead
- `POST /api/v1/leads/{lead_id}/reassign` - Reassign a lead to a different sales rep

### Sales Reps
- `GET /api/v1/sales-reps` - List all sales representatives
- `POST /api/v1/sales-reps` - Create a new sales representative
- `GET /api/v1/sales-reps/{sales_rep_id}` - Get a specific sales rep
- `PUT /api/v1/sales-reps/{sales_rep_id}` - Update a sales rep
- `DELETE /api/v1/sales-reps/{sales_rep_id}` - Delete a sales rep

### Follow-Up Tasks
- `GET /api/v1/follow-up-tasks` - List follow-up tasks with filtering
- `POST /api/v1/follow-up-tasks` - Create a manual follow-up task
- `GET /api/v1/follow-up-tasks/{task_id}` - Get a specific task
- `PUT /api/v1/follow-up-tasks/{task_id}` - Update a task
- `DELETE /api/v1/follow-up-tasks/{task_id}` - Delete a task
- `POST /api/v1/follow-up-tasks/{task_id}/complete` - Mark a task as completed

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Lead
- Automatic lead number generation (LD-001, LD-002, etc.)
- Priority calculation based on product category, lead source, and company size
- SLA deadline calculation based on priority
- Team-based routing to least-loaded active sales rep

### Sales Rep
- Team assignment (enterprise, cloud, services, customer_success)
- Capacity management with max_capacity limit
- Active status tracking

### Follow-Up Task
- Multiple task types (email, call, meeting, demo)
- Status tracking (pending, completed, skipped, overdue)
- Automatic overdue detection

## Business Logic

### Priority Calculation
- P0: multiple_unclear product category
- P1: enterprise_software
- P2: cloud_services
- P3: professional_services
- P4: support_maintenance
- Modifiers: referral source (-1), company size >500 (-1)

### SLA Deadlines
- P0: 1 hour
- P1: 2 hours
- P2: 4 hours
- P3: 8 hours
- P4: 24 hours

### Team Routing
- enterprise_software → enterprise team
- cloud_services → cloud team
- professional_services/support_maintenance → services team
- multiple_unclear → customer_success team