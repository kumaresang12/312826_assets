# Student Attendance Report API

A FastAPI-based REST API for managing student attendance, classes, and generating reports.

## Features

- **Authentication**: JWT-based login for admin and teacher users
- **User Management**: Create and manage admin and teacher accounts
- **Class Management**: Organize students into classes with teacher assignments
- **Student Management**: Track student information and enrollment
- **Attendance Tracking**: Mark and update daily attendance records
- **Dashboard**: Real-time statistics and trends visualization
- **Reporting**: Generate attendance summaries and export reports

## Quick Start

### Using Docker (Recommended)

1. **Build and run the container**:
   ```bash
   docker build -t student-attendance-api .
   docker run -p 8000:8000 student-attendance-api
   ```

2. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

## Default Credentials

The system comes pre-seeded with sample data:

- **Admin Account**: admin@school.com / admin123
- **Teacher Account**: john.smith@school.com / teacher123
- **Teacher Account**: sarah.johnson@school.com / teacher123

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login

### Dashboard
- `GET /api/v1/dashboard/stats` - Dashboard statistics
- `GET /api/v1/dashboard/trends` - Attendance trends

### Classes
- `GET /api/v1/classes` - List classes
- `POST /api/v1/classes` - Create class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class

### Students
- `GET /api/v1/students` - List students (paginated)
- `POST /api/v1/students` - Create student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Attendance
- `GET /api/v1/attendance` - List attendance records (paginated)
- `POST /api/v1/attendance` - Mark attendance
- `PUT /api/v1/attendance/{id}` - Update attendance record

### Reports
- `GET /api/v1/reports/attendance-summary` - Generate attendance summary
- `POST /api/v1/reports/export` - Export reports (PDF/Excel)

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

## Data Models

### User
- Admin and Teacher roles
- Email-based authentication
- Active status management

### Class
- Grade and section organization
- Teacher assignment
- Room and capacity management

### Student
- Class enrollment
- Contact information
- Attendance statistics

### Attendance Record
- Daily attendance tracking
- Status: present, absent, leave
- Optional notes and audit trail

## Business Rules

- Roll numbers must be unique within each class
- Only one attendance record per student per date
- Teachers can only access their assigned classes
- Admins have full system access
- Cannot mark attendance for future dates
- Attendance percentages calculated in real-time

## Configuration

Copy `.env.example` to `.env` and configure:

```bash
# Application base path (for reverse proxy)
APP_BASE_PATH="/attendance"

# JWT settings (change in production)
JWT_SECRET="your-secret-key"
JWT_ALGORITHM="HS256"

# CORS settings
CORS_ORIGINS="*"
```

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based persistence
- **JWT Authentication**: Secure token-based auth
- **RESTful API**: Standard HTTP methods and status codes

## Development

### Project Structure
```
src/
├── main.py           # FastAPI application setup
├── schemas.py        # Pydantic models
├── database.py       # In-memory storage
├── models.py         # Entity definitions
├── routes/
│   └── api.py        # API route handlers
└── services/
    └── core.py       # Business logic
```

### Testing
Access the interactive API documentation at `/docs` to test all endpoints.

### Sample Data
The application includes realistic sample data:
- 3 users (1 admin, 2 teachers)
- 3 classes across different grades
- 7 students with varied enrollment
- 5 days of attendance history

## Production Deployment

1. **Set strong JWT secrets** in production environment
2. **Configure CORS** for your frontend domain
3. **Use HTTPS** for all API communication
4. **Consider persistent storage** for production data
5. **Implement backup/restore** procedures
6. **Monitor API performance** and usage

## Support

For issues or questions:
1. Check the API documentation at `/docs`
2. Review the sample data and test with default credentials
3. Verify environment configuration in `.env`