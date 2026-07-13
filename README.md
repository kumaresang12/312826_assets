# Recruitment Pipeline API

API for automated recruitment agent pipeline with screening, assessment, and interview coordination.

## Features

- **Candidate Management**: Track candidates through recruitment pipeline stages
- **Position Management**: Manage open positions with tier-based categorization
- **Interview Coordination**: Schedule and track interviews with feedback
- **Dashboard Metrics**: Real-time recruitment analytics and KPIs

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t recruitment-pipeline-api .
docker run -p 8000:8000 recruitment-pipeline-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py

# Or using uvicorn directly
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

Visit http://localhost:8000/docs for the interactive API documentation.

## API Endpoints

### Candidates
- `GET /api/v1/candidates` - List candidates with filtering
- `POST /api/v1/candidates` - Create new candidate
- `GET /api/v1/candidates/{id}` - Get candidate details
- `PUT /api/v1/candidates/{id}` - Update candidate
- `DELETE /api/v1/candidates/{id}` - Delete candidate

### Positions  
- `GET /api/v1/positions` - List positions with filtering
- `POST /api/v1/positions` - Create new position
- `GET /api/v1/positions/{id}` - Get position details
- `PUT /api/v1/positions/{id}` - Update position

### Interviews
- `GET /api/v1/interviews` - List interviews with filtering
- `POST /api/v1/interviews` - Schedule new interview
- `GET /api/v1/interviews/{id}` - Get interview details
- `PUT /api/v1/interviews/{id}` - Update interview

### Dashboard
- `GET /api/v1/dashboard/metrics` - Get recruitment metrics

## Data Models

### Candidate Pipeline Stages
- `new` → `screening` → `assessment` → `interview` → `offer` → `hired`/`rejected`

### Position Tiers
- `entry`: Entry-level positions
- `senior`: Senior-level positions  
- `surge`: High-priority/specialized roles

### Interview Types
- `phone_screen`: Initial phone screening
- `technical`: Technical assessment
- `behavioral`: Behavioral interview
- `panel`: Panel interview
- `final`: Final interview round

## Environment Variables

```bash
APP_BASE_PATH=""          # Base path for API (optional)
```

## Architecture

- **Backend**: FastAPI with Pydantic validation
- **Storage**: In-memory dictionary (development)
- **Documentation**: Auto-generated OpenAPI/Swagger docs

## Sample Data

The application includes seed data with:
- 3 sample positions across different tiers
- 4 sample candidates in various pipeline stages
- 3 sample interviews (scheduled and completed)

Access the data immediately after startup for testing and development.