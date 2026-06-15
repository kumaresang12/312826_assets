# Multi-Agent Data Analysis Platform API

API for managing agent pipelines, data analysis, and multi-agent collaboration with LLM integration.

## Features

- **Agents**: Manage AI agents with different types (orchestrator, analyst, specialist, coordinator)
- **Pipelines**: Create and execute data processing pipelines with multiple stages
- **Executions**: Track and manage pipeline execution history
- **Data Sources**: Connect and manage various data sources (databases, APIs, streaming)
- **Analyses**: Run different types of data analyses (descriptive, predictive, diagnostic, prescriptive)
- **Insights**: Generate and track insights from analyses
- **Workflows**: Build complex multi-step workflows
- **Messages**: Inter-agent communication system
- **Events**: Complete audit trail of all system activities
- **Dashboard**: Real-time system statistics and performance metrics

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

3. Access the API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t multi-agent-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 multi-agent-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Agents
- `GET /api/v1/agents` - List all agents
- `POST /api/v1/agents` - Create a new agent
- `GET /api/v1/agents/{agent_id}` - Get agent by ID
- `PUT /api/v1/agents/{agent_id}` - Update an agent
- `DELETE /api/v1/agents/{agent_id}` - Delete an agent
- `GET /api/v1/agents/{agent_id}/metrics` - Get agent performance metrics

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{pipeline_id}` - Get pipeline by ID
- `PUT /api/v1/pipelines/{pipeline_id}` - Update a pipeline
- `DELETE /api/v1/pipelines/{pipeline_id}` - Delete a pipeline
- `POST /api/v1/pipelines/{pipeline_id}/execute` - Execute a pipeline

### Executions
- `GET /api/v1/executions` - List all executions
- `GET /api/v1/executions/{execution_id}` - Get execution details
- `POST /api/v1/executions/{execution_id}/cancel` - Cancel an execution
- `GET /api/v1/executions/{execution_id}/logs` - Get execution logs

### Data Sources
- `GET /api/v1/data-sources` - List all data sources
- `POST /api/v1/data-sources` - Create a new data source
- `GET /api/v1/data-sources/{data_source_id}` - Get data source by ID
- `PUT /api/v1/data-sources/{data_source_id}` - Update a data source
- `DELETE /api/v1/data-sources/{data_source_id}` - Delete a data source
- `POST /api/v1/data-sources/{data_source_id}/test` - Test connection
- `POST /api/v1/data-sources/{data_source_id}/sync` - Trigger sync

### Analyses
- `GET /api/v1/analyses` - List all analyses
- `POST /api/v1/analyses` - Create a new analysis
- `GET /api/v1/analyses/{analysis_id}` - Get analysis details
- `PUT /api/v1/analyses/{analysis_id}` - Update an analysis
- `DELETE /api/v1/analyses/{analysis_id}` - Delete an analysis
- `POST /api/v1/analyses/{analysis_id}/run` - Run an analysis

### Insights
- `GET /api/v1/insights` - List all insights
- `GET /api/v1/insights/{insight_id}` - Get insight details
- `PATCH /api/v1/insights/{insight_id}` - Update insight status

### Workflows
- `GET /api/v1/workflows` - List all workflows
- `POST /api/v1/workflows` - Create a new workflow
- `GET /api/v1/workflows/{workflow_id}` - Get workflow details
- `PUT /api/v1/workflows/{workflow_id}` - Update a workflow
- `DELETE /api/v1/workflows/{workflow_id}` - Delete a workflow
- `POST /api/v1/workflows/{workflow_id}/start` - Start a workflow
- `POST /api/v1/workflows/{workflow_id}/pause` - Pause a workflow

### Messages
- `GET /api/v1/messages` - List all messages
- `POST /api/v1/messages` - Send a message
- `GET /api/v1/messages/{message_id}` - Get message details

### Events
- `GET /api/v1/events` - List all events (audit log)
- `GET /api/v1/events/{event_id}` - Get event details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activity` - Get recent activity
- `GET /api/v1/dashboard/performance` - Get performance metrics

### Settings
- `GET /api/v1/settings` - Get system settings
- `PUT /api/v1/settings` - Update system settings

## Data Storage

This application uses in-memory storage for simplicity. Data will be reset when the application restarts. For production use, consider implementing persistent storage.

## License

MIT