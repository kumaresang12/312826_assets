# Migration Tracker API

API for tracking Angular-to-React migration phases, components, and team progress.

## Features

- **Phases**: Manage migration phases with budgets, timelines, and progress tracking
- **Components**: Track individual component migration status and complexity
- **Risks**: Identify and manage migration risks with severity levels
- **Dashboard**: View aggregated migration progress metrics

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd migration-tracker-api
```

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the image:
```bash
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Phases
- `GET /api/v1/phases` - List all migration phases
- `POST /api/v1/phases` - Create a new phase
- `GET /api/v1/phases/{phase_id}` - Get phase details
- `PUT /api/v1/phases/{phase_id}` - Update a phase
- `DELETE /api/v1/phases/{phase_id}` - Delete a phase

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component details
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Risks
- `GET /api/v1/risks` - List all risks (with filtering and pagination)
- `POST /api/v1/risks` - Create a new risk
- `GET /api/v1/risks/{risk_id}` - Get risk details
- `PUT /api/v1/risks/{risk_id}` - Update a risk
- `DELETE /api/v1/risks/{risk_id}` - Delete a risk

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated migration metrics

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Query Parameters

### Phases
- `status`: Filter by status (not_started, in_progress, completed, blocked)
- `sort_by`: Sort field (phase_number, name, start_date, budget)
- `order`: Sort order (asc, desc)

### Components
- `phase_id`: Filter by phase UUID
- `status`: Filter by status (pending, in_progress, migrated, tested, deployed)
- `component_type`: Filter by type (ui_component, route, dashboard, form, admin_panel, realtime_module)
- `search`: Search by component name
- `sort_by`: Sort field (name, component_type, status, created_at)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

### Risks
- `phase_id`: Filter by phase UUID
- `severity`: Filter by severity (low, medium, high, critical)
- `status`: Filter by status (identified, mitigating, resolved, accepted)
- `sort_by`: Sort field (severity, status, created_at)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

## Sample Data

The API is pre-seeded with sample data including:
- 4 migration phases (Foundation, Core Components, Dashboard, Admin Panel)
- 7 components at various migration stages
- 5 risks with different severities

## Environment Variables

- `APP_BASE_PATH`: Optional base path for the application (default: empty)

## License

MIT