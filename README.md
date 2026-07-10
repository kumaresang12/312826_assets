# Loan Application Portal API

API for loan application submission, document management, and workflow processing.

## Features

- **User Management**: Registration, authentication, and profile management
- **Loan Applications**: Create, update, submit, and track loan applications
- **Document Management**: Upload, verify, and manage application documents
- **Workflow Processing**: Application status tracking and review workflows

## Quick Start

### Prerequisites

- Python 3.11+
- Docker (optional)

### Local Development

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd loan-application-portal
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Base URL: http://localhost:8000/api/v1
   - Health Check: http://localhost:8000/api/v1/health
   - Interactive API Docs: http://localhost:8000/docs

### Docker Deployment

```bash
docker build -t loan-portal-api .
docker run -p 8000:8000 loan-portal-api
```

## API Endpoints

### Authentication
- `POST /auth/login` - User login
- `POST /auth/register` - User registration

### User Management
- `GET /users/profile` - Get current user profile
- `PUT /users/profile` - Update user profile

### Loan Applications
- `GET /applications` - List applications with filtering and pagination
- `POST /applications` - Create new loan application
- `GET /applications/{id}` - Get application by ID
- `PUT /applications/{id}` - Update application
- `DELETE /applications/{id}` - Delete application
- `POST /applications/{id}/submit` - Submit application for review

### Document Management
- `GET /documents` - List documents with filtering
- `POST /documents` - Upload document
- `GET /documents/{id}` - Get document metadata
- `DELETE /documents/{id}` - Delete document
- `GET /documents/{id}/download` - Get download URL

## Data Models

### User
- Personal information (name, email, phone, address)
- Role-based access (applicant, loan_officer, underwriter, etc.)
- Account status management

### Loan Application
- Application details (loan type, amount, purpose)
- Applicant information (income, employment)
- Status tracking (draft, submitted, under_review, approved, rejected, disbursed)
- Review workflow with timestamps and reviewer tracking

### Document
- File metadata (name, size, type)
- Application association
- Verification status and notes
- Secure download URLs

## Business Rules

- Applications start in 'draft' status and can only be submitted once
- Documents can only be deleted when application is in 'draft' status
- Only loan officers and above can review applications
- File uploads are limited to 10MB with specific allowed types
- Users can only access their own applications (unless they have elevated roles)

## Sample Data

The application includes sample data for testing:
- 3 sample users (including a loan officer)
- 3 sample loan applications of different types
- 3 sample documents with various types

## Environment Variables

- `APP_BASE_PATH`: Optional base path for API routing (default: empty)

## Technology Stack

- **Framework**: FastAPI with Pydantic v2
- **Runtime**: Python 3.11+ with uvicorn
- **Storage**: In-memory dict (for demo purposes)
- **Authentication**: Mock JWT tokens
- **File Handling**: Multipart form uploads with metadata storage

## Development Notes

This is a demo application using in-memory storage. For production use:
- Replace in-memory store with a proper database (PostgreSQL recommended)
- Implement real JWT authentication with proper secret management
- Add file storage integration (AWS S3, Google Cloud Storage, etc.)
- Implement proper logging and monitoring
- Add comprehensive error handling and validation
- Set up proper CORS policies for production domains