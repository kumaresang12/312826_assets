# Expense Tracking API

Multi-user expense tracking application with group expense splitting and settlement features.

## Features

- **User Management**: User registration, authentication, and profile management
- **Expense Tracking**: Create, read, update, and delete personal expenses
- **Categories**: Organize expenses with predefined and custom categories
- **Group Expenses**: Share expenses with groups and track splits
- **Settlements**: Handle money settlements between group members
- **Advanced Filtering**: Filter expenses by date range, amount, category, and more
- **Search**: Full-text search across expense descriptions, merchants, and tags

## Quick Start

### Using Docker

1. **Build the image**:
   ```bash
   docker build -t expense-tracker-api .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8000:8000 expense-tracker-api
   ```

3. **Access the application**:
   - API: http://localhost:8000
   - Interactive API docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

## API Endpoints

### Users
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user profile

### Expenses
- `GET /api/v1/expenses` - List expenses with filtering and pagination
- `POST /api/v1/expenses` - Create a new expense
- `GET /api/v1/expenses/{id}` - Get expense by ID
- `PUT /api/v1/expenses/{id}` - Update expense
- `DELETE /api/v1/expenses/{id}` - Delete expense

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a custom category
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Groups
- `GET /api/v1/groups` - List user groups
- `POST /api/v1/groups` - Create a new group
- `GET /api/v1/groups/{id}` - Get group by ID
- `PUT /api/v1/groups/{id}` - Update group
- `POST /api/v1/groups/{id}/members` - Add member to group

### Settlements
- `GET /api/v1/settlements` - List settlements
- `POST /api/v1/settlements` - Create a new settlement
- `POST /api/v1/settlements/{id}/approve` - Approve settlement

## Sample Data

The application comes pre-seeded with:
- 3 sample users (john@example.com, jane@example.com, bob@example.com)
- 5 expense categories (Food & Dining, Transportation, Entertainment, Shopping, Bills & Utilities)
- 3 sample groups (Weekend Trip, Office Lunch Group, Roommates)
- 4 sample expenses with realistic data

## Architecture

- **FastAPI**: Modern Python web framework for building APIs
- **Pydantic**: Data validation using Python type annotations
- **In-Memory Storage**: Simple dict-based storage for development/testing
- **Modular Design**: Clean separation of routes, services, and data models

## Development

The application uses an in-memory data store that resets on restart. This is suitable for development and testing but not for production use.

For production deployment, you would typically:
1. Replace the in-memory store with a proper database (PostgreSQL, MySQL, etc.)
2. Add authentication and authorization
3. Implement proper error handling and logging
4. Add rate limiting and security middleware
5. Set up proper CORS policies

## Health Check

The application provides a health check endpoint at `/api/v1/health` that returns:

```json
{
  "status": "healthy"
}
```

## CORS Configuration

CORS is configured to allow all origins for development. In production, update the `CORS_ORIGINS` environment variable to specify allowed origins.