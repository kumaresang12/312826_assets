# Expense Management API

Complete expense management system with authentication, CRUD operations, and reporting built with FastAPI.

## Features

- **User Authentication**: Registration, login, and JWT-based authentication
- **Expense Management**: Create, read, update, delete expenses with categories and tags
- **Budget Tracking**: Set budgets by category with alerts and spending calculations
- **Reporting**: Expense summaries and category breakdowns with export functionality
- **Categories & Tags**: Default categories plus custom user categories and auto-complete tags

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t expense-api .
docker run -p 8000:8000 expense-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Start the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- Interactive API docs: `http://localhost:8000/docs`
- ReDoc documentation: `http://localhost:8000/redoc`
- Health check: `http://localhost:8000/api/v1/health`

## Demo Account

The application includes a pre-seeded demo account:

- **Email**: `demo@example.com`
- **Password**: `password123`

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh access token

### Expenses
- `GET /api/v1/expenses` - List expenses with filtering and pagination
- `POST /api/v1/expenses` - Create new expense
- `GET /api/v1/expenses/{id}` - Get expense details
- `PUT /api/v1/expenses/{id}` - Update expense
- `DELETE /api/v1/expenses/{id}` - Delete expense

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create custom category
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Tags
- `GET /api/v1/tags` - List tags with autocomplete

### Budgets
- `GET /api/v1/budgets` - List user budgets
- `POST /api/v1/budgets` - Create new budget
- `GET /api/v1/budgets/{id}` - Get budget details
- `PUT /api/v1/budgets/{id}` - Update budget
- `DELETE /api/v1/budgets/{id}` - Delete budget

### Reports
- `GET /api/v1/reports/summary` - Expense summary report
- `GET /api/v1/reports/categories` - Category breakdown report
- `GET /api/v1/reports/export` - Export expenses (CSV format)

### User Profile
- `GET /api/v1/users/profile` - Get current user profile
- `PUT /api/v1/users/profile` - Update user profile

## Data Model

### Key Entities

- **Users**: Authentication and profile management
- **Categories**: Default system categories plus custom user categories
- **Tags**: Auto-created tags for expense organization
- **Expenses**: Core expense records with amount, description, date, category, and tags
- **Budgets**: Budget tracking with category associations and spending calculations

### Features

- **Soft Delete**: Expenses are soft-deleted to maintain data integrity
- **Tag Auto-creation**: Tags are automatically created when referenced in expenses
- **Usage Tracking**: Tag usage counts are maintained automatically
- **Period Calculations**: Budget spending is calculated for current periods (weekly/monthly/yearly)
- **Multi-category Budgets**: Budgets can track spending across multiple categories

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **In-memory Storage**: All data stored in memory dictionaries for simplicity
- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **Pydantic Validation**: Request/response validation and serialization
- **CORS Support**: Configured for frontend integration

## Environment Variables

Copy `.env.example` to `.env` and customize:

```bash
# Application configuration
APP_BASE_PATH=

# JWT Configuration (change in production)
JWT_SECRET=your-secret-key-change-in-production
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
```

## Development

The application uses an in-memory data store that is populated with sample data on startup. Data is lost when the application restarts, making it perfect for development and testing.

Sample data includes:
- Demo user account
- Default expense categories
- Sample expenses with tags
- Example budget setup

## Production Considerations

For production deployment, consider:

1. **Database Integration**: Replace in-memory storage with PostgreSQL or similar
2. **Authentication**: Implement proper JWT secret management
3. **File Storage**: Add file upload support for receipt images
4. **Email Integration**: Add email notifications for budget alerts
5. **Audit Logging**: Track user actions and changes
6. **Rate Limiting**: Add API rate limiting
7. **Monitoring**: Add health checks and metrics