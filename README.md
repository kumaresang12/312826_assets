# Document Processing Agent Pipeline API

API for document extraction, data validation, and automated entry workflows using AI agents.

## Features

- **Document Management**: Upload, process, and manage documents
- **Extraction Configurations**: Define how data should be extracted from different document types
- **Validation Rules**: Configure rules to validate extracted data
- **Pipelines**: Create multi-step processing pipelines with agents
- **Agents**: Register and manage AI agents for extraction, validation, transformation, and entry
- **Integrations**: Connect to external systems (ERP, CRM, databases, APIs)
- **Workflows**: Automate document processing with triggers and scheduled runs
- **Dashboard**: Monitor processing statistics and activity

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t document-pipeline-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 document-pipeline-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Documents
- `GET /api/v1/documents` - List documents
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document metadata
- `DELETE /api/v1/documents/{id}` - Delete a document
- `POST /api/v1/documents/{id}/extract` - Trigger extraction
- `POST /api/v1/documents/{id}/validate` - Trigger validation

### Extraction Configs
- `GET /api/v1/extraction-configs` - List configurations
- `POST /api/v1/extraction-configs` - Create configuration
- `GET /api/v1/extraction-configs/{id}` - Get configuration
- `PUT /api/v1/extraction-configs/{id}` - Update configuration
- `DELETE /api/v1/extraction-configs/{id}` - Delete configuration

### Validation Rules
- `GET /api/v1/validation-rules` - List rules
- `POST /api/v1/validation-rules` - Create rule
- `GET /api/v1/validation-rules/{id}` - Get rule
- `PUT /api/v1/validation-rules/{id}` - Update rule
- `DELETE /api/v1/validation-rules/{id}` - Delete rule

### Pipelines
- `GET /api/v1/pipelines` - List pipelines
- `POST /api/v1/pipelines` - Create pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline
- `PUT /api/v1/pipelines/{id}` - Update pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete pipeline
- `POST /api/v1/pipelines/{id}/execute` - Execute pipeline

### Executions
- `GET /api/v1/executions` - List executions
- `GET /api/v1/executions/{id}` - Get execution details
- `POST /api/v1/executions/{id}/cancel` - Cancel execution
- `POST /api/v1/executions/{id}/retry` - Retry execution

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Register agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent

### Integrations
- `GET /api/v1/integrations` - List integrations
- `POST /api/v1/integrations` - Create integration
- `GET /api/v1/integrations/{id}` - Get integration
- `PUT /api/v1/integrations/{id}` - Update integration
- `DELETE /api/v1/integrations/{id}` - Delete integration
- `POST /api/v1/integrations/{id}/test` - Test connection

### Workflows
- `GET /api/v1/workflows` - List workflows
- `POST /api/v1/workflows` - Create workflow
- `GET /api/v1/workflows/{id}` - Get workflow
- `PUT /api/v1/workflows/{id}` - Update workflow
- `DELETE /api/v1/workflows/{id}` - Delete workflow
- `POST /api/v1/workflows/{id}/trigger` - Trigger workflow

### Workflow Runs
- `GET /api/v1/workflow-runs` - List runs
- `GET /api/v1/workflow-runs/{id}` - Get run details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/activity` - Get recent activity

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses an in-memory data store. Data is persisted only while the application is running. Sample data is automatically seeded on startup.

## License

MIT