# Document Processing Agent Pipeline API

API for document extraction, data validation, and automated entry workflows using agent components.

## Features

- **Document Management**: Upload, process, and manage documents
- **Data Extraction**: Extract structured data from documents using configurable agents
- **Validation Rules**: Define and apply validation rules to extracted data
- **Processing Pipelines**: Configure multi-step document processing pipelines
- **Automated Workflows**: Create automated entry workflows with various triggers
- **Integrations**: Connect to external systems (ERP, CRM, storage, etc.)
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

The API will be available at `http://localhost:8000`

### Using Docker

```bash
docker build -t doc-processing-api .
docker run -p 8000:8000 doc-processing-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{id}` - Get document by ID
- `PUT /api/v1/documents/{id}` - Update document
- `DELETE /api/v1/documents/{id}` - Delete document
- `POST /api/v1/documents/{id}/process` - Process document

### Extractions
- `GET /api/v1/extractions` - List all extractions
- `GET /api/v1/extractions/{id}` - Get extraction by ID
- `PUT /api/v1/extractions/{id}` - Update extraction
- `POST /api/v1/extractions/{id}/validate` - Validate extraction

### Validation Rules
- `GET /api/v1/validation-rules` - List validation rules
- `POST /api/v1/validation-rules` - Create validation rule
- `GET /api/v1/validation-rules/{id}` - Get rule by ID
- `PUT /api/v1/validation-rules/{id}` - Update rule
- `DELETE /api/v1/validation-rules/{id}` - Delete rule

### Pipelines
- `GET /api/v1/pipelines` - List pipelines
- `POST /api/v1/pipelines` - Create pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline by ID
- `PUT /api/v1/pipelines/{id}` - Update pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete pipeline

### Pipeline Executions
- `GET /api/v1/pipeline-executions` - List executions
- `GET /api/v1/pipeline-executions/{id}` - Get execution by ID
- `POST /api/v1/pipeline-executions/{id}/cancel` - Cancel execution
- `POST /api/v1/pipeline-executions/{id}/retry` - Retry execution

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{id}` - Get agent by ID
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent
- `POST /api/v1/agents/{id}/test` - Test agent

### Integrations
- `GET /api/v1/integrations` - List integrations
- `POST /api/v1/integrations` - Create integration
- `GET /api/v1/integrations/{id}` - Get integration by ID
- `PUT /api/v1/integrations/{id}` - Update integration
- `DELETE /api/v1/integrations/{id}` - Delete integration
- `POST /api/v1/integrations/{id}/test` - Test integration

### Workflows
- `GET /api/v1/workflows` - List workflows
- `POST /api/v1/workflows` - Create workflow
- `GET /api/v1/workflows/{id}` - Get workflow by ID
- `PUT /api/v1/workflows/{id}` - Update workflow
- `DELETE /api/v1/workflows/{id}` - Delete workflow
- `POST /api/v1/workflows/{id}/execute` - Execute workflow

### Workflow Executions
- `GET /api/v1/workflow-executions` - List executions
- `GET /api/v1/workflow-executions/{id}` - Get execution by ID

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/activity` - Get recent activity

### Configuration Templates
- `GET /api/v1/configuration-templates` - List templates
- `POST /api/v1/configuration-templates` - Create template
- `GET /api/v1/configuration-templates/{id}` - Get template by ID
- `PUT /api/v1/configuration-templates/{id}` - Update template
- `DELETE /api/v1/configuration-templates/{id}` - Delete template

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## License

MIT