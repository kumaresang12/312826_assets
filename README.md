# Compliance Training Management API

API for managing compliance training assignments, reminders, and learner progress.

## Features

- **Learner Management**: Create, update, and manage learners with population-based filtering
- **Course Management**: Define compliance courses with target populations and recurrence settings
- **Assignment Tracking**: Track training assignments with status, progress, and reminders
- **Exemption Handling**: Request and manage exemptions for compliance training
- **Notification System**: Log and track notifications sent to learners
- **Dashboard Statistics**: View compliance metrics and completion rates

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

### Docker

1. Build the image:
```bash
docker build -t compliance-training-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 compliance-training-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Learners
- `GET /api/v1/learners` - List learners with filtering
- `POST /api/v1/learners` - Create a new learner
- `GET /api/v1/learners/{learner_id}` - Get learner details
- `PUT /api/v1/learners/{learner_id}` - Update a learner
- `DELETE /api/v1/learners/{learner_id}` - Delete a learner

### Courses
- `GET /api/v1/courses` - List courses with filtering
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get course details
- `PUT /api/v1/courses/{course_id}` - Update a course
- `DELETE /api/v1/courses/{course_id}` - Delete a course

### Assignments
- `GET /api/v1/assignments` - List assignments with filtering
- `POST /api/v1/assignments` - Create a new assignment
- `GET /api/v1/assignments/{assignment_id}` - Get assignment details
- `PUT /api/v1/assignments/{assignment_id}` - Update an assignment
- `DELETE /api/v1/assignments/{assignment_id}` - Delete an assignment
- `POST /api/v1/assignments/{assignment_id}/complete` - Mark as completed

### Exemptions
- `GET /api/v1/exemptions` - List exemptions with filtering
- `POST /api/v1/exemptions` - Request a new exemption
- `GET /api/v1/exemptions/{exemption_id}` - Get exemption details
- `PUT /api/v1/exemptions/{exemption_id}` - Update an exemption
- `DELETE /api/v1/exemptions/{exemption_id}` - Delete an exemption

### Notifications
- `GET /api/v1/notifications` - List notifications with filtering
- `POST /api/v1/notifications` - Create a notification
- `GET /api/v1/notifications/{notification_id}` - Get notification details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get compliance statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Learner Populations
- new_hire
- people_manager
- finance_accounting
- it_security
- sales_customer_facing
- healthcare_clinical
- general_employee
- contractor_vendor

### Course Categories
- security
- privacy
- ethics
- safety
- regulatory
- hr_policy

### Assignment Statuses
- pending
- in_progress
- completed
- overdue
- exempted

### Exemption Types
- medical
- role_based
- technical
- extended_leave