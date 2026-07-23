# HealthDash API

Dual-portal health insurance application API for member dashboard and admin management.

## Features

- **Member Portal**: View personal health information, claims, coverage, and dependents
- **Admin Portal**: Manage members, plans, dependents, and view system-wide data
- **Authentication**: Role-based access (member/admin)
- **Health Insurance Management**: Plans, coverage, claims processing, and dependent management

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login

### Members
- `GET /api/v1/members` - List members (admin only)
- `POST /api/v1/members` - Create member (admin only)
- `GET /api/v1/members/{id}` - Get member details
- `PUT /api/v1/members/{id}` - Update member
- `GET /api/v1/members/me` - Get current member profile
- `GET /api/v1/members/{id}/dependents` - Get member's dependents
- `GET /api/v1/members/{id}/coverage` - Get member's coverage
- `GET /api/v1/members/{id}/claims` - Get member's claims

### Dependents
- `GET /api/v1/dependents` - List dependents (admin only)
- `POST /api/v1/dependents` - Create dependent (admin only)
- `GET /api/v1/dependents/{id}` - Get dependent details
- `PUT /api/v1/dependents/{id}` - Update dependent (admin only)
- `DELETE /api/v1/dependents/{id}` - Delete dependent (admin only)

### Plans
- `GET /api/v1/plans` - List insurance plans
- `POST /api/v1/plans` - Create plan (admin only)
- `GET /api/v1/plans/{id}` - Get plan details
- `PUT /api/v1/plans/{id}` - Update plan (admin only)

### System
- `GET /api/v1/health` - Health check

## Quick Start

### Using Docker

```bash
# Build the image
docker build -t healthdash-api .

# Run the container
docker run -p 8000:8000 healthdash-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## Sample Data

The application includes sample data for testing:

### Users
- **Admin**: admin@healthdash.com / admin123
- **Member**: john.doe@email.com / member123

### Members
- John Doe (MBR-000001) - HealthPlus Basic plan
- Jane Smith (MBR-000002) - HealthPlus Family plan

### Plans
- HealthPlus Basic - Individual coverage
- HealthPlus Family - Family coverage

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Core Entities
- **Members**: Primary insured individuals
- **Dependents**: Spouses, children, domestic partners
- **Plans**: Insurance plan definitions
- **Coverage**: Member-specific coverage details
- **Claims**: Medical claims and processing

### Business Rules
- Each member must have an active insurance plan
- Dependents are linked to primary members
- Claims are processed against member coverage
- Deductibles are tracked annually
- Member numbers are auto-generated (MBR-NNNNNN format)

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Application base path (for reverse proxy deployments)
APP_BASE_PATH=/healthdash

# Development settings
DEBUG=false
LOG_LEVEL=info
```

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-memory storage** - Simple dict-based persistence
- **RESTful API** - Standard HTTP methods and status codes
- **OpenAPI 3.0** - Auto-generated documentation

## Development

The application uses an in-memory data store for simplicity. All data is initialized on startup and persists for the lifetime of the process.

Key files:
- `src/main.py` - FastAPI application setup
- `src/routes/api.py` - API route definitions
- `src/services/core.py` - Business logic and data operations
- `src/schemas.py` - Pydantic models for request/response validation
- `src/database.py` - In-memory data store management