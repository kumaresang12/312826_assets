# Student Onboarding Platform API

API for managing student onboarding workflow, enrollment, and administrative tasks.

## Features

- **Student Management** - Create and manage student records with onboarding tracking
- **Document Submission** - Handle required document uploads and approvals
- **Housing Applications** - Process student housing requests and assignments
- **Advisor Appointments** - Schedule and manage meetings between students and advisors
- **Payment Processing** - Handle enrollment and housing deposit payments
- **Progress Tracking** - Monitor student onboarding completion status
- **Dashboard Analytics** - View statistics and completion metrics

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t student-onboarding-api .
docker run -p 8000:8000 student-onboarding-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI Spec**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## Key Endpoints

### Students
- `GET /api/v1/students` - List students with filtering
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `GET /api/v1/students/{id}/progress` - Get onboarding progress

### Documents
- `GET /api/v1/documents` - List documents
- `POST /api/v1/documents` - Upload document
- `PUT /api/v1/documents/{id}` - Update document status
- `DELETE /api/v1/documents/{id}` - Delete document

### Housing
- `GET /api/v1/housing/applications` - List housing applications
- `POST /api/v1/housing/applications` - Submit housing application
- `PUT /api/v1/housing/applications/{id}` - Update application

### Appointments
- `GET /api/v1/appointments` - List appointments
- `POST /api/v1/appointments` - Schedule appointment
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Advisors
- `GET /api/v1/advisors` - List advisors
- `GET /api/v1/advisors/{id}` - Get advisor details
- `GET /api/v1/advisors/{id}/advisees` - Get assigned students

### Payments
- `GET /api/v1/payments` - List payments
- `POST /api/v1/payments` - Process payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Models

### Student Status Flow
- `admitted` → `enrolled` → `completed`
- `withdrawn` (can transition from any status)

### Document Types
- `transcript` - Academic transcripts
- `immunization` - Health records
- `visa` - International student visas
- `photo_id` - Government-issued ID
- `other` - Additional documents

### Housing Preferences
- `dormitory` - Traditional residence halls
- `apartment` - Campus apartments
- `shared` - Shared accommodation
- `single` - Single occupancy

### Appointment Types
- `in_person` - Face-to-face meetings
- `video` - Online video calls
- `phone` - Phone conversations

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
# Application Configuration
APP_BASE_PATH=""

# Development Settings
DEBUG=false
LOG_LEVEL=info

# CORS Settings
ALLOWED_ORIGINS=*
```

## Architecture

- **Framework**: FastAPI with Pydantic v2
- **Storage**: In-memory dictionary (development)
- **Authentication**: None (add as needed)
- **Validation**: Automatic via Pydantic models
- **Documentation**: Auto-generated OpenAPI/Swagger

## Sample Data

The application includes sample data for testing:
- 3 advisors across different departments
- 4 students with various populations
- Document submissions for transcript/visa/immunization
- Housing applications for dormitory and apartment
- Scheduled appointments between students and advisors
- Payment records for enrollment and housing deposits

## Business Logic

### Student Progress Tracking
Progress is calculated based on 5 key onboarding tasks:
1. Accept admission offer
2. Pay enrollment deposit
3. Submit required documents (transcript, immunization, visa for international)
4. Submit housing application
5. Schedule advisor meeting

### Advisor Assignment
- Advisors have maximum advisee limits
- Current advisee count excludes withdrawn students
- Available advisors have capacity and are marked active

### Document Review Workflow
- Documents start in `pending` status
- Can be moved to `submitted`, `approved`, or `rejected`
- Review notes required for rejections
- Timestamps track review actions

### Payment Processing
- Simulated payment gateway integration
- Enrollment deposit payments update student status
- Transaction IDs generated for tracking
- Failed payments include failure reasons

## Development

The codebase follows FastAPI best practices:
- Pydantic models for request/response validation
- Dependency injection for database access
- Comprehensive error handling
- Consistent API patterns
- Automatic OpenAPI documentation

For production deployment, replace the in-memory storage with a proper database like PostgreSQL.