# Student Onboarding Workflow API

API for managing student onboarding with CSV uploads, validation checkpoints, and export workflows.

## Features

- **Upload Batches**: Upload CSV files with student records for bulk processing
- **Students**: Manage student records with validation and approval workflows
- **Programs**: Configure academic programs with eligibility requirements
- **Enrollment Terms**: Define enrollment periods and registration deadlines
- **Validation Checkpoints**: Automated data quality and eligibility validation
- **Dashboard**: View statistics and pending reviews

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t student-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-api
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Upload Batches
- `GET /api/v1/upload-batches` - List all upload batches
- `POST /api/v1/upload-batches` - Upload a CSV file for processing
- `GET /api/v1/upload-batches/{id}` - Get upload batch details
- `DELETE /api/v1/upload-batches/{id}` - Delete an upload batch
- `POST /api/v1/upload-batches/{id}/reprocess` - Reprocess a failed batch

### Students
- `GET /api/v1/students` - List all students with filtering
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student record
- `POST /api/v1/students/{id}/approve` - Approve a student
- `POST /api/v1/students/{id}/reject` - Reject a student
- `GET /api/v1/students/{id}/validations` - Get validation results
- `POST /api/v1/students/{id}/validations/{validation_id}/override` - Override a validation

### Programs
- `GET /api/v1/programs` - List all programs
- `POST /api/v1/programs` - Create a new program
- `GET /api/v1/programs/{id}` - Get program details
- `PUT /api/v1/programs/{id}` - Update a program
- `DELETE /api/v1/programs/{id}` - Delete a program

### Enrollment Terms
- `GET /api/v1/enrollment-terms` - List all enrollment terms
- `POST /api/v1/enrollment-terms` - Create a new term
- `GET /api/v1/enrollment-terms/{id}` - Get term details
- `PUT /api/v1/enrollment-terms/{id}` - Update a term
- `DELETE /api/v1/enrollment-terms/{id}` - Delete a term

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-uploads` - Get recent upload batches
- `GET /api/v1/dashboard/pending-reviews` - Get students pending review

## CSV Upload Format

Required columns for student upload CSV:
- `student_id` - Unique student identifier
- `first_name` - Student's first name
- `last_name` - Student's last name
- `email` - Student's email address
- `date_of_birth` - Date of birth (YYYY-MM-DD format)
- `citizenship_status` - Citizenship status
- `program_code` - Program code (must exist in system)
- `enrollment_term_code` - Enrollment term code (must exist in system)

Optional columns:
- `phone` - Contact phone number

## Validation Rules

### Data Quality Checkpoint
- **REQ_FIELD_CHECK**: All required fields must be present
- **EMAIL_FORMAT**: Email must be in valid format
- **DUPLICATE_STUDENT_ID**: Student ID must be unique
- **DUPLICATE_EMAIL**: Email must be unique

### Eligibility Checkpoint
- **AGE_REQUIREMENT**: Student age must meet program requirements (overridable)
- **CITIZENSHIP_RESTRICTION**: Citizenship must be allowed for program (overridable)
- **GPA_THRESHOLD**: GPA must meet minimum requirement (overridable)
- **ENROLLMENT_CAPACITY**: Program must have available capacity

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes