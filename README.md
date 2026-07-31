# Manufacturing Execution System (MES) API

API for discrete assembly line MES with offline-first architecture supporting work order management, progress tracking, and quality management.

## Features

- **Work Order Management**: Create, track, and manage work orders through their lifecycle (Queued → Active → Complete)
- **Station Sign-offs**: Track operator progress through assembly stations
- **Quality Checks**: Record quality inspections with pass/fail results and defect tracking
- **Material Issues**: Report and resolve material shortages, defects, and wrong parts
- **Defect Codes**: Manage standardized defect codes for quality tracking
- **Dashboard**: Real-time production metrics and KPIs

## Quick Start

### Using Python

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t mes-api .

# Run the container
docker run -p 8000:8000 mes-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Work Orders
- `GET /api/v1/work-orders` - List work orders with filtering and pagination
- `POST /api/v1/work-orders` - Create a new work order
- `GET /api/v1/work-orders/{id}` - Get work order by ID
- `PUT /api/v1/work-orders/{id}` - Update work order
- `DELETE /api/v1/work-orders/{id}` - Delete work order
- `POST /api/v1/work-orders/{id}/start` - Start a work order
- `POST /api/v1/work-orders/{id}/complete` - Complete a work order
- `POST /api/v1/work-orders/{id}/hold` - Place work order on hold
- `POST /api/v1/work-orders/{id}/resume` - Resume a held work order

### Station Sign-offs
- `GET /api/v1/station-signoffs` - List station sign-offs
- `POST /api/v1/station-signoffs` - Create station sign-off
- `GET /api/v1/station-signoffs/{id}` - Get sign-off by ID
- `PUT /api/v1/station-signoffs/{id}` - Update sign-off
- `DELETE /api/v1/station-signoffs/{id}` - Delete sign-off

### Quality Checks
- `GET /api/v1/quality-checks` - List quality checks
- `POST /api/v1/quality-checks` - Create quality check
- `GET /api/v1/quality-checks/{id}` - Get quality check by ID
- `PUT /api/v1/quality-checks/{id}` - Update quality check
- `DELETE /api/v1/quality-checks/{id}` - Delete quality check

### Material Issues
- `GET /api/v1/material-issues` - List material issues
- `POST /api/v1/material-issues` - Create material issue
- `GET /api/v1/material-issues/{id}` - Get material issue by ID
- `PUT /api/v1/material-issues/{id}` - Update material issue
- `DELETE /api/v1/material-issues/{id}` - Delete material issue
- `POST /api/v1/material-issues/{id}/resolve` - Resolve material issue

### Defect Codes
- `GET /api/v1/defect-codes` - List defect codes
- `POST /api/v1/defect-codes` - Create defect code
- `GET /api/v1/defect-codes/{id}` - Get defect code by ID
- `PUT /api/v1/defect-codes/{id}` - Update defect code
- `DELETE /api/v1/defect-codes/{id}` - Delete defect code

### Dashboard
- `GET /api/v1/dashboard/summary` - Production dashboard summary

## Work Order Status Transitions

```
Queued → Active (start)
Active → On Hold (hold)
On Hold → Active (resume)
Active → Complete (complete)
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |