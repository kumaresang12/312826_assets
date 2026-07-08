# Migration Platform API

API for managing React migration waves, module federation, and component transitions.

## Features

- **Migration Wave Management**: Plan and track migration phases with priority levels
- **Component Tracking**: Monitor individual component migrations from Angular to React
- **Module Federation**: Configure and manage federated modules with remote entries
- **Dashboard Metrics**: Real-time progress tracking and performance metrics
- **In-Memory Storage**: Fast, lightweight data persistence for development

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker Deployment

1. **Build the image**:
   ```bash
   docker build -t migration-platform-api .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8000:8000 migration-platform-api
   ```

## API Endpoints

### Wave Management
- `GET /api/v1/waves` - List migration waves with filtering
- `POST /api/v1/waves` - Create new migration wave
- `GET /api/v1/waves/{id}` - Get wave details
- `PUT /api/v1/waves/{id}` - Update wave
- `DELETE /api/v1/waves/{id}` - Delete wave

### Component Tracking
- `GET /api/v1/components` - List components with filtering
- `POST /api/v1/components` - Add component to migration
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component status
- `DELETE /api/v1/components/{id}` - Remove component

### Module Federation
- `GET /api/v1/modules` - List federated modules
- `POST /api/v1/modules` - Configure new module
- `GET /api/v1/modules/{id}` - Get module configuration
- `PUT /api/v1/modules/{id}` - Update module
- `DELETE /api/v1/modules/{id}` - Remove module

### Dashboard
- `GET /api/v1/dashboard/metrics` - Get migration metrics

## Data Models

### Migration Wave
- **Phase**: phase_0, phase_1a, phase_1b, phase_2
- **Status**: planning, in_progress, completed, blocked
- **Priority**: high, medium, low
- **Computed metrics**: component count, completion percentage

### Component
- **Frameworks**: angular → react migration tracking
- **Status**: not_started → in_progress → testing → completed
- **Complexity**: low, medium, high
- **Metrics**: estimated/actual hours, test coverage

### Module
- **Types**: shell, remote, shared
- **Status**: configured, deployed, active, disabled
- **Configuration**: remote entries, exposed modules, shared dependencies

## Environment Variables

```bash
# Optional base path for deployment
APP_BASE_PATH=""

# Development settings
DEBUG=false
LOG_LEVEL=info
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Store**: Dictionary-based storage for fast development iterations
- **Modular Design**: Separated routes, services, and schemas

## Sample Data

The application seeds with realistic sample data including:
- 3 migration waves across different phases
- 4 components in various migration stages
- 3 federated modules (shell, remote, shared)

Access the interactive API documentation at `/docs` to explore all endpoints and schemas.