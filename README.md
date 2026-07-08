# Student Portal API

A comprehensive API for student grades, transcripts, and administrative management built with FastAPI.

## Features

### Student Features
- **Authentication**: Secure login with email or student ID
- **Dashboard**: View current semester GPA, cumulative stats, and grade distribution
- **Grades**: Filter and paginate through all grades by semester or course
- **Transcript**: Complete academic record with semester breakdowns
- **PDF Download**: Official transcript download functionality

### Administrative Features
- **Student Management**: Search, filter, and manage student records
- **File Uploads**: CSV/Excel grade file validation and processing
- **Publication Control**: Schedule or immediately publish grade results
- **Dashboard**: System statistics and health monitoring
- **Reports**: Publication history and analytics

### Security Features
- Password hashing with salt
- Account lockout after failed attempts
- JWT-like token authentication
- Input validation and sanitization
- Audit logging for sensitive operations

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t student-portal-api .
docker run -p 8000:8000 student-portal-api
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
- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Sample Data

The application includes sample data for testing:

### Test Student Account
- **Email**: `alice.johnson@university.edu`  
- **Password**: `SecurePass123!`
- **Student ID**: `STUD-000001`

### Test Admin Account  
- **Email**: `admin@university.edu`
- **Password**: `AdminPassword123!`
- **Admin ID**: `ADM-000001`

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User authentication
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/reset-password` - Password reset request

### Student Endpoints
- `GET /api/v1/students/dashboard` - Student dashboard data
- `GET /api/v1/students/grades` - Grade history with filtering
- `GET /api/v1/students/transcript` - Complete transcript
- `GET /api/v1/students/transcript/download` - PDF transcript

### Admin - Student Management
- `GET /api/v1/admin/students` - List all students
- `GET /api/v1/admin/students/{id}` - Student details
- `PUT /api/v1/admin/students/{id}` - Update student
- `POST /api/v1/admin/students/{id}/reset-password` - Reset password

### Admin - File Management
- `POST /api/v1/admin/uploads` - Upload grade files
- `GET /api/v1/admin/uploads` - Upload history
- `GET /api/v1/admin/uploads/{id}` - Upload details
- `POST /api/v1/admin/uploads/{id}/publish` - Publish grades

### Admin - Dashboard & Reports
- `GET /api/v1/admin/dashboard` - Admin dashboard
- `GET /api/v1/admin/reports/publication-history` - Publication report

## Configuration

Copy `.env.example` to `.env` and configure:

```bash
# Application base path (for reverse proxy deployment)
APP_BASE_PATH="/student-portal"

# Security settings
JWT_SECRET_KEY="your-secret-key-here"

# File upload limits
MAX_UPLOAD_SIZE=10485760  # 10MB
```

## Data Storage

This implementation uses **in-memory storage** for demonstration purposes. Data is lost when the application restarts. For production use, integrate with a proper database like PostgreSQL.

## File Upload Format

The system accepts CSV files with the following columns:
- `student_id`: Student identifier
- `course_code`: Course code (e.g., "CS101") 
- `course_title`: Full course name
- `semester`: Semester (Fall/Spring/Summer)
- `academic_year`: Academic year (e.g., "2023")
- `grade`: Letter grade (A/B/C/D/F/I/W)
- `credits`: Credit hours (1-6)
- `midterm_score`: Midterm score (0-100, optional)
- `final_score`: Final exam score (0-100, optional)
- `project_score`: Project score (0-100, optional)
- `participation_score`: Participation score (0-100, optional)

## Security Considerations

### Password Requirements
- Minimum 12 characters
- Must include uppercase, lowercase, digit, and special character
- Stored using SHA-256 with salt

### Account Protection  
- Account locks after 5 failed login attempts
- 30-minute lockout period
- Session tokens expire automatically

### Data Validation
- All input validated using Pydantic models
- File uploads scanned for malicious content
- SQL injection prevention (when using real database)

## Production Deployment

### Environment Variables
Set the following in production:
```bash
DEBUG=false
JWT_SECRET_KEY="secure-random-key"
APP_BASE_PATH="/student-portal"
```

### Reverse Proxy Setup (nginx)
```nginx
location /student-portal/ {
    proxy_pass http://localhost:8000/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

### Health Monitoring
The `/api/v1/health` endpoint returns system status for monitoring tools.

## Development

### Project Structure
```
src/
├── __init__.py          # Package initialization  
├── database.py          # In-memory data store
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── main.py              # FastAPI application setup
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py  
    └── core.py          # Business logic and data operations
```

### Adding New Features

1. **New Endpoint**: Add route to `src/routes/api.py`
2. **Business Logic**: Implement in `src/services/core.py`  
3. **Request/Response**: Define schemas in `src/schemas.py`
4. **Data Model**: Add to store collections in `src/models.py`

### Testing

```bash
# Install test dependencies
pip install pytest httpx

# Run tests
pytest
```

## License

This project is licensed under the MIT License - see the LICENSE file for details.