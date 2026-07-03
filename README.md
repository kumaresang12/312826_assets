# Student Onboarding Platform API

API for managing student registration, document processing, and onboarding workflows.

## Features

- **Student Management**: Create, update, and track student registration
- **Task Management**: Assign and monitor onboarding tasks with due dates and priorities  
- **Document Processing**: Upload and verify student documents with status tracking
- **Progress Tracking**: Automated calculation of student onboarding progress
- **Search & Filtering**: Advanced filtering by status, type, and text search

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t student-onboarding .
docker run -p 8000:8000 student-onboarding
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

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and search
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student (cascades to tasks/documents)

### Tasks  
- `GET /api/v1/tasks` - List tasks with filtering
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload new document
- `GET /api/v1/documents/{id}` - Get document details  
- `PUT /api/v1/documents/{id}` - Update document metadata
- `DELETE /api/v1/documents/{id}` - Delete document

### Health Check
- `GET /api/v1/health` - Service health status

## Data Models

### Student
- Auto-generated student ID format: `STU-YYYY#####`
- Progress calculated from task completion percentage
- Email must be unique across all students
- Cascade deletion removes associated tasks and documents

### Task
- Status automatically becomes "overdue" when past due date
- Completing tasks updates student progress
- Priority levels: low, medium, high
- Types: document_upload, form_completion, meeting, verification, other

### Document
- File metadata storage (actual files stored externally)
- Verification workflow: pending → processing → verified/rejected
- Types: transcript, id_card, photo, application, other

## Configuration

Environment variables (optional):

```bash
APP_BASE_PATH=""        # Base path for API routes
DEBUG=false            # Enable debug mode
LOG_LEVEL=info         # Logging level
```

## Development

### Project Structure
```
src/
├── main.py           # FastAPI application setup
├── database.py       # In-memory store management  
├── models.py         # Data model definitions
├── schemas.py        # Pydantic request/response models
├── routes/
│   └── api.py        # API route handlers
└── services/
    └── core.py       # Business logic and CRUD operations
```

### Sample Data

The application automatically seeds sample data on startup:
- 4 sample students with different programs and statuses
- Task assignments with various types and priorities
- Document uploads in different verification states

### Storage

Uses in-memory dictionary storage for development. Data persists for the application lifetime but resets on restart.

## Production Deployment

For production use:
1. Replace in-memory storage with persistent database
2. Configure proper CORS origins 
3. Add authentication and authorization
4. Set up file storage service for document uploads
5. Configure environment-specific settings

## Support

- Report issues on the project repository
- Review API documentation for detailed request/response examples
- Check application logs for debugging information