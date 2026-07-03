# Campus Recruitment Platform API

A FastAPI-based platform for managing campus recruitment activities including student profiles, company registration, job postings, applications, and interview scheduling.

## Features

- **Student Management**: Create and manage student profiles with academic information, skills, and portfolio links
- **Company Registration**: Companies can register and manage their profiles and job postings  
- **Job Postings**: Create, update, and manage job opportunities with detailed requirements and filters
- **Application Tracking**: Students can apply to jobs and companies can manage application status
- **Interview Scheduling**: Schedule, manage and track interview processes

## Quick Start

### Running with Docker

```bash
# Build and run the container
docker build -t campus-recruitment-platform .
docker run -p 8000:8000 campus-recruitment-platform
```

### Running Locally

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### API Documentation

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Overview

### Endpoints

**Students**
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student profile
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student profile

**Companies** 
- `GET /api/v1/companies` - List companies with filtering and pagination
- `POST /api/v1/companies` - Register new company
- `GET /api/v1/companies/{id}` - Get company details
- `PUT /api/v1/companies/{id}` - Update company profile

**Jobs**
- `GET /api/v1/jobs` - List job postings with filtering and pagination
- `POST /api/v1/jobs` - Create new job posting
- `GET /api/v1/jobs/{id}` - Get job details
- `PUT /api/v1/jobs/{id}` - Update job posting
- `DELETE /api/v1/jobs/{id}` - Delete job posting

**Applications**
- `GET /api/v1/applications` - List applications with filtering and pagination
- `POST /api/v1/applications` - Submit job application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application status

**Interviews**
- `GET /api/v1/interviews` - List interviews with filtering and pagination
- `POST /api/v1/interviews` - Schedule new interview
- `GET /api/v1/interviews/{id}` - Get interview details
- `PUT /api/v1/interviews/{id}` - Update interview details
- `DELETE /api/v1/interviews/{id}` - Cancel interview

### Sample Data

The application includes sample data for development and testing:
- 3 companies (TechCorp Solutions, StartupInc, Global Finance Corp)
- 3 students (Alice Johnson, Bob Smith, Carol Davis) 
- 3 job postings (Software Engineer Intern, Mobile App Developer, Business Analyst Intern)
- 2 applications and 1 interview

### Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **In-Memory Storage**: Uses Python dictionaries for data persistence during runtime
- **Pydantic**: Data validation and serialization using type hints
- **Modular Design**: Separated routes, schemas, and business logic for maintainability

### Project Structure

```
├── src/
│   ├── main.py              # FastAPI application and configuration
│   ├── database.py          # In-memory store management
│   ├── models.py            # Data model definitions
│   ├── schemas.py           # Pydantic request/response models
│   ├── routes/
│   │   └── api.py           # API route handlers
│   └── services/
│       └── core.py          # Business logic and CRUD operations
├── app.py                   # Application entry point
├── requirements.txt         # Python dependencies
├── Dockerfile              # Container configuration
└── README.md               # Documentation
```

### Environment Variables

Create a `.env` file based on `.env.example`:

- `APP_BASE_PATH`: Base path prefix for the API (optional)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

### Development

The application uses an in-memory data store that resets on restart. For production use, consider implementing persistent storage with a database like PostgreSQL.

Key business rules implemented:
- Email uniqueness for students and companies
- Prevention of duplicate job applications
- Salary range validation (max >= min)
- Future date validation for interview scheduling
- Cascade deletion for jobs -> applications -> interviews