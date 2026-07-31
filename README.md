# Compliance Document Intelligence API

API for document ingestion, entity extraction, validation, and Q&A retrieval for regulatory compliance.

## Features

- Document upload and processing with support for PDF, Word, Excel, HTML, XML, JSON, and text files
- Entity extraction and validation with confidence scoring
- Q&A search functionality with citation support
- Regulatory domain categorization (data protection, information security, financial compliance, etc.)
- Session management for Q&A interactions

## Quick Start

### Using Docker

```bash
# Build the image
docker build -t compliance-doc-api .

# Run the container
docker run -p 8000:8000 compliance-doc-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- Interactive API docs: `http://localhost:8000/docs`
- ReDoc documentation: `http://localhost:8000/redoc`

## API Endpoints

### Documents
- `GET /api/v1/documents` - List documents with filtering and pagination
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{id}` - Get document by ID
- `PUT /api/v1/documents/{id}` - Update document metadata
- `DELETE /api/v1/documents/{id}` - Delete document
- `POST /api/v1/documents/{id}/reprocess` - Reprocess document

### Entities
- `GET /api/v1/entities` - List extracted entities with filtering
- `GET /api/v1/entities/{id}` - Get entity by ID
- `PUT /api/v1/entities/{id}` - Update entity validation
- `POST /api/v1/entities/bulk-validate` - Bulk validate entities

### Q&A
- `POST /api/v1/qa/search` - Search for answers with citations
- `GET /api/v1/qa/sessions` - List Q&A sessions
- `POST /api/v1/qa/sessions` - Create new Q&A session
- `GET /api/v1/qa/sessions/{id}` - Get Q&A session by ID

### Health Check
- `GET /api/v1/health` - Service health status

## Regulatory Domains

The system supports the following regulatory domains:
- Data Protection (GDPR, CCPA, etc.)
- Information Security (ISO 27001, NIST, etc.)
- Financial Compliance (SOX, Basel, etc.)
- Healthcare Compliance (HIPAA, etc.)
- ESG & Sustainability
- Regulatory Reporting
- Vendor Management
- Operational Compliance

## Document Processing

Documents are processed through the following stages:
1. **Uploaded** - Initial file upload completed
2. **Processing** - Entity extraction in progress
3. **Completed** - Processing finished successfully
4. **Failed** - Processing encountered errors

## Entity Validation

Extracted entities can have the following validation statuses:
- **Pending** - Awaiting review
- **Approved** - Validated and confirmed
- **Rejected** - Marked as incorrect
- **Under Review** - Currently being evaluated

## Configuration

Environment variables can be set in a `.env` file:

```env
APP_BASE_PATH=/compliance-api
API_VERSION=v1
ALLOWED_ORIGINS=*
```

## Architecture

- **FastAPI** - Modern web framework for building APIs
- **Pydantic** - Data validation using Python type annotations
- **In-memory Storage** - Simple dict-based storage for development/testing
- **Uvicorn** - ASGI server for running the application

## Development

The application uses an in-memory storage system suitable for development and testing. For production use, replace the storage layer with a proper database system.

### Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI application entry point
├── schemas.py           # Pydantic models for request/response validation
├── database.py          # In-memory storage management
├── models.py            # Data model definitions
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
└── services/
    ├── __init__.py
    └── core.py         # Business logic and CRUD operations
```

## Sample Data

The application includes sample data for testing:
- 3 sample documents across different regulatory domains
- 4 sample entities with various validation statuses
- 2 sample Q&A sessions

## License

This project is licensed under the MIT License.