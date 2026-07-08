# Student Results Management API

API for managing student exam results with lookup, admin upload, and publishing workflow.

## Features

- **Student Result Lookup**: Students can lookup their results using roll number and date of birth
- **Result Publication Management**: Admin can create, update, and manage result publications
- **CSV Upload & Validation**: Upload student results via CSV with comprehensive validation
- **Publishing Workflow**: Draft → Validated → Published workflow with scheduling support
- **Emergency Unpublish**: Unpublish results within 24 hours if needed
- **Audit Logging**: Complete audit trail of all actions and lookups

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t student-results-api .
docker run -p 8000:8000 student-results-api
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
- **API Docs**: `http://localhost:8000/docs` (Swagger UI)
- **ReDoc**: `http://localhost:8000/redoc`

## API Endpoints

### Student Operations
- `POST /api/v1/students/lookup` - Look up student result

### Result Publication Management
- `GET /api/v1/results` - List result publications
- `POST /api/v1/results` - Create new result publication
- `GET /api/v1/results/{id}` - Get result publication details
- `PUT /api/v1/results/{id}` - Update result publication
- `DELETE /api/v1/results/{id}` - Delete result publication (DRAFT only)

### File Upload & Validation
- `POST /api/v1/results/{id}/upload` - Upload CSV file
- `POST /api/v1/results/{id}/validate` - Validate uploaded data

### Publishing Workflow
- `POST /api/v1/results/{id}/publish` - Publish or schedule results
- `POST /api/v1/results/{id}/unpublish` - Emergency unpublish results

### Audit & Monitoring
- `GET /api/v1/audit-logs` - Get audit logs
- `GET /api/v1/health` - Health check

## CSV Upload Format

When uploading student results, use CSV with these columns:

```csv
roll_number,name,date_of_birth,gender,category,physics_score,chemistry_score,biology_score,percentile,all_india_rank,state_rank,category_rank
NEET001234,Arjun Kumar,2001-05-15,M,GENERAL,165,170,175,99.85,156,12,156
NEET005678,Priya Sharma,2002-08-22,F,OBC,155,160,165,98.45,1245,89,234
```

### CSV Validation Rules

- **roll_number**: 6-12 characters, unique within publication
- **scores**: Integer values (Physics/Chemistry/Biology: 0-180)
- **total_score**: Automatically calculated, must equal sum of subject scores
- **percentile**: Decimal 0.00-100.00
- **date_of_birth**: YYYY-MM-DD format
- **category**: GENERAL, OBC, SC, ST
- **gender**: M, F, O

## Business Rules

### Publication Status Flow
1. **DRAFT** → Create and edit publication
2. **VALIDATED** → CSV uploaded and validated successfully  
3. **SCHEDULED** → Scheduled for future publishing
4. **PUBLISHED** → Results are live and searchable
5. **UNPUBLISHED** → Emergency unpublish (within 24 hours)

### Security & Rate Limiting
- Student lookup limited to published results only
- Complete audit trail for all operations
- IP address and user agent logging
- Emergency unpublish only within 24 hours

### Data Storage
This implementation uses in-memory storage for development. For production:
- Replace with PostgreSQL or similar database
- Add Redis for caching and rate limiting
- Implement proper file storage (S3, etc.)
- Add authentication and authorization

## Sample Data

The application comes pre-seeded with sample data:
- 2 result publications (1 published, 1 draft)
- 3 student results in the published publication
- Audit logs for creation events

Try looking up student result with:
- Roll Number: `NEET001234`
- Date of Birth: `2001-05-15`

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
# Base path for the application (leave empty for root)
APP_BASE_PATH=

# Application settings  
DEBUG=false
```

## Health Check

```bash
curl http://localhost:8000/api/v1/health
```

Response:
```json
{
  "status": "healthy"
}