# Healthcare Appointment Scheduling API

A comprehensive REST API for managing healthcare appointments between patients, doctors, and administrators.

## Features

- **Patient Management**: Registration, profile management, appointment booking
- **Doctor Management**: Profile management, availability scheduling, appointment management
- **Admin Operations**: User management, appointment approval/rejection, audit logging
- **Authentication**: Simple login/logout system with role-based access
- **Audit Trail**: Complete logging of all system activities

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t healthcare-api .
docker run -p 8000:8000 healthcare-api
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

- **OpenAPI/Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## Sample Users

The application comes with pre-seeded test data:

### Admin User
- Email: `admin@hospital.com`
- Password: `AdminPass123!`
- Role: Administrator

### Patient User
- Email: `john.doe@email.com`
- Password: `PatientPass123!`
- Role: Patient

### Doctor Users
- Email: `dr.smith@hospital.com` (Cardiologist)
- Email: `dr.johnson@hospital.com` (General Practice)
- Password: `DoctorPass123!`
- Role: Doctor

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout

### Patient Operations
- `GET /api/v1/patients/me` - Get current patient profile
- `PUT /api/v1/patients/me` - Update patient profile
- `GET /api/v1/patients/me/appointments` - Get patient's appointments

### Doctor Operations
- `GET /api/v1/doctors` - List doctors (with filtering)
- `GET /api/v1/doctors/{id}/availability` - Get doctor's available slots
- `GET /api/v1/doctors/me` - Get current doctor profile
- `GET /api/v1/doctors/me/availability` - Get doctor's own availability
- `POST /api/v1/doctors/me/availability` - Create availability slot
- `GET /api/v1/doctors/me/appointments` - Get doctor's appointments

### Appointment Management
- `POST /api/v1/appointments` - Book new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Availability Slots
- `PUT /api/v1/availability-slots/{id}` - Update availability slot
- `DELETE /api/v1/availability-slots/{id}` - Delete availability slot

### Admin Operations
- `GET /api/v1/admin/appointments` - Get all appointments
- `POST /api/v1/admin/appointments/{id}/approve` - Approve appointment
- `POST /api/v1/admin/appointments/{id}/reject` - Reject appointment
- `GET /api/v1/admin/users` - Get all users
- `GET /api/v1/admin/audit-logs` - Get audit logs

## Business Rules

### Appointment Booking
- Appointments must be booked at least 1 hour in advance
- Appointments can only be booked during doctor's available slots
- No duplicate appointments for the same patient-doctor-time combination

### Appointment Cancellation
- Patients must provide 24+ hours notice to cancel appointments
- Administrators can cancel appointments at any time
- Doctors can manage their own availability slots

### Status Transitions
- New appointments start as `PENDING_APPROVAL`
- Admins can approve (`CONFIRMED`) or reject (`CANCELLED`) pending appointments
- Confirmed appointments can be marked as `COMPLETED`, `NO_SHOW`, or `CANCELLED`

### Access Control
- Patients can only view/modify their own appointments and profile
- Doctors can manage their own availability and view their appointments
- Administrators have full access to all system functions

## Data Storage

This application uses an in-memory data store for simplicity. Data is not persisted between application restarts. For production use, integrate with a proper database system.

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
# Application base path (for deployment behind reverse proxy)
APP_BASE_PATH=""

# Development settings  
DEBUG=true
```

## Development Notes

- The API uses FastAPI with Pydantic for request/response validation
- Authentication is simplified for demo purposes (use proper JWT in production)
- All timestamps are stored in UTC
- UUIDs are used for all entity identifiers
- Comprehensive audit logging tracks all system activities