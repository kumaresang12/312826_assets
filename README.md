# Library Member Self-Service API

API for library member registration, authentication, and profile management.

## Features

- Member registration and authentication
- Profile management
- Borrowing history and renewal
- Notifications management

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t library-member-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 library-member-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Authentication
- `POST /api/v1/auth/register` - Register a new member
- `POST /api/v1/auth/login` - Authenticate a member
- `POST /api/v1/auth/logout` - Logout current member
- `POST /api/v1/auth/change-password` - Change password

### Members
- `GET /api/v1/members/me` - Get current member profile
- `PUT /api/v1/members/me` - Update current member profile
- `GET /api/v1/members/{member_id}` - Get member by ID

### Borrowings
- `GET /api/v1/borrowings` - List member borrowings
- `GET /api/v1/borrowings/{borrowing_id}` - Get borrowing details
- `POST /api/v1/borrowings/{borrowing_id}/renew` - Renew a borrowing

### Notifications
- `GET /api/v1/notifications` - List member notifications
- `POST /api/v1/notifications/{notification_id}/read` - Mark notification as read
- `POST /api/v1/notifications/read-all` - Mark all notifications as read

## Sample Credentials

The application is seeded with sample data:

| Email | Password |
|-------|----------|
| john.smith@example.com | password123 |
| emily.johnson@example.com | securepass456 |
| michael.brown@example.com | mypassword789 |

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`