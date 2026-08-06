# Vendor Onboarding Portal API

A FastAPI-based vendor registration, document management, and onboarding workflow system.

## Features

- **Vendor Management**: Create, update, and manage vendor profiles with comprehensive business information
- **Document Management**: Upload, validate, and track vendor documents across multiple categories
- **Onboarding Workflow**: Track vendor status through the onboarding process (pending → in_progress → approved/rejected)
- **Compliance Tracking**: Monitor document validity, expiration dates, and overall compliance scores
- **Search & Filtering**: Advanced filtering and pagination for vendors and documents
- **File Upload**: Secure document upload with validation and duplicate detection

## API Endpoints

### Vendors
- `GET /api/v1/vendors` - List vendors with filtering and pagination
- `POST /api/v1/vendors` - Create new vendor
- `GET /api/v1/vendors/{id}` - Get vendor details
- `PUT /api/v1/vendors/{id}` - Update vendor
- `DELETE /api/v1/vendors/{id}` - Delete vendor
- `PATCH /api/v1/vendors/{id}/status` - Update vendor status

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document metadata
- `PUT /api/v1/documents/{id}` - Update document metadata
- `DELETE /api/v1/documents/{id}` - Delete document
- `GET /api/v1/documents/{id}/download` - Download document file
- `PATCH /api/v1/documents/{id}/status` - Update document status

### Compliance
- `GET /api/v1/compliance-status` - Get compliance dashboard data
- `GET /api/v1/health` - Health check endpoint

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t vendor-onboarding-portal .
docker run -p 8000:8000 vendor-onboarding-portal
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
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage for simplicity. Data includes:

### Sample Vendors
- TechCorp Solutions (Technology Services)
- Global Manufacturing LLC (Manufacturing)
- Creative Design Partners (Design Services)
- Consulting Experts Inc (Professional Services)

### Document Categories
- **Tax**: W-9 forms, tax certificates
- **Insurance**: General liability, workers compensation
- **Legal**: Business licenses, contracts
- **Banking**: Bank letters, ACH forms
- **Certification**: Industry certifications, quality standards

## Business Logic

### Vendor Management
- Auto-generated vendor numbers (VEN-001, VEN-002, etc.)
- Tax ID uniqueness validation
- Status workflow: pending → in_progress → approved/rejected
- Compliance score calculation based on document validity

### Document Management
- File size limit: 10MB per document
- Supported formats: PDF, DOC, DOCX, JPG, PNG
- Duplicate detection via SHA-256 hashing
- Expiration tracking and alerts

### Compliance Tracking
- Real-time compliance score calculation
- Document expiration monitoring (30-day alerts)
- Category-based compliance reporting

## Configuration

Set environment variables in `.env` file:

```env
APP_BASE_PATH=""  # For subpath deployment (e.g., "/vendor-portal")
```

## Development

The application follows a clean architecture:

```
src/
├── main.py          # FastAPI app setup and static file serving
├── database.py      # In-memory data store
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response models
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and data operations
```

### Key Features
- **Type Safety**: Full Pydantic v2 integration for request/response validation
- **Error Handling**: Comprehensive HTTP error responses with proper status codes
- **File Security**: Secure file upload with MIME type validation and size limits
- **Data Integrity**: Referential integrity between vendors and documents
- **Performance**: Efficient in-memory operations with computed fields

## Production Considerations

For production deployment:

1. **Database**: Replace in-memory storage with PostgreSQL or similar
2. **File Storage**: Use cloud storage (S3, GCS) for document files
3. **Authentication**: Add JWT or OAuth2 authentication
4. **Rate Limiting**: Implement API rate limiting
5. **Monitoring**: Add logging and health monitoring
6. **Backup**: Implement data backup strategies

## License

This project is provided as-is for demonstration purposes.