# React Migration Tracker API

API for managing React migration waves, tracking UI component refactoring, and monitoring analytics integration with hypercare support.

## Features

- **Migration Waves**: Track and manage migration phases with status, risk levels, and timelines
- **Components**: Monitor UI component refactoring progress across different waves
- **Defects**: Log and track issues found during migration with severity levels
- **Dashboard**: Get aggregated statistics on migration progress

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

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t react-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 react-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Migration Waves
- `GET /api/v1/migration-waves` - List all migration waves
- `POST /api/v1/migration-waves` - Create a new migration wave
- `GET /api/v1/migration-waves/{wave_id}` - Get a specific migration wave
- `PUT /api/v1/migration-waves/{wave_id}` - Update a migration wave
- `DELETE /api/v1/migration-waves/{wave_id}` - Delete a migration wave

### Components
- `GET /api/v1/components` - List all UI components
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get a specific component
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List all defects
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get a specific defect
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Query Parameters

### Filtering
- `search` - Search by name/title
- `status` - Filter by status
- `wave_id` - Filter components by migration wave
- `component_id` - Filter defects by component
- `severity` - Filter defects by severity
- `risk_level` - Filter waves by risk level
- `component_type` - Filter components by type

### Sorting
- `sort_by` - Field to sort by (varies by entity)
- `order` - Sort order: `asc` or `desc`

### Pagination
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Migration Wave
- `id`: UUID
- `name`: Wave name
- `description`: Optional description
- `start_date`: Start date
- `target_end_date`: Target completion date
- `actual_end_date`: Actual completion date
- `status`: planned | in_progress | completed | on_hold
- `risk_level`: low | medium | high | critical
- `component_count`: Computed count of components

### Component
- `id`: UUID
- `name`: Component name
- `description`: Optional description
- `component_type`: page | widget | form | table | modal | navigation
- `legacy_path`: Path to legacy component
- `wave_id`: Reference to migration wave
- `status`: pending | in_progress | testing | completed | blocked
- `priority`: 1-5 (5 being highest)
- `analytics_integrated`: Boolean
- `notes`: Optional notes

### Defect
- `id`: UUID
- `defect_number`: Auto-generated (DEF-001, DEF-002, etc.)
- `title`: Defect title
- `description`: Optional description
- `component_id`: Reference to component
- `severity`: low | medium | high | critical
- `status`: open | in_progress | resolved | closed | wont_fix
- `reported_by`: Optional reporter name
- `resolution_notes`: Optional resolution notes