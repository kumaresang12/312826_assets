# Migration Tracker API

API for tracking Angular to React migration waves, features, and team progress.

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave by ID
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Features
- `GET /api/v1/features` - List all features (with pagination)
- `POST /api/v1/features` - Create a new feature
- `GET /api/v1/features/{feature_id}` - Get feature by ID
- `PUT /api/v1/features/{feature_id}` - Update a feature
- `DELETE /api/v1/features/{feature_id}` - Delete a feature

### Defects
- `GET /api/v1/defects` - List all defects (with pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect by ID
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Data Model

### Wave
Represents a migration wave/phase with:
- Wave number (1-10)
- Name and description
- Start/end dates
- Target traffic percentage
- Status (planned, in_progress, completed, blocked)
- Progress percentage

### Feature
Represents a feature being migrated with:
- Feature code (auto-generated: FTR-NNN)
- Name and description
- Associated wave
- Priority (critical, high, medium, low)
- Status (pending, in_progress, testing, completed, blocked)
- Angular and React component names
- Estimated/actual hours
- Test coverage percentage

### Defect
Represents a defect found during migration with:
- Defect code (auto-generated: DEF-NNN)
- Title and description
- Associated feature
- Severity (critical, major, minor, trivial)
- Status (open, in_progress, resolved, closed)
- Reporter and assignee
- Resolution notes

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |