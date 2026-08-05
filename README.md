# Recruitment Automation API

API for internal job posting, application screening, interview scheduling, and offer management.

## Features

- **Job Requisitions**: Create and manage job postings with approval workflow
- **Applications**: Handle candidate applications with screening capabilities  
- **Interviews**: Schedule and track interviews with feedback collection
- **Offers**: Create and manage job offers with approval and response tracking

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000/api/v1
   - Health check: http://localhost:8000/api/v1/health
   - Interactive docs: http://localhost:8000/docs

### Docker

1. **Build and run**:
   ```bash
   docker build -t recruitment-api .
   docker run -p 8000:8000 recruitment-api
   ```

## API Endpoints

### Job Requisitions
- `GET /api/v1/job-requisitions` - List job requisitions (filterable by status, department)
- `POST /api/v1/job-requisitions` - Create new job requisition
- `GET /api/v1/job-requisitions/{id}` - Get job requisition details
- `PUT /api/v1/job-requisitions/{id}` - Update job requisition
- `POST /api/v1/job-requisitions/{id}/approve` - Approve job requisition

### Applications
- `GET /api/v1/applications` - List applications (filterable by job, status)
- `POST /api/v1/applications` - Submit new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `POST /api/v1/applications/{id}/screening` - Screen application

### Interviews
- `GET /api/v1/interviews` - List interviews (filterable by application, status, date range)
- `POST /api/v1/interviews` - Schedule new interview
- `GET /api/v1/interviews/{id}` - Get interview details
- `PUT /api/v1/interviews/{id}` - Update interview
- `POST /api/v1/interviews/{id}/feedback` - Submit interview feedback

### Offers
- `GET /api/v1/offers` - List offers (filterable by application, status)
- `POST /api/v1/offers` - Create new offer
- `GET /api/v1/offers/{id}` - Get offer details
- `PUT /api/v1/offers/{id}` - Update offer
- `POST /api/v1/offers/{id}/approve` - Approve offer (hiring manager)
- `POST /api/v1/offers/{id}/respond` - Respond to offer (candidate)

## Business Logic

### Job Requisition Workflow
Job requisitions follow an approval workflow:
1. **DRAFT** → Create initial requisition
2. **HM_REVIEW** → Hiring manager review
3. **HR_REVIEW** → HR review
4. **RECRUITER_REVIEW** → Recruiter review
5. **PUBLISHED** → Live job posting
6. **CLOSED** → Job closed

### Application Screening
Applications start in **PENDING** status and can be screened to:
- **APPROVED** - Move to interview stage
- **REJECTED** - Application declined
- **PENDING_INFO** - Additional information needed

### Interview Management
- Schedule interviews for approved applications
- Collect structured feedback with ratings (1-5 scale)
- Track recommendations (STRONG_PASS to STRONG_REJECT)
- Support multiple interview types (PHONE, VIDEO, IN_PERSON, TECHNICAL, PANEL)

### Offer Process
1. **PENDING_APPROVAL** - Awaiting hiring manager approval
2. **APPROVED** - Ready to extend to candidate
3. **EXTENDED** - Sent to candidate
4. **ACCEPTED/DECLINED** - Candidate response
5. **EXPIRED** - Offer expired

## Sample Data

The application includes sample data for testing:
- 3 job requisitions across different departments
- Multiple applications in various screening stages
- Scheduled and completed interviews with feedback
- Offers in different approval states

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-memory storage** - Simple dict-based data store
- **Uvicorn** - ASGI server for production deployment

## Environment Variables

Configure via `.env` file:
```bash
APP_BASE_PATH=/recruitment-api  # Optional base path
ENVIRONMENT=development         # Environment name
```

## Development

The application uses an in-memory data store that persists for the application lifetime. Data is automatically seeded on startup with realistic sample records.

For production deployment, consider integrating with a proper database system while maintaining the same API interface.