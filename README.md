# Student Recruitment Platform API

A comprehensive student recruitment platform with three-role authentication system supporting students, companies, and coordinators.

## Features

- **Multi-role Authentication**: Students, companies, and coordinators with role-specific functionality
- **Student Profiles**: Complete profile management with skills, education, and experience tracking
- **Job Management**: Companies can post, manage, and track job applications
- **Application System**: Students can apply to jobs with status tracking throughout the process
- **Company Verification**: Coordinator approval system for company accounts
- **Analytics Dashboard**: Real-time insights into platform usage and placement rates
- **Notification System**: Keep users informed of application updates and platform activity

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login

### Students
- `GET /api/v1/students` - List students with filtering and search
- `GET /api/v1/students/{id}` - Get student profile
- `PUT /api/v1/students/{id}` - Update student profile

### Jobs
- `GET /api/v1/jobs` - List job postings with filtering
- `POST /api/v1/jobs` - Create job posting
- `GET /api/v1/jobs/{id}` - Get job details
- `PUT /api/v1/jobs/{id}` - Update job posting
- `DELETE /api/v1/jobs/{id}` - Delete job posting

### Applications
- `GET /api/v1/applications` - List applications with filtering
- `POST /api/v1/applications` - Submit job application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application status
- `DELETE /api/v1/applications/{id}` - Withdraw application

### Companies
- `GET /api/v1/companies` - List companies
- `GET /api/v1/companies/{id}` - Get company profile
- `PUT /api/v1/companies/{id}` - Update company profile
- `PUT /api/v1/companies/{id}/verify` - Verify company (coordinator only)

### Analytics & Notifications
- `GET /api/v1/analytics/dashboard` - Dashboard analytics
- `GET /api/v1/notifications` - List user notifications
- `PUT /api/v1/notifications/{id}/mark-read` - Mark notification as read

## Quick Start

### Using Docker

1. **Build and run the container:**
   ```bash
   docker build -t student-recruitment-platform .
   docker run -p 8000:8000 student-recruitment-platform
   ```

2. **Access the API:**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the development server:**
   ```bash
   python app.py
   ```

3. **Access the API:**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

## Sample Data

The application includes comprehensive sample data:

- **Users**: Sample coordinator, students, and companies
- **Student Profiles**: Complete profiles with skills and education details
- **Companies**: Verified companies across different industries
- **Jobs**: Published job postings with various requirements
- **Applications**: Sample applications with different statuses
- **Notifications**: Welcome messages and status updates

## Architecture

- **Backend**: FastAPI with Pydantic for data validation
- **Storage**: In-memory dict storage for development
- **Authentication**: Simple token-based authentication
- **API Design**: RESTful API following OpenAPI 3.0.3 specification
- **Data Models**: User roles, student profiles, company profiles, jobs, applications, notifications

## User Roles

### Students
- Create and manage profile with education, skills, and experience
- Search and apply to job postings
- Track application status
- Receive notifications about application updates

### Companies
- Create and manage company profile
- Post and manage job listings
- Review and manage applications
- Track company metrics and analytics

### Coordinators
- Verify company accounts
- Monitor platform activity
- Access comprehensive analytics
- Manage system-wide settings

## Business Logic

- Students must have 50%+ profile completion to apply for jobs
- Companies must be verified to post jobs
- Application status workflow: submitted → reviewed → shortlisted → interview → accepted/rejected
- Automatic notifications for status changes and important events
- Duplicate application prevention
- Application deadline enforcement

## Development Notes

This is a development version using in-memory storage. For production use, integrate with a proper database system while maintaining the same API interface.