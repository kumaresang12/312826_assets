# Learning Platform API

Backend API for mobile learning platform with course catalog, enrollment, and user management.

## Features

- **User Management**: Create and manage user accounts with profiles and preferences
- **Course Catalog**: Browse courses by category, level, and search functionality  
- **Enrollment System**: Enroll in courses and track progress
- **Wishlist**: Save courses for later enrollment
- **Messaging**: User notifications and system messages
- **Health Monitoring**: Health check endpoint for service monitoring

## Quick Start

### Prerequisites

- Python 3.11+
- Docker (optional)

### Local Development

1. **Clone and setup**:
   ```bash
   git clone <repository>
   cd learning-platform-api
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000/api/v1/
   - Health check: http://localhost:8000/api/v1/health
   - Documentation: http://localhost:8000/docs

### Docker Deployment

1. **Build and run**:
   ```bash
   docker build -t learning-platform-api .
   docker run -p 8000:8000 learning-platform-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Users  
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{user_id}` - Get user details
- `PUT /api/v1/users/{user_id}` - Update user profile

### Courses
- `GET /api/v1/courses` - Browse course catalog with filters
- `POST /api/v1/courses` - Create new course
- `GET /api/v1/courses/{course_id}` - Get course details  
- `PUT /api/v1/courses/{course_id}` - Update course
- `DELETE /api/v1/courses/{course_id}` - Archive course

### Enrollments
- `GET /api/v1/enrollments` - List enrollments with filters
- `POST /api/v1/enrollments` - Enroll user in course
- `GET /api/v1/enrollments/{enrollment_id}` - Get enrollment details
- `PUT /api/v1/enrollments/{enrollment_id}` - Update enrollment progress

### Wishlist
- `GET /api/v1/wishlist` - Get user wishlist
- `POST /api/v1/wishlist` - Add course to wishlist
- `DELETE /api/v1/wishlist/{item_id}` - Remove from wishlist

### Messages
- `GET /api/v1/messages` - Get user messages/notifications
- `PUT /api/v1/messages/{message_id}/read` - Mark message as read

## Data Storage

This application uses in-memory storage for development and testing. Data is automatically seeded with sample records on startup and persists for the lifetime of the process.

## Configuration

Environment variables can be set via `.env` file:

- `APP_BASE_PATH`: Optional base path prefix for all routes
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-memory Store**: Simple dict-based storage for rapid development
- **Modular Design**: Clean separation of routes, services, and data layers

## Sample Data

The application includes sample data for testing:
- 3 users with different profiles and preferences  
- 4 courses across technology, marketing, and data categories
- Sample enrollments showing different progress states
- Wishlist items and notification messages

Access the interactive API documentation at `/docs` to explore all endpoints and try the API with sample data.