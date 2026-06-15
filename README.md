# Agent Analytics Platform API

Multi-agent collaboration platform for data analysis with LLM integration.

## Features

- **Agents**: Manage AI agents for data processing and analysis
- **Pipelines**: Create and execute data processing pipelines
- **Data Sources**: Connect to various data sources (CSV, JSON, PostgreSQL, APIs, etc.)
- **Analyses**: Run statistical and ML analyses on your data
- **Insights**: Generate actionable insights from analyses
- **Workflows**: Build complex workflows with conditional logic
- **ML Models**: Train and deploy machine learning models
- **Dashboard**: Monitor system health and performance

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Run the server:

```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

Build and run:

```bash
docker build -t agent-analytics .
docker run -p 8000:8000 agent-analytics
```

## API Documentation

Once running, access the interactive API documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{id}` - Get agent
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent
- `GET /api/v1/agents/{id}/metrics` - Get agent metrics

### Pipelines
- `GET /api/v1/pipelines` - List pipelines
- `POST /api/v1/pipelines` - Create pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline
- `PUT /api/v1/pipelines/{id}` - Update pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete pipeline
- `POST /api/v1/pipelines/{id}/execute` - Execute pipeline

### Executions
- `GET /api/v1/executions` - List executions
- `GET /api/v1/executions/{id}` - Get execution
- `POST /api/v1/executions/{id}/cancel` - Cancel execution
- `GET /api/v1/executions/{id}/logs` - Get execution logs

### Data Sources
- `GET /api/v1/data-sources` - List data sources
- `POST /api/v1/data-sources` - Create data source
- `GET /api/v1/data-sources/{id}` - Get data source
- `PUT /api/v1/data-sources/{id}` - Update data source
- `DELETE /api/v1/data-sources/{id}` - Delete data source
- `POST /api/v1/data-sources/{id}/test` - Test connection
- `POST /api/v1/data-sources/{id}/sync` - Trigger sync

### Analyses
- `GET /api/v1/analyses` - List analyses
- `POST /api/v1/analyses` - Create analysis
- `GET /api/v1/analyses/{id}` - Get analysis
- `PUT /api/v1/analyses/{id}` - Update analysis
- `DELETE /api/v1/analyses/{id}` - Delete analysis
- `POST /api/v1/analyses/{id}/run` - Run analysis

### Insights
- `GET /api/v1/insights` - List insights
- `GET /api/v1/insights/{id}` - Get insight
- `PATCH /api/v1/insights/{id}` - Update insight status

### Workflows
- `GET /api/v1/workflows` - List workflows
- `POST /api/v1/workflows` - Create workflow
- `GET /api/v1/workflows/{id}` - Get workflow
- `PUT /api/v1/workflows/{id}` - Update workflow
- `DELETE /api/v1/workflows/{id}` - Delete workflow
- `POST /api/v1/workflows/{id}/execute` - Execute workflow

### Models
- `GET /api/v1/models` - List models
- `POST /api/v1/models` - Create model
- `GET /api/v1/models/{id}` - Get model
- `PUT /api/v1/models/{id}` - Update model
- `DELETE /api/v1/models/{id}` - Delete model
- `POST /api/v1/models/{id}/train` - Train model
- `POST /api/v1/models/{id}/deploy` - Deploy model

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary
- `GET /api/v1/dashboard/agent-activity` - Get agent activity
- `GET /api/v1/dashboard/system-health` - Get system health

### Events
- `GET /api/v1/events` - List events

### Settings
- `GET /api/v1/settings` - Get settings
- `PUT /api/v1/settings` - Update settings

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |
| DEBUG | Enable debug mode | false |

## License

MIT