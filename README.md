# Document Management Portal API

API for document management system with user authentication, document uploads, notifications, and admin dashboard.

## Features

- **User Management**: Create, read, update, and delete user accounts with role-based access (admin, user, viewer)
- **Document Management**: Upload, organize, and track documents with categorization and approval workflows
- **Notifications**: Real-time notification system for document status changes and user activities
- **Admin Dashboard**: Aggregated statistics for system monitoring

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Run the application:

```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

Build and run the Docker container:

```bash
docker build -t document-management-portal .
docker run -p 8000:8000 document-management-portal
```

## API Documentation

Once running, access the interactive API documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Users
- `GET /api/v1/users` - List all users (with filtering, sorting, pagination)
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user

### Documents
- `GET /api/v1/documents` - List all documents (with filtering, sorting, pagination)
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document by ID
- `PUT /api/v1/documents/{document_id}` - Update document
- `DELETE /api/v1/documents/{document_id}` - Delete document

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Create a notification
- `GET /api/v1/notifications/{notification_id}` - Get notification by ID
- `PUT /api/v1/notifications/{notification_id}` - Update notification (mark as read)
- `DELETE /api/v1/notifications/{notification_id}` - Delete notification
- `POST /api/v1/notifications/mark-all-read` - Mark all notifications as read for a user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## Data Model

### User
- Roles: `admin`, `user`, `viewer`
- Status: `active`, `inactive`, `pending`

### Document
- Categories: `report`, `contract`, `invoice`, `policy`, `other`
- Status: `draft`, `pending_review`, `approved`, `rejected`

### Notification
- Types: `document_uploaded`, `document_approved`, `document_rejected`, `user_registered`, `system`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Sample Data

The application seeds sample data on startup including:
- 4 sample users with different roles
- 5 sample documents in various categories and statuses
- 4 sample notifications

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory dictionary (no external database required)