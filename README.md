# Compliance Training Automation API

API for managing mandatory compliance training assignments, rules, and escalations.

## Features

- **Employee Management**: Manage employee records with department, role, and status tracking
- **Training Courses**: Create and manage compliance training courses with LMS integration
- **Assignment Management**: Assign training to employees with due dates and priority levels
- **Assignment Rules**: Automated rule engine for assigning training based on employee criteria
- **Dashboard Analytics**: Overview metrics including completion rates and overdue assignments

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the server**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker

1. **Build the image**:
   ```bash
   docker build -t compliance-training-api .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8000:8000 compliance-training-api
   ```

## API Overview

### Core Endpoints

- **Employees**: `/api/v1/employees` - CRUD operations for employee management
- **Training Courses**: `/api/v1/training-courses` - Manage compliance training courses
- **Assignments**: `/api/v1/assignments` - Training assignment management
- **Assignment Rules**: `/api/v1/assignment-rules` - Automated assignment rules
- **Dashboard**: `/api/v1/dashboard/overview` - Analytics and metrics

### Key Features

#### Employee Management
- Unique email validation
- Manager hierarchy support
- Department and role-based filtering
- Status tracking (ACTIVE, INACTIVE, TERMINATED)
- Data access level classification

#### Training Assignments
- Automated assignment number generation (ASN-000001 format)
- Due date tracking with overdue detection
- Priority levels (LOW, MEDIUM, HIGH, CRITICAL)
- Status progression (ASSIGNED → IN_PROGRESS → COMPLETED → OVERDUE)

#### Assignment Rules
- JSON-based condition engine
- Recurring assignments (ONCE, ANNUAL)
- Priority-based rule ordering
- Automatic assignment generation

#### Dashboard Analytics
- Employee and assignment totals
- Completion and overdue rates
- Average completion time tracking
- Upcoming due date alerts

## Data Model

### Employee
- Contact information and employee details
- Department, role, and location tracking
- Manager relationship support
- Data access level classification
- Hire date and status management

### Training Course
- Course metadata and LMS integration
- Category-based organization
- Duration and status tracking
- External LMS URL linking

### Assignment
- Employee-course pairing
- Due date and priority management
- Status and completion tracking
- Assignment notes and audit trail

### Assignment Rule
- Automated assignment generation
- JSON-based condition matching
- Recurrence and priority settings
- Rule activation controls

## Environment Variables

- `APP_BASE_PATH`: Optional base path for API routes (default: empty)
- `DEBUG`: Enable debug mode for development (default: false)

## Technology Stack

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI web server
- **In-Memory Storage**: Simple dict-based data persistence

## Development

The application uses in-memory storage for simplicity. Data is seeded with sample records on startup and persists for the lifetime of the process.

For production deployment, consider integrating with external databases and authentication systems as needed.