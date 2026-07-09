# Employee Onboarding System

Enterprise onboarding system for candidates, HR approvals, and asset management with FastAPI backend.

## Features

- **Candidate Management**: Track candidates through the onboarding pipeline
- **Document Processing**: Upload and validate candidate documents with OCR simulation
- **Approval Workflows**: Manage HR screening, background checks, and final approvals
- **Asset Management**: Track hardware, software, and physical assets with allocation

## Candidate Status Flow

```
registered → document_review → background_check → hr_approval → asset_allocation → completed
```

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd employee-onboarding-system
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker Deployment

```bash
docker build -t employee-onboarding-system .
docker run -p 8000:8000 employee-onboarding-system
```

## API Documentation

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Candidates
- `GET /api/v1/candidates` - List candidates with filtering and pagination
- `POST /api/v1/candidates` - Create new candidate
- `GET /api/v1/candidates/{id}` - Get candidate details
- `PUT /api/v1/candidates/{id}` - Update candidate information

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document (multipart/form-data)
- `GET /api/v1/documents/{id}` - Get document details
- `POST /api/v1/documents/{id}/validate` - Manually validate document

### Approvals
- `GET /api/v1/approvals` - List approval workflows with filtering
- `POST /api/v1/approvals/{id}/approve` - Approve workflow
- `POST /api/v1/approvals/{id}/reject` - Reject workflow with reason

### Assets
- `GET /api/v1/assets` - List assets with filtering
- `POST /api/v1/assets` - Create new asset
- `GET /api/v1/assets/{id}` - Get asset details
- `PUT /api/v1/assets/{id}` - Update asset information
- `POST /api/v1/assets/{id}/allocate` - Allocate asset to candidate

## Sample Data

The application comes pre-seeded with sample data including:
- 4 sample candidates in various onboarding stages
- Document uploads with OCR validation simulation
- Approval workflows for each candidate
- 4 sample assets (hardware, software, physical)

## Configuration

Environment variables can be set in a `.env` file:

```bash
cp .env.example .env
```

Available settings:
- `APP_BASE_PATH`: Base path prefix for all routes (default: "")

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic v2**: Data validation and serialization
- **In-Memory Storage**: All data stored in Python dictionaries (no database required)
- **Uvicorn**: High-performance ASGI server
- **CORS Enabled**: Ready for frontend integration

## Business Logic

### Document Validation
- Automatic OCR simulation assigns confidence scores (0.3-0.95)
- `confidence > 0.8`: Automatically marked as "valid"
- `confidence 0.5-0.8`: Requires "manual_review"
- `confidence < 0.5`: Marked as "invalid"

### Approval Workflows
- Automatically created for new candidates:
  - HR Screening (3-day due date, high priority)
  - Background Check (7-day due date, medium priority) 
  - Final Approval (2-day due date, medium priority)

### Asset Allocation
- Only "available" assets can be allocated
- Allocation automatically updates status to "allocated"
- Tracks allocation date and optional notes

## Development

The codebase follows these patterns:
- **src/database.py**: In-memory store management
- **src/models.py**: Data collection definitions
- **src/schemas.py**: Pydantic request/response models
- **src/routes/api.py**: FastAPI route handlers
- **src/services/core.py**: Business logic and CRUD operations
- **src/main.py**: Application setup and static file serving

## Production Notes

- Uses in-memory storage - data is lost on restart
- For production, replace with persistent database (PostgreSQL, MySQL, etc.)
- Add authentication and authorization
- Implement proper file storage for document uploads
- Add proper logging and monitoring