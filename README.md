# Dispatch MVP API

API for dispatch application with manual driver assignment and role-based permissions.

## Features

- User management with role-based access control
- Driver management with status tracking
- Transport request creation and management
- Manual driver assignment with force-assign capability
- Transport reassignment with audit trail
- Comprehensive audit logging
- Dashboard statistics

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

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

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the image:
```bash
docker build -t dispatch-mvp-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 dispatch-mvp-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Users

The application seeds with the following test users:

| Email | Password | Role |
|-------|----------|------|
| admin@dispatch.com | admin123 | admin |
| manager@dispatch.com | manager123 | manager |
| dispatcher@dispatch.com | dispatch123 | dispatcher |
| mike.driver@dispatch.com | driver123 | driver |
| emily.driver@dispatch.com | driver123 | driver |
| robert.driver@dispatch.com | driver123 | driver |

## Role Permissions

- **admin**: Full access to all features
- **manager**: Manage drivers, transports, and assignments
- **senior_dispatcher**: Create transports, assign drivers, view audit logs
- **dispatcher**: Create transports, assign drivers
- **driver**: View assigned transports
- **viewer**: Read-only access to drivers and transports

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `GET /api/v1/auth/me` - Get current user profile

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{user_id}` - Get user
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user

### Drivers
- `GET /api/v1/drivers` - List drivers
- `POST /api/v1/drivers` - Create driver
- `GET /api/v1/drivers/{driver_id}` - Get driver
- `PUT /api/v1/drivers/{driver_id}` - Update driver
- `DELETE /api/v1/drivers/{driver_id}` - Delete driver
- `PATCH /api/v1/drivers/{driver_id}/status` - Update driver status

### Transports
- `GET /api/v1/transports` - List transports
- `POST /api/v1/transports` - Create transport
- `GET /api/v1/transports/{transport_id}` - Get transport details
- `PUT /api/v1/transports/{transport_id}` - Update transport
- `DELETE /api/v1/transports/{transport_id}` - Delete transport
- `POST /api/v1/transports/{transport_id}/assign` - Assign driver
- `POST /api/v1/transports/{transport_id}/reassign` - Reassign transport
- `POST /api/v1/transports/{transport_id}/cancel` - Cancel transport

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint