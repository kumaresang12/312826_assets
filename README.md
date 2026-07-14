# Student Onboarding System

A comprehensive student onboarding workflow management system that tracks students from initial application through final enrollment. The system manages multiple phases including application review, financial aid processing, orientation scheduling, and IT provisioning.

## Features

- **Student Management**: Complete student lifecycle from application to enrollment
- **Phase Workflow**: Guided progression through onboarding phases (application → financial → orientation → provisioning → completed)
- **Hold Management**: Financial, academic, and administrative holds that can block progression
- **Payment Processing**: Track enrollment deposits, tuition, fees, and housing payments
- **Document Management**: Upload and verify required documents (transcripts, FAFSA, ID verification, etc.)
- **Audit Trail**: Complete audit logging for compliance and reporting

## Architecture

- **Backend**: Python FastAPI with in-memory data storage
- **Data Storage**: Dictionary-based in-memory store (no external database required)
- **API**: RESTful API following OpenAPI 3.0 specification
- **Deployment**: Docker containerized application

## Quick Start

### Prerequisites

- Python 3.11+
- Docker (optional)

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

### Docker Deployment

```bash
docker build -t student-onboarding .
docker run -p 8000:8000 student-onboarding
```

## API Documentation

Once running, visit `http://localhost:8000/docs` for interactive API documentation.

### Key Endpoints

- `GET /api/v1/students` - List all students with filtering and pagination
- `POST /api/v1/students` - Create new student application
- `PATCH /api/v1/students/{id}/phase` - Advance student to next phase
- `GET /api/v1/holds` - List holds with filtering
- `POST /api/v1/holds` - Create hold on student account
- `GET /api/v1/payments` - List payments with filtering
- `POST /api/v1/payments` - Process new payment
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload student document
- `GET /api/v1/audit-logs` - Search audit logs

## Data Model

### Student Phases
1. **Application** - Initial application submitted
2. **Financial** - Financial aid and payment processing
3. **Orientation** - New student orientation scheduling
4. **Provisioning** - IT accounts and system access setup
5. **Completed** - Fully enrolled and ready for classes

### Hold Types
- **Financial** (Priority 1) - Payment issues, blocks all progression
- **Academic** (Priority 2) - Missing transcripts/requirements, blocks orientation+
- **Administrative** (Priority 3) - Paperwork/compliance issues, blocks provisioning+

### Payment Types
- Enrollment deposit
- Tuition payments
- Fees (lab, activity, etc.)
- Housing deposits/payments

### Document Types
- Official transcripts
- FAFSA (financial aid application)
- ID verification (driver's license, passport)
- Medical records (immunizations, health forms)
- Enrollment agreements

## Business Rules

### Phase Transitions
- Students must complete phases sequentially
- Active holds can block phase progression based on priority level
- Financial holds block all advancement
- Academic holds block orientation and later phases
- Administrative holds block provisioning and completion

### Payment Integration
- Enrollment deposit payments automatically update student records
- Payment status changes trigger audit log entries
- Failed payments can generate automatic holds

### Document Verification
- Documents start in "pending" status
- Manual verification required to approve/reject
- Expired documents may need re-submission

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application and configuration
├── database.py          # In-memory data store
├── models.py           # Data model definitions
├── schemas.py          # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Environment Variables
- `APP_BASE_PATH` - Base path for API endpoints (default: empty)
- `DEBUG` - Enable debug mode (default: false)
- `LOG_LEVEL` - Logging level (default: info)

### Adding New Features
1. Update schemas in `src/schemas.py`
2. Add business logic to `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update seed data if needed

## Compliance & Auditing

The system maintains comprehensive audit logs for:
- All student record changes
- Phase transitions and approvals
- Payment processing events
- Document uploads and verification
- Hold creation and resolution

Audit logs include:
- Timestamp of action
- User/system performing action
- Entity type and ID affected
- Before/after values for changes
- Additional context/notes

## Security Considerations

- Input validation via Pydantic schemas
- CORS configuration for cross-origin requests
- File upload validation for documents
- Audit logging for all sensitive operations

## Limitations

- In-memory storage (data lost on restart)
- No authentication/authorization implemented
- Simulated payment processing (no real payment gateway)
- Document storage simulation (no actual file storage)

For production use, consider:
- Persistent database storage (PostgreSQL recommended)
- Authentication system (JWT, OAuth2, etc.)
- Real payment gateway integration (Stripe, etc.)
- Cloud file storage (AWS S3, etc.)
- Enhanced security measures