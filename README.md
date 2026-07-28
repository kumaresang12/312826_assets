# KB Draft Generator API

ServiceNow connector and knowledge base draft generation system that automatically creates knowledge base drafts from incident data using AI analysis.

## Features

- **Incident Management**: Track and manage ServiceNow incidents with priority and status filtering
- **Automated KB Draft Generation**: Create knowledge base drafts from eligible incidents using LLM analysis
- **Quality Control**: Automatic quality scoring with accuracy, similarity, and deviation metrics
- **Review Workflow**: Manual review process for drafts that don't meet quality thresholds
- **Metrics Dashboard**: Comprehensive analytics on generation success rates and category coverage

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Incidents
- `GET /api/v1/incidents` - List incidents with filtering (priority, status, pagination)
- `GET /api/v1/incidents/{id}` - Get specific incident

### Knowledge Base Drafts  
- `GET /api/v1/kb-drafts` - List KB drafts with filtering (status, accuracy, pagination)
- `POST /api/v1/kb-drafts` - Generate new KB draft from incident
- `GET /api/v1/kb-drafts/{id}` - Get specific KB draft
- `PUT /api/v1/kb-drafts/{id}` - Update KB draft content and status
- `DELETE /api/v1/kb-drafts/{id}` - Delete KB draft

### Metrics
- `GET /api/v1/metrics` - Get quality metrics and analytics

## Business Rules

### Incident Eligibility
Only incidents meeting these criteria can generate KB drafts:
- Priority P1 or P2 incidents, OR
- Incidents with 5+ occurrences

### Quality Control
- Drafts with accuracy < 70% automatically flagged for manual review
- Drafts with content deviation > 20% automatically flagged for manual review  
- Template compliance requires similarity score ≥ 0.75

### KB Draft Structure
Generated drafts follow a standardized 4-section format:
1. **Problem**: Headline, description, symptoms
2. **Cause**: Root cause, contributing factors, affected components  
3. **Resolution**: Steps, prerequisites, rollback procedures
4. **Validation**: Test steps and success criteria

## Quick Start

### Using Docker
```bash
# Build and run
docker build -t kb-draft-generator .
docker run -p 8000:8000 kb-draft-generator
```

### Local Development
```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

### Environment Configuration
```bash
# Copy example environment file
cp .env.example .env

# Edit configuration as needed
# APP_BASE_PATH="" - Set base path for API routing
```

## API Documentation

Once running, access interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Incident
- Unique incident number and descriptions
- Priority levels (P1-P4) and status tracking
- Occurrence count for pattern analysis
- Category and affected component classification

### KB Draft
- Generated from eligible incidents
- Quality metrics (accuracy, similarity, deviation)
- 4-section knowledge base structure
- Review workflow status tracking

## Sample Data

The system includes realistic sample data:
- 5 incidents across different priorities and categories
- 3 auto-generated KB drafts from eligible incidents
- Simulated quality scores and review statuses

## Architecture

- **FastAPI** - Modern Python web framework with automatic OpenAPI documentation
- **In-Memory Storage** - Simple dict-based storage for rapid development and testing
- **Pydantic** - Request/response validation and serialization
- **Quality Scoring** - Simulated LLM analysis with accuracy and compliance metrics

Visit `http://localhost:8000/api/v1/health` to verify the service is running.