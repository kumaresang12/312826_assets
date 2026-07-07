# Student Enrollment Platform API

A FastAPI-based REST API for managing student enrollment in cohorts and courses.

## Features

- **User Management**: Admin, Faculty, and Student roles
- **Cohort Management**: Create and manage student cohorts with enrollment periods
- **Course Management**: Create courses with prerequisites and capacity limits
- **Enrollment Cart**: Students can build course selections before submitting
- **Enrollment Review**: Faculty can approve/reject student enrollments
- **Dashboard**: Faculty dashboard with review metrics

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t student-enrollment-api .
docker run -p 8000:8000 student-enrollment-api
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

- OpenAPI/Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Sample Data

The application seeds with sample data on startup:

### Users
- **Admin**: admin@university.edu / password123
- **Faculty**: faculty@university.edu / password123  
- **Student 1**: student1@university.edu / password123
- **Student 2**: student2@university.edu / password123

### Cohorts
- Fall 2024 Computer Science (50 capacity)
- Spring 2025 Data Science (40 capacity)

### Courses
- CS101: Introduction to Computer Science (3 credits)
- CS201: Data Structures and Algorithms (4 credits, requires CS101)
- CS301: Database Systems (3 credits)
- DS101: Introduction to Data Science (3 credits)

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login

### Student Operations  
- `GET /api/v1/students/me/cohort` - Get assigned cohort
- `GET /api/v1/students/me/cart` - Get enrollment cart
- `GET /api/v1/students/me/enrollments` - Get enrollment history

### Cohort & Course Discovery
- `GET /api/v1/cohorts/{cohort_id}/courses` - Get courses for cohort

### Cart Management
- `POST /api/v1/cart/items` - Add course to cart
- `DELETE /api/v1/cart/items/{item_id}` - Remove from cart

### Enrollment Process
- `POST /api/v1/enrollments/submit` - Submit cart for review

### Faculty Review
- `GET /api/v1/faculty/dashboard` - Review dashboard metrics
- `GET /api/v1/faculty/enrollments` - Get enrollments to review
- `PATCH /api/v1/enrollments/{enrollment_id}/review` - Approve/reject enrollment

### Admin Management
- `GET /api/v1/admin/cohorts` - List cohorts
- `POST /api/v1/admin/cohorts` - Create cohort
- `PUT /api/v1/admin/cohorts/{cohort_id}` - Update cohort
- `GET /api/v1/admin/courses` - List courses
- `POST /api/v1/admin/courses` - Create course
- `PUT /api/v1/admin/courses/{course_id}` - Update course
- `GET /api/v1/admin/users` - List users
- `POST /api/v1/admin/users` - Create user

## Business Rules

- Students must be assigned to a cohort to enroll
- Maximum 6 courses per enrollment cart
- Prerequisites must be satisfied for course enrollment
- Enrollment periods enforce when students can register
- Faculty can approve, reject, or conditionally approve enrollments
- All status changes require feedback from reviewers

## Data Storage

This implementation uses in-memory storage with automatic seeding. Data persists only during application runtime.

## Environment Variables

- `APP_BASE_PATH`: Base path for API routes (default: empty)
- `DEBUG`: Enable debug mode (default: false)
- `ENVIRONMENT`: Deployment environment (default: production)