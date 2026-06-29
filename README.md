# MMO Student Registration Platform API

API for student registration, profile management, and document verification.

## Features

- Student registration and management
- Profile management with completion tracking
- Document upload and verification
- Dashboard statistics

## Requirements

- Python 3.11+
- pip

## Setup

1. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Copy environment file (optional):
```bash
cp .env.example .env
```

4. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Register a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student information
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Profiles
- `GET /api/v1/students/{student_id}/profile` - Get student profile
- `PUT /api/v1/students/{student_id}/profile` - Update student profile

### Documents
- `GET /api/v1/documents` - List all documents (with filtering)
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document by ID
- `PUT /api/v1/documents/{document_id}` - Update document metadata
- `DELETE /api/v1/documents/{document_id}` - Delete a document
- `POST /api/v1/documents/{document_id}/verify` - Verify or reject a document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Docker

Build and run with Docker:

```bash
docker build -t mmo-student-registration .
docker run -p 8000:8000 mmo-student-registration
```

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is seeded on startup.