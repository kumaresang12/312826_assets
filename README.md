# Student Registration API

Self-service student registration system with multi-step forms, document upload, and admin dashboard.

## Features

- **Student Registration**: Multi-step registration process with personal, academic, and program information
- **Program Management**: CRUD operations for academic programs with categories and requirements
- **Document Upload**: Support for transcripts, ID documents, resumes, and personal statements
- **Admin Dashboard**: Comprehensive metrics and registration management
- **Duplicate Detection**: Smart duplicate checking using email and name matching
- **Program Recommendations**: ML-powered program suggestions based on student profile
- **Registration Workflow**: Draft → Pending → Approved/Rejected status flow

## API Endpoints

### Registration Management
- `GET /api/v1/registrations` - List registrations with filtering and pagination
- `POST /api/v1/registrations` - Create new registration
- `GET /api/v1/registrations/{id}` - Get registration details
- `PUT /api/v1/registrations/{id}` - Update registration
- `POST /api/v1/registrations/{id}/approve` - Approve registration
- `POST /api/v1/registrations/{id}/reject` - Reject registration
- `POST /api/v1/registrations/check-duplicate` - Check for duplicate registrations

### Program Management  
- `GET /api/v1/programs` - List programs with filtering
- `POST /api/v1/programs` - Create new program
- `GET /api/v1/programs/{id}` - Get program details
- `PUT /api/v1/programs/{id}` - Update program
- `DELETE /api/v1/programs/{id}` - Delete program (soft delete if has registrations)
- `POST /api/v1/programs/recommend` - Get program recommendations

### Document Management
- `POST /api/v1/documents` - Upload document with multipart form
- `DELETE /api/v1/documents/{id}` - Delete document

### Admin Dashboard
- `GET /api/v1/admin/dashboard` - Get dashboard metrics and statistics

### Health Check
- `GET /api/v1/health` - Service health check

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t student-registration-api .
docker run -p 8000:8000 student-registration-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py

# Or use uvicorn directly
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

- Interactive API docs: `http://localhost:8000/docs`
- ReDoc documentation: `http://localhost:8000/redoc`

## Data Model

### Registration
- Personal information (name, email, phone, address)
- Academic background (education level, GPA, previous institution)
- Program selection and interests
- Status workflow: draft → pending → approved/rejected
- Auto-generated registration numbers (REG-0001, REG-0002, etc.)

### Program
- Basic info (name, description, category)
- Academic details (duration, tuition, requirements)
- Categories: undergraduate, graduate, certificate
- Active/inactive status for enrollment control

### Document
- File metadata (name, size, type, upload URL)
- Document types: transcript, ID document, resume, personal statement
- Verification status and registration association

## Business Logic

### Registration Process
1. **Draft Creation**: Students can create and save incomplete registrations
2. **Duplicate Detection**: System checks for existing registrations by email and name
3. **Program Validation**: Selected programs must exist and be active
4. **Status Transitions**: Linear workflow prevents backwards status changes
5. **Email Uniqueness**: One registration per email address

### Program Recommendations
- **Interest Matching** (40%): Keywords in program name/description
- **Education Level** (35%): Appropriate program category for student's background  
- **Experience Weight** (25%): Work experience alignment with program level
- **Career Goals Bonus**: Additional points for career goal alignment

### Admin Features
- **Dashboard Metrics**: Total/pending/approved/rejected counts and completion rates
- **Registration Management**: Approve/reject with notes and reason tracking
- **Program Analytics**: Popular programs by enrollment count
- **Document Oversight**: File upload monitoring and verification

## Configuration

The application uses environment variables for configuration:

- `APP_BASE_PATH`: Base URL path for deployment (default: empty)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **In-Memory Storage**: Dictionary-based data store for development and testing
- **Pydantic**: Request/response validation and serialization
- **Uvicorn**: ASGI server for production deployment
- **Static File Serving**: Built-in support for React SPA frontends

## Sample Data

The application seeds sample data on startup:

- **4 Programs**: Computer Science Bachelor, MBA, Data Science Certificate, Software Engineering Master
- **4 Registrations**: Various students in different stages (draft, pending, approved)
- **2 Documents**: Sample transcript uploads for testing

Access the interactive API documentation at `/docs` to explore all endpoints with the sample data.