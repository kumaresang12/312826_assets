# Jakarta EE Migration Hub API

API for managing PHP to Jakarta EE migration project tracking, component migration, and testing automation.

## Features

- **Project Management**: Track migration projects with status, progress, and timeline
- **Component Tracking**: Manage individual components (controllers, services, models, etc.) through migration lifecycle
- **Test Suite Management**: Create and execute test suites (unit, integration, e2e, performance, security)
- **Progress Monitoring**: Real-time progress tracking and component completion metrics
- **Search & Filtering**: Advanced filtering by status, priority, type, and full-text search

## Quick Start

### Local Development

1. **Clone and install dependencies**:
   ```bash
   git clone <repository-url>
   cd jakarta-migration-hub-api
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000/api/v1
   - Health check: http://localhost:8000/api/v1/health
   - API Documentation: http://localhost:8000/docs

### Docker Deployment

1. **Build and run with Docker**:
   ```bash
   docker build -t jakarta-migration-api .
   docker run -p 8000:8000 jakarta-migration-api
   ```

## API Endpoints

### Projects
- `GET /api/v1/projects` - List migration projects
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Components  
- `GET /api/v1/components` - List migration components
- `POST /api/v1/components` - Create new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Test Suites
- `GET /api/v1/test-suites` - List test suites
- `POST /api/v1/test-suites` - Create new test suite
- `GET /api/v1/test-suites/{id}` - Get test suite details
- `PUT /api/v1/test-suites/{id}` - Update test suite
- `DELETE /api/v1/test-suites/{id}` - Delete test suite
- `POST /api/v1/test-suites/{id}/run` - Execute test suite

## Sample Data

The application includes realistic sample data:

- **Legacy E-commerce Platform Migration** (Laravel → Jakarta EE 10)
  - User Authentication Controller (in-progress)
  - Product Service Layer (completed) 
  - Order Processing Repository (pending)

- **Customer Portal Modernization** (Symfony → Jakarta EE 9.1)
  - Customer Dashboard Controller (pending)

- **Internal CRM System Upgrade** (CodeIgniter → Jakarta EE 10)

Each project includes associated components and test suites with realistic migration scenarios.

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for API routes (default: empty)
- `PORT`: Server port (default: 8000)

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **In-Memory Storage**: Uses Python dictionaries for data persistence (development/demo)
- **Pydantic**: Data validation and serialization with OpenAPI schema generation
- **Modular Design**: Separated concerns with routes, services, and schemas

## Development

The application uses an in-memory data store for simplicity. Data is seeded on startup and persists for the lifetime of the process.

For production deployment, consider integrating with:
- PostgreSQL or MySQL for persistent storage
- Redis for caching and session management
- Message queues for test execution workflows
- Container orchestration (Kubernetes, Docker Swarm)