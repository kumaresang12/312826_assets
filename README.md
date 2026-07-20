# Learning Management System API

Role-based CRUD workflows for courses, modules, lessons, and users.

## Features

- **User Management**: Create and manage users with roles (admin, instructor, student)
- **Course Management**: Full CRUD operations for courses with instructor assignments
- **Module Organization**: Create modules within courses with ordering
- **Lesson Content**: Detailed lessons within modules with duration tracking
- **Search & Filtering**: Advanced filtering and search capabilities
- **Pagination**: Efficient data pagination across all endpoints

## Quick Start

### Local Development

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Application**
   ```bash
   python app.py
   ```

3. **Access the API**
   - API Base URL: http://localhost:8000/api/v1
   - Health Check: http://localhost:8000/api/v1/health
   - API Documentation: http://localhost:8000/docs

### Docker Deployment

1. **Build the Image**
   ```bash
   docker build -t lms-api .
   ```

2. **Run the Container**
   ```bash
   docker run -p 8000:8000 lms-api
   ```

## API Endpoints

### Users
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Courses
- `GET /api/v1/courses` - List courses with filtering and pagination
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{id}` - Get course details
- `PUT /api/v1/courses/{id}` - Update course
- `DELETE /api/v1/courses/{id}` - Delete course (cascades to modules and lessons)

### Modules
- `GET /api/v1/modules` - List modules with filtering and pagination
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{id}` - Get module details
- `PUT /api/v1/modules/{id}` - Update module
- `DELETE /api/v1/modules/{id}` - Delete module (cascades to lessons)

### Lessons
- `GET /api/v1/lessons` - List lessons with filtering and pagination
- `POST /api/v1/lessons` - Create a new lesson
- `GET /api/v1/lessons/{id}` - Get lesson details
- `PUT /api/v1/lessons/{id}` - Update lesson
- `DELETE /api/v1/lessons/{id}` - Delete lesson

## Data Models

### User
- Roles: admin, instructor, student
- Unique email constraint
- Name and email search support

### Course
- Status workflow: draft → published → archived
- Instructor assignment (must be a user with 'instructor' role)
- Computed fields: instructor_name, module_count, lesson_count
- Search by title and description

### Module
- Belongs to a course
- Auto-incrementing order_index for sequencing
- Computed fields: course_title, lesson_count

### Lesson
- Belongs to a module
- Auto-incrementing order_index within module
- Optional duration in minutes
- Computed fields: module_title, course_title

## Business Rules

1. **User Constraints**
   - Email must be unique across all users
   - Cannot delete a user who is assigned as course instructor

2. **Course Rules**
   - instructor_id must reference a user with role 'instructor'
   - Deleting a course cascades to delete all modules and lessons

3. **Module Rules**
   - course_id must reference an existing course
   - order_index auto-assigns if not provided (MAX + 1)
   - Deleting a module cascades to delete all lessons

4. **Lesson Rules**
   - module_id must reference an existing module
   - order_index auto-assigns if not provided (MAX + 1)

## Sample Data

The application comes pre-loaded with sample data including:
- 5 users (1 admin, 2 instructors, 2 students)
- 3 courses (Python, Web Development, Data Science)
- 4 modules across courses
- 6 lessons across modules

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Storage**: Dict-based storage for development
- **Pydantic**: Request/response validation
- **Automatic Documentation**: OpenAPI/Swagger UI at /docs