# High School Onboarding API

API for managing high school student onboarding including registration, document verification, checklist tracking, and admin workflows.

## Features

- **Student Management**: Register, update, and manage student profiles
- **Guardian Management**: Track parent/guardian information for each student
- **Document Verification**: Upload and verify required documents (birth certificates, immunization records, etc.)
- **Checklist Tracking**: Monitor onboarding progress with customizable task checklists
- **Admin Dashboard**: View statistics and manage the onboarding workflow

## Quick Start

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

4. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t high-school-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 high-school-onboarding-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Register a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student profile
- `DELETE /api/v1/students/{student_id}` - Delete a student record

### Guardians
- `GET /api/v1/guardians` - List all guardians
- `POST /api/v1/guardians` - Add a guardian for a student
- `GET /api/v1/guardians/{guardian_id}` - Get guardian details
- `PUT /api/v1/guardians/{guardian_id}` - Update guardian information
- `DELETE /api/v1/guardians/{guardian_id}` - Remove a guardian

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document details
- `PUT /api/v1/documents/{document_id}` - Update document verification status
- `DELETE /api/v1/documents/{document_id}` - Delete a document

### Checklist Items
- `GET /api/v1/checklist-items?student_id={id}` - List checklist items for a student
- `POST /api/v1/checklist-items` - Create a new checklist item
- `GET /api/v1/checklist-items/{checklist_item_id}` - Get checklist item details
- `PUT /api/v1/checklist-items/{checklist_item_id}` - Update checklist item status
- `DELETE /api/v1/checklist-items/{checklist_item_id}` - Delete a checklist item

### Dashboard
- `GET /api/v1/dashboard/stats` - Get admin dashboard statistics

## API Documentation

Once the application is running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)