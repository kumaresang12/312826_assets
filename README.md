# Student Onboarding Platform API

A comprehensive student registration and course enrollment management system with admin approval workflow.

## Features

- **User Management**: Student and admin user accounts with SSO support (Google, Microsoft)
- **Student Profiles**: Comprehensive student information management
- **Course Management**: Full course catalog with enrollment capacity tracking  
- **Enrollment Workflow**: Request-based enrollment with admin approval process
- **Audit Logging**: Complete activity tracking for compliance and monitoring

## Quick Start

### Local Development

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd student-onboarding-platform
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000
   - Interactive Docs: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker Deployment

```bash
docker build -t student-onboarding-platform .
docker run -p 8000:8000 student-onboarding-platform
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login with credentials or SSO
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout user

### User Management
- `GET /api/v1/users` - List users (admin only)
- `POST /api/v1/users` - Create user account (admin only) 
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user account
- `DELETE /api/v1/users/{id}` - Delete user (admin only)
- `POST /api/v1/users/bulk` - Bulk create users from CSV (admin only)

### Student Profiles
- `GET /api/v1/profiles` - List student profiles
- `GET /api/v1/profiles/{id}` - Get profile details
- `PUT /api/v1/profiles/{id}` - Update profile
- `GET /api/v1/profiles/me` - Get current user's profile
- `POST /api/v1/profiles/me` - Create profile for current user
- `PUT /api/v1/profiles/me` - Update current user's profile

### Course Management
- `GET /api/v1/courses` - List available courses
- `POST /api/v1/courses` - Create course (admin only)
- `GET /api/v1/courses/{id}` - Get course details
- `PUT /api/v1/courses/{id}` - Update course (admin only)
- `DELETE /api/v1/courses/{id}` - Delete course (admin only)

### Enrollment Management
- `GET /api/v1/enrollment-requests` - List enrollment requests
- `POST /api/v1/enrollment-requests` - Request course enrollment
- `GET /api/v1/enrollment-requests/{id}` - Get enrollment request details
- `PATCH /api/v1/enrollment-requests/{id}` - Approve/reject request (admin only)

### Active Enrollments
- `GET /api/v1/enrollments` - List active enrollments
- `GET /api/v1/enrollments/{id}` - Get enrollment details  
- `DELETE /api/v1/enrollments/{id}` - Withdraw from course

### Audit Logs
- `GET /api/v1/audit-logs` - View system activity logs (admin only)

## Sample Data

The application comes with pre-seeded sample data:

**Admin Account**:
- Email: admin@university.edu
- Password: admin123

**Student Accounts**:
- Email: john.doe@student.edu / Password: student123
- Email: jane.smith@student.edu / Password: student123
- Email: alice.johnson@gmail.com (Google SSO user)

**Sample Courses**:
- CS101: Introduction to Programming (Beginner)
- MATH201: Calculus II (Intermediate)  
- PHYS301: Quantum Mechanics (Advanced)
- CS202: Data Structures (Intermediate)

## Data Model

The system manages the following entities:

- **Users**: Student and admin accounts with authentication
- **Profiles**: Detailed student information and academic records
- **Courses**: Course catalog with capacity and scheduling
- **Enrollment Requests**: Approval workflow for course registration
- **Enrollments**: Active student-course relationships
- **Audit Logs**: System activity tracking

## Business Rules

- Only students can have profiles and request enrollments
- Course enrollment requires admin approval
- Course capacity limits are enforced during approval
- All system changes are logged for audit purposes
- Users can be deactivated but not permanently deleted
- SSO integration supports Google and Microsoft providers

## Configuration

Copy `.env.example` to `.env` and adjust settings:

```bash
cp .env.example .env
```

Key configuration options:
- `APP_BASE_PATH`: URL path prefix for deployment
- `HOST`: Server bind address  
- `PORT`: Server port number
- `DEBUG`: Enable debug logging

## Architecture

- **FastAPI**: Modern async web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based persistence
- **Modular Design**: Clean separation of routes, services, and schemas

The application uses an in-memory data store for simplicity and can be easily extended to use PostgreSQL, MongoDB, or other databases by replacing the storage layer.