# Medication Worklist API

HIPAA-compliant medication worklist and task management API for healthcare workflows.

## Features

- Task management with priority levels and status tracking
- Patient management with medical record numbers (MRN)
- Medication tracking with review workflows
- User workload management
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

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API:
- API Documentation: http://localhost:8000/docs
- Health Check: http://localhost:8000/api/v1/health

### Docker

1. Build the image:
```bash
docker build -t medication-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 medication-worklist-api
```

## API Endpoints

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete/cancel task
- `POST /api/v1/tasks/{task_id}/assign` - Assign task to user
- `PATCH /api/v1/tasks/{task_id}/status` - Update task status

### Patients
- `GET /api/v1/patients` - List patients
- `POST /api/v1/patients` - Create patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `GET /api/v1/patients/{patient_id}/medications` - List patient medications
- `POST /api/v1/patients/{patient_id}/medications` - Add medication

### Medications
- `GET /api/v1/medications/{medication_id}` - Get medication details
- `PUT /api/v1/medications/{medication_id}` - Update medication
- `DELETE /api/v1/medications/{medication_id}` - Discontinue medication
- `POST /api/v1/medications/{medication_id}/review` - Submit medication review

### Users
- `GET /api/v1/users` - List users
- `GET /api/v1/users/{user_id}` - Get user details
- `GET /api/v1/users/{user_id}/workload` - Get user workload summary

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Data Storage

This application uses in-memory storage for demonstration purposes. Data will be reset when the application restarts. The application seeds sample data on startup including:
- 4 healthcare users (physician, nurse, pharmacist, care coordinator)
- 3 patients with medical histories
- 5 medications across patients
- 5 tasks of various types and priorities