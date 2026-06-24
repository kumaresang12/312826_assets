# Hospital Clinical Workflow API

API for hospital clinical workflows including patient management, clinical notes, tasks, and medication tracking.

## Features

- **Patient Management**: Track patients with MRN, demographics, department assignment, and status
- **Department Management**: Organize hospital departments with staff and patient counts
- **Staff Management**: Manage doctors, nurses, and support staff with roles and departments
- **Clinical Notes**: Document admission, progress, discharge, and consultation notes
- **Task Management**: Assign and track clinical tasks with priorities and due dates
- **Medication Tracking**: Manage medication orders and administration records
- **Dashboard**: View summary statistics across all modules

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
docker build -t hospital-clinical-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-clinical-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Departments
- `GET /api/v1/departments` - List departments
- `POST /api/v1/departments` - Create department
- `GET /api/v1/departments/{id}` - Get department
- `PUT /api/v1/departments/{id}` - Update department
- `DELETE /api/v1/departments/{id}` - Delete department

### Staff
- `GET /api/v1/staff` - List staff members
- `POST /api/v1/staff` - Create staff member
- `GET /api/v1/staff/{id}` - Get staff member
- `PUT /api/v1/staff/{id}` - Update staff member
- `DELETE /api/v1/staff/{id}` - Delete staff member

### Patients
- `GET /api/v1/patients` - List patients
- `POST /api/v1/patients` - Create patient
- `GET /api/v1/patients/{id}` - Get patient
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Delete patient

### Clinical Notes
- `GET /api/v1/clinical-notes` - List clinical notes
- `POST /api/v1/clinical-notes` - Create clinical note
- `GET /api/v1/clinical-notes/{id}` - Get clinical note
- `PUT /api/v1/clinical-notes/{id}` - Update clinical note
- `DELETE /api/v1/clinical-notes/{id}` - Delete clinical note

### Tasks
- `GET /api/v1/tasks` - List tasks
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{id}` - Get task
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `PATCH /api/v1/tasks/{id}/status` - Update task status

### Medications
- `GET /api/v1/medications` - List medications
- `POST /api/v1/medications` - Create medication
- `GET /api/v1/medications/{id}` - Get medication
- `PUT /api/v1/medications/{id}` - Update medication
- `DELETE /api/v1/medications/{id}` - Delete medication

### Medication Administrations
- `GET /api/v1/medication-administrations` - List administrations
- `POST /api/v1/medication-administrations` - Record administration
- `GET /api/v1/medication-administrations/{id}` - Get administration
- `PUT /api/v1/medication-administrations/{id}` - Update administration

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard statistics

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage. Data is pre-seeded with sample departments, staff, patients, clinical notes, tasks, and medications on startup. Data is not persisted between restarts.

## License

MIT