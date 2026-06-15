# Agent Pipeline Analytics Platform API

API for multi-agent collaboration, data analysis pipelines, and insights generation with LLM integration.

## Features

- **Multi-Agent Management**: Create, configure, and manage various types of agents (orchestrator, ingestion, analysis, ML, insights, visualization)
- **Pipeline Orchestration**: Build and execute data processing pipelines with step dependencies
- **Execution Tracking**: Monitor pipeline executions with detailed logs and step results
- **Data Source Integration**: Connect to various data sources (PostgreSQL, MySQL, Snowflake, BigQuery, APIs, Kafka, etc.)
- **Insights Generation**: Automatically generate insights from data analysis (trends, anomalies, predictions, recommendations)
- **Agent Communication**: Message passing between agents for task coordination
- **Workflow Automation**: Define and manage automated workflows
- **Customer Analytics**: Create and analyze customer segments
- **ML Model Management**: Train, deploy, and manage machine learning models
- **Analytics Dashboard**: View metrics and performance data
- **Audit Logging**: Track all system changes
- **Webhooks**: Configure event notifications

## Setup

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy environment file:
   ```bash
   cp .env.example .env
   ```

### Running the Application

```bash
python app.py
```

Or using uvicorn directly:

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at http://localhost:8000

### API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Docker

Build and run with Docker:

```bash
docker build -t agent-pipeline-analytics .
docker run -p 8000:8000 agent-pipeline-analytics
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{id}` - Get agent
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent
- `POST /api/v1/agents/{id}/start` - Start agent
- `POST /api/v1/agents/{id}/stop` - Stop agent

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
- `POST /api/v1/data-sources/{id}/sync` - Sync data source

### Insights
- `GET /api/v1/insights` - List insights
- `GET /api/v1/insights/{id}` - Get insight
- `PUT /api/v1/insights/{id}` - Update insight

### Messages
- `GET /api/v1/messages` - List messages
- `POST /api/v1/messages` - Send message
- `GET /api/v1/messages/{id}` - Get message

### Workflows
- `GET /api/v1/workflows` - List workflows
- `POST /api/v1/workflows` - Create workflow
- `GET /api/v1/workflows/{id}` - Get workflow
- `PUT /api/v1/workflows/{id}` - Update workflow
- `DELETE /api/v1/workflows/{id}` - Delete workflow
- `POST /api/v1/workflows/{id}/activate` - Activate workflow
- `POST /api/v1/workflows/{id}/pause` - Pause workflow

### Customer Segments
- `GET /api/v1/customer-analytics/segments` - List segments
- `POST /api/v1/customer-analytics/segments` - Create segment
- `GET /api/v1/customer-analytics/segments/{id}` - Get segment
- `PUT /api/v1/customer-analytics/segments/{id}` - Update segment
- `DELETE /api/v1/customer-analytics/segments/{id}` - Delete segment
- `POST /api/v1/customer-analytics/segments/{id}/analyze` - Analyze segment

### ML Models
- `GET /api/v1/models` - List models
- `POST /api/v1/models` - Create model
- `GET /api/v1/models/{id}` - Get model
- `PUT /api/v1/models/{id}` - Update model
- `DELETE /api/v1/models/{id}` - Delete model
- `POST /api/v1/models/{id}/train` - Train model
- `POST /api/v1/models/{id}/deploy` - Deploy model

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard metrics
- `GET /api/v1/analytics/agent-performance` - Agent performance
- `GET /api/v1/analytics/pipeline-metrics` - Pipeline metrics
- `GET /api/v1/analytics/data-quality` - Data quality metrics

### Settings
- `GET /api/v1/settings` - Get settings
- `PUT /api/v1/settings` - Update settings

### Webhooks
- `GET /api/v1/webhooks` - List webhooks
- `POST /api/v1/webhooks` - Create webhook
- `GET /api/v1/webhooks/{id}` - Get webhook
- `PUT /api/v1/webhooks/{id}` - Update webhook
- `DELETE /api/v1/webhooks/{id}` - Delete webhook
- `POST /api/v1/webhooks/{id}/test` - Test webhook

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs