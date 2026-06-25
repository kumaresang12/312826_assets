# Form Workflow Migration API

API for managing user profiles, beneficiaries, and workflow validations in the Angular-to-Python migration project.

## Features

- **User Profiles**: Create, read, update, and delete user profiles with validation
- **Beneficiaries**: Manage beneficiaries associated with profiles, with percentage allocation constraints
- **Workflow Submissions**: Track form submissions with status management
- **Async Validations**: Email uniqueness and phone format validation endpoints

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t form-workflow-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 form-workflow-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Profiles
- `GET /api/v1/profiles` - List all profiles (with filtering, sorting, pagination)
- `POST /api/v1/profiles` - Create a new profile
- `GET /api/v1/profiles/{profile_id}` - Get a specific profile
- `PUT /api/v1/profiles/{profile_id}` - Update a profile
- `DELETE /api/v1/profiles/{profile_id}` - Delete a profile
- `POST /api/v1/profiles/{profile_id}/validate-email` - Validate email uniqueness
- `POST /api/v1/profiles/{profile_id}/validate-phone` - Validate phone format

### Beneficiaries
- `GET /api/v1/beneficiaries` - List all beneficiaries (with filtering, sorting, pagination)
- `POST /api/v1/beneficiaries` - Create a new beneficiary
- `GET /api/v1/beneficiaries/{beneficiary_id}` - Get a specific beneficiary
- `PUT /api/v1/beneficiaries/{beneficiary_id}` - Update a beneficiary
- `DELETE /api/v1/beneficiaries/{beneficiary_id}` - Delete a beneficiary

### Workflow Submissions
- `GET /api/v1/workflow-submissions` - List workflow submissions (with filtering, sorting, pagination)
- `POST /api/v1/workflow-submissions` - Create a workflow submission
- `GET /api/v1/workflow-submissions/{submission_id}` - Get a specific submission
- `PATCH /api/v1/workflow-submissions/{submission_id}/status` - Update submission status

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Business Rules

1. **Email Uniqueness**: Each profile must have a unique email address
2. **Phone Format**: Phone numbers must be in E.164 format (`+[country code][number]`)
3. **Date of Birth**: Must be a date in the past
4. **Beneficiary Percentages**: Total percentage for a profile's beneficiaries cannot exceed 100%
5. **Profile Status Transitions**:
   - `pending` → `active`
   - `active` ↔ `inactive`
6. **Cascade Delete**: Deleting a profile removes all associated beneficiaries

## Sample Data

The API is pre-populated with sample data including:
- 3 user profiles (John Smith, Sarah Johnson, Michael Williams)
- 4 beneficiaries with various relationships
- 3 workflow submissions in different states

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |