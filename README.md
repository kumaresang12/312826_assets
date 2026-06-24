# Migration Wave Tracker API

API for tracking C++ to Python strangler migration waves, components, and quality gates.

## Quick Start

### Local Development

1. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:
```bash
docker build -t migration-wave-tracker .
docker run -p 8000:8000 migration-wave-tracker
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave by ID
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List all components (with pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component by ID
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Quality Gates
- `GET /api/v1/quality-gates` - List all quality gates (with pagination)
- `POST /api/v1/quality-gates` - Create a new quality gate
- `GET /api/v1/quality-gates/{quality_gate_id}` - Get quality gate by ID
- `PUT /api/v1/quality-gates/{quality_gate_id}` - Update a quality gate
- `DELETE /api/v1/quality-gates/{quality_gate_id}` - Delete a quality gate

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Data Storage

This application uses in-memory storage. Data is pre-seeded with sample migration data on startup and will reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)