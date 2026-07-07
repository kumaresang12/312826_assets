# Enterprise Module Migration API

API for migrated React micro-frontends including Settings, Admin, Dashboard, User Profile, and Reporting modules.

## Features

- **User Management**: Complete CRUD operations for users with role-based access
- **Settings Management**: System configuration with category-based organization
- **Dashboard Metrics**: Real-time system statistics and performance metrics
- **Reporting System**: Generate, manage, and download reports in multiple formats
- **In-Memory Storage**: Fast, lightweight data persistence for development
- **React SPA Support**: Serves static assets and handles client-side routing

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
   - API: http://localhost:8000/api/v1
   - Health Check: http://localhost:8000/api/v1/health
   - OpenAPI Docs: http://localhost:8000/docs

### Docker Deployment

1. **Build Image**
   ```bash
   docker build -t enterprise-migration-api .
   ```

2. **Run Container**
   ```bash
   docker run -p 8000:8000 enterprise-migration-api
   ```

## API Endpoints

### Health & Status
- `GET /api/v1/health` - Health check

### User Management
- `GET /api/v1/users` - List users (with filtering and pagination)
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Settings Management
- `GET /api/v1/settings` - List system settings (optionally by category)
- `PUT /api/v1/settings/{key}` - Update setting value

### Dashboard
- `GET /api/v1/dashboard/metrics` - Get dashboard overview metrics

### Reports
- `GET /api/v1/reports` - List reports (with filtering and pagination)
- `POST /api/v1/reports` - Generate new report
- `GET /api/v1/reports/{id}` - Get report details
- `DELETE /api/v1/reports/{id}` - Delete report
- `GET /api/v1/reports/{id}/download` - Download report file

## Configuration

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

### Environment Variables

- `APP_BASE_PATH`: Optional path prefix for the application (default: "")
- `ENVIRONMENT`: Application environment (development/production)
- `DEBUG`: Enable debug mode (true/false)

## Data Model

### User
- Supports admin, user, and viewer roles
- Active/inactive status management
- Email uniqueness validation
- Optional phone and department fields

### Settings
- Categorized configuration (system, security, notifications, integrations)
- Sensitive value masking for security
- Audit trail with update timestamps

### Reports
- Multi-category support (system, user, security)
- Date range validation with 1-year maximum span
- Background processing simulation with status tracking
- Multiple download formats (CSV, PDF, Excel)

## Sample Data

The application automatically seeds with sample data:
- 4 users across different roles and departments
- 4 system settings across all categories
- 3 reports in various states (completed, processing)

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **Pydantic**: Data validation and serialization with type hints
- **In-Memory Store**: Dictionary-based storage for fast development iteration
- **Static File Serving**: Integrated React SPA support with client-side routing

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application and static file serving
├── database.py          # In-memory store management
├── models.py            # Entity collection definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Adding New Features

1. **Define Schema**: Add Pydantic models in `schemas.py`
2. **Update Store**: Add collection key to `models.py`
3. **Implement Logic**: Add CRUD functions to `services/core.py`
4. **Create Routes**: Add endpoints to `routes/api.py`
5. **Seed Data**: Update `seed_data()` for testing

## Production Notes

- Replace in-memory storage with a persistent database for production use
- Implement proper authentication and authorization
- Add rate limiting and request validation
- Configure proper CORS policies for your frontend domain
- Set up monitoring and logging
- Use environment-specific configuration management