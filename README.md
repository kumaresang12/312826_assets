# Document Processing Pipeline API

API for document extraction, data validation, and automated entry workflows.

## Features

- **Document Management**: Upload, store, and manage documents of various types
- **Extraction Jobs**: Automated data extraction from documents using configurable agents
- **Data Validation**: Flexible validation rules with multiple rule types
- **Workflows**: Automated processing pipelines with customizable steps
- **Integrations**: Connect to external systems (databases, APIs, file storage)
- **Dashboard**: Real-time statistics and activity monitoring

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

3. Run the application:
   ```bash
   python app.py
   ```

The API will be available at `http://localhost:8000`.

### Using Docker

Build and run with Docker:

```bash
docker build -t document-pipeline .
docker run -p 8000:8000 document-pipeline
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document by ID
- `PUT /api/v1/documents/{document_id}` - Update document metadata
- `DELETE /api/v1/documents/{document_id}` - Delete a document
- `POST /api/v1/documents/{document_id}/extract` - Trigger extraction

### Extraction Jobs
- `GET /api/v1/extraction-jobs` - List extraction jobs
- `GET /api/v1/extraction-jobs/{job_id}` - Get job details
- `POST /api/v1/extraction-jobs/{job_id}/cancel` - Cancel a job

### Extracted Data
- `GET /api/v1/extracted-data` - List extracted data records
- `GET /api/v1/extracted-data/{data_id}` - Get extracted data
- `PUT /api/v1/extracted-data/{data_id}` - Update extracted data

### Validation Rules
- `GET /api/v1/validation-rules` - List validation rules
- `POST /api/v1/validation-rules` - Create a rule
- `GET /api/v1/validation-rules/{rule_id}` - Get rule details
- `PUT /api/v1/validation-rules/{rule_id}` - Update a rule
- `DELETE /api/v1/validation-rules/{rule_id}` - Delete a rule

### Validation Results
- `GET /api/v1/validation-results` - List validation results

### Workflows
- `GET /api/v1/workflows` - List workflows
- `POST /api/v1/workflows` - Create a workflow
- `GET /api/v1/workflows/{workflow_id}` - Get workflow details
- `PUT /api/v1/workflows/{workflow_id}` - Update a workflow
- `DELETE /api/v1/workflows/{workflow_id}` - Delete a workflow
- `POST /api/v1/workflows/{workflow_id}/execute` - Execute a workflow

### Workflow Executions
- `GET /api/v1/workflow-executions` - List executions
- `GET /api/v1/workflow-executions/{execution_id}` - Get execution details

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Register an agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update an agent
- `DELETE /api/v1/agents/{agent_id}` - Delete an agent

### Configurations
- `GET /api/v1/configurations` - List configurations
- `POST /api/v1/configurations` - Create a configuration
- `GET /api/v1/configurations/{config_id}` - Get configuration details
- `PUT /api/v1/configurations/{config_id}` - Update a configuration
- `DELETE /api/v1/configurations/{config_id}` - Delete a configuration

### Integrations
- `GET /api/v1/integrations` - List integrations
- `POST /api/v1/integrations` - Create an integration
- `GET /api/v1/integrations/{integration_id}` - Get integration details
- `PUT /api/v1/integrations/{integration_id}` - Update an integration
- `DELETE /api/v1/integrations/{integration_id}` - Delete an integration
- `POST /api/v1/integrations/{integration_id}/test` - Test connectivity

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activity` - Get recent activity

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes | (empty) |

## License

MIT License