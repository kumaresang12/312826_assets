# ML Data Pipeline Management API

API for managing ML data pipelines, feature datasets, data quality validations, and reconciliation jobs.

## Features

- **Feature Datasets**: Create and manage ML feature datasets with configurable data sources (PHP legacy, Django new, or dual-write)
- **Data Quality Validations**: Run schema, freshness, completeness, accuracy, and consistency validations
- **Reconciliation Jobs**: Compare data between PHP and Django systems to ensure consistency
- **Dashboard Statistics**: Get aggregated metrics and recent activity

## Quick Start

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t ml-data-pipeline-api .

# Run the container
docker run -p 8000:8000 ml-data-pipeline-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check endpoint

### Datasets
- `GET /api/v1/datasets` - List all feature datasets (with filtering, sorting, pagination)
- `POST /api/v1/datasets` - Create a new feature dataset
- `GET /api/v1/datasets/{id}` - Get dataset by ID
- `PUT /api/v1/datasets/{id}` - Update a dataset
- `DELETE /api/v1/datasets/{id}` - Delete a dataset (only draft or archived)

### Validations
- `GET /api/v1/validations` - List all data quality validations
- `POST /api/v1/validations` - Trigger a new validation run
- `GET /api/v1/validations/{id}` - Get validation by ID
- `DELETE /api/v1/validations/{id}` - Delete a validation record

### Reconciliations
- `GET /api/v1/reconciliations` - List all reconciliation jobs
- `POST /api/v1/reconciliations` - Trigger a new reconciliation job
- `GET /api/v1/reconciliations/{id}` - Get reconciliation job by ID
- `DELETE /api/v1/reconciliations/{id}` - Delete a reconciliation job

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## Query Parameters

### Datasets
- `search` - Search by name or description
- `status` - Filter by status (draft, active, deprecated, archived)
- `data_source` - Filter by data source (php_legacy, django_new, dual_write)
- `sort_by` - Sort field (name, created_at, updated_at, record_count)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Validations
- `dataset_id` - Filter by dataset
- `validation_type` - Filter by type (schema, freshness, completeness, accuracy, consistency)
- `result` - Filter by result (passed, failed, warning, skipped)
- `sort_by` - Sort field (executed_at, validation_type, result)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

### Reconciliations
- `dataset_id` - Filter by dataset
- `status` - Filter by status (pending, running, completed, failed)
- `match_rate_min` - Minimum match rate percentage
- `sort_by` - Sort field (started_at, completed_at, match_rate, status)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

## Data Models

### Dataset
- Supports three data sources: `php_legacy`, `django_new`, `dual_write`
- Status lifecycle: `draft` → `active` → `deprecated` → `archived`
- Configurable freshness threshold and temporal tracking options

### Validation
- Five validation types: schema, freshness, completeness, accuracy, consistency
- Results: passed, failed, warning, skipped
- Tracks score, records checked/failed, and duration

### Reconciliation
- Compares PHP and Django data systems
- Tracks matched/mismatched counts and missing records
- Calculates match rate with 98% threshold for compliance

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Interactive API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc