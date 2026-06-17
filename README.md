# Exam Tracking System API

API for student exam registration, tracking, and results management.

## Features

- Student registration and authentication
- Exam management (create, update, delete, publish)
- Exam registration for students
- Result entry and publishing
- Dashboard statistics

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

3. Access the API at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t exam-tracking-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 exam-tracking-system
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register a new student
- `POST /api/v1/auth/login` - Login and get access token

### Students
- `GET /api/v1/students` - List all students
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Exams
- `GET /api/v1/exams` - List all exams
- `POST /api/v1/exams` - Create new exam
- `GET /api/v1/exams/{id}` - Get exam details
- `PUT /api/v1/exams/{id}` - Update exam
- `DELETE /api/v1/exams/{id}` - Delete exam

### Registrations
- `GET /api/v1/registrations` - List registrations
- `POST /api/v1/registrations` - Register student for exam
- `GET /api/v1/registrations/{id}` - Get registration details
- `PUT /api/v1/registrations/{id}` - Update registration status
- `DELETE /api/v1/registrations/{id}` - Cancel registration

### Results
- `GET /api/v1/results` - List results
- `POST /api/v1/results` - Create result
- `GET /api/v1/results/{id}` - Get result details
- `PUT /api/v1/results/{id}` - Update result
- `DELETE /api/v1/results/{id}` - Delete result
- `POST /api/v1/results/{id}/publish` - Publish result

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health Check
- `GET /api/v1/health` - Health check endpoint

## Sample Data

The application comes pre-seeded with sample data:

### Students
- john.smith@university.edu (active, Computer Science)
- sarah.johnson@university.edu (active, Data Science)
- michael.brown@university.edu (pending, Mathematics)
- emily.davis@university.edu (active, Computer Science)

### Exams
- CS101-FINAL - Introduction to Programming Final (published)
- CS201-MID - Data Structures Midterm (published)
- MATH101-FINAL - Calculus I Final (completed)
- CS301-ML - Machine Learning Basics (draft)

All sample users have password: `password123`

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`