# Exam Tracking System API

API for managing student exams, registrations, and results.

## Features

- Student management with status tracking
- Exam scheduling and configuration
- Exam registration with eligibility validation
- Result tracking with automatic grade calculation
- Dashboard statistics

## Setup

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t exam-tracking-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 exam-tracking-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Register a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student profile
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Exams
- `GET /api/v1/exams` - List exams with filtering and pagination
- `POST /api/v1/exams` - Create a new exam
- `GET /api/v1/exams/{exam_id}` - Get exam details
- `PUT /api/v1/exams/{exam_id}` - Update an exam
- `DELETE /api/v1/exams/{exam_id}` - Delete an exam

### Registrations
- `GET /api/v1/registrations` - List registrations with filtering
- `POST /api/v1/registrations` - Register a student for an exam
- `GET /api/v1/registrations/{registration_id}` - Get registration details
- `PUT /api/v1/registrations/{registration_id}` - Update registration status
- `DELETE /api/v1/registrations/{registration_id}` - Cancel a registration

### Results
- `GET /api/v1/results` - List results with filtering
- `POST /api/v1/results` - Enter exam result
- `GET /api/v1/results/{result_id}` - Get result details
- `PUT /api/v1/results/{result_id}` - Update exam result
- `DELETE /api/v1/results/{result_id}` - Delete a result

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This application uses in-memory storage. Data is seeded with sample records on startup and will be reset when the application restarts.

## Grade Calculation

Grades are automatically calculated based on percentage scores:
- A: ≥90%
- B: ≥80%
- C: ≥70%
- D: ≥60%
- F: <60%