# AWS Migration Tracker API

API for tracking and managing AWS cloud migration projects, applications, and tasks.

## Features

- **Application Management**: Track applications being migrated to AWS with wave assignments, status tracking, and completion dates
- **Task Management**: Manage migration tasks with priorities, assignees, and due dates
- **Dashboard Analytics**: View migration progress summaries and wave-based progress statistics
- **In-Memory Storage**: Fast, lightweight storage for development and testing

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository and navigate to the project directory

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t aws-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 aws-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration summary statistics
- `GET /api/v1/dashboard/wave-progress` - Get progress by migration wave

## Migration Waves

- **WAVE_0**: Foundation (Weeks 1-2) - Infrastructure setup
- **WAVE_1**: Quick Wins (Weeks 3-6) - Simple applications
- **WAVE_2A**: Core Applications (Weeks 5-8) - Business-critical apps
- **WAVE_2B**: Complex Applications (Weeks 5-8) - High-complexity apps
- **WAVE_3**: Final Migration (Weeks 9-12) - Remaining applications

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Sample Data

The application automatically seeds sample data on startup including:
- 5 sample applications across different migration waves
- 7 sample tasks with various statuses and priorities