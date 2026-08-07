# Sales Lead Management System API

API for managing sales leads, routing, follow-up sequences, and team assignments.

## Features

- **Lead Management**: Create, update, and track sales leads with automatic priority calculation
- **Sales Rep Management**: Manage sales representatives and their team assignments
- **Follow-Up Tasks**: Schedule and track follow-up activities for leads
- **Dashboard**: View summary statistics and key metrics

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
docker build -t sales-lead-management .
```

2. Run the container:
```bash
docker run -p 8000:8000 sales-lead-management
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Leads
- `GET /api/v1/leads` - List all leads with filtering and pagination
- `POST /api/v1/leads` - Create a new lead
- `GET /api/v1/leads/{lead_id}` - Get a specific lead
- `PUT /api/v1/leads/{lead_id}` - Update a lead
- `DELETE /api/v1/leads/{lead_id}` - Delete a lead
- `POST /api/v1/leads/{lead_id}/assign` - Assign a lead to a sales rep

### Sales Representatives
- `GET /api/v1/sales-reps` - List all sales representatives
- `POST /api/v1/sales-reps` - Create a new sales representative
- `GET /api/v1/sales-reps/{sales_rep_id}` - Get a specific sales representative
- `PUT /api/v1/sales-reps/{sales_rep_id}` - Update a sales representative
- `DELETE /api/v1/sales-reps/{sales_rep_id}` - Delete a sales representative

### Follow-Up Tasks
- `GET /api/v1/follow-up-tasks` - List all follow-up tasks
- `POST /api/v1/follow-up-tasks` - Create a new follow-up task
- `GET /api/v1/follow-up-tasks/{task_id}` - Get a specific follow-up task
- `PUT /api/v1/follow-up-tasks/{task_id}` - Update a follow-up task
- `DELETE /api/v1/follow-up-tasks/{task_id}` - Delete a follow-up task
- `POST /api/v1/follow-up-tasks/{task_id}/complete` - Mark a task as completed

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for the application | (empty) |