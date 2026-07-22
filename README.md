# Expense Tracker API

Personal expense tracking application with categories and user management.

## Features

- User registration and authentication
- Expense tracking with categories
- Custom category creation
- Dashboard with spending summaries
- Date range filtering and search
- Pagination and sorting

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t expense-tracker .
docker run -p 8000:8000 expense-tracker
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Demo User

The application seeds with a demo user:
- Email: `demo@example.com`
- Password: `Demo123!`

## Default Categories

The system includes default categories:
- Food 🍽️ (#FF6B6B)
- Transportation 🚗 (#4ECDC4)  
- Utilities ⚡ (#45B7D1)
- Entertainment 🎬 (#96CEB4)
- Healthcare 🏥 (#FFEAA7)
- Shopping 🛍️ (#DDA0DD)
- Other 📝 (#95A5A6)

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/logout` - Logout user  
- `GET /api/v1/auth/me` - Get current user

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create custom category
- `PATCH /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Expenses
- `GET /api/v1/expenses` - List expenses (with filters)
- `POST /api/v1/expenses` - Create expense
- `GET /api/v1/expenses/{id}` - Get expense
- `PATCH /api/v1/expenses/{id}` - Update expense
- `DELETE /api/v1/expenses/{id}` - Delete expense

### Dashboard
- `GET /api/v1/dashboard/summary` - Get spending summary

## Environment Variables

- `APP_BASE_PATH` - Base path for API routes (optional)

## Data Storage

This implementation uses in-memory storage. Data is reset when the server restarts. In production, you would integrate with a database like PostgreSQL.

## Security Features

- Password validation (8+ chars, uppercase, number, special char)
- Password hashing with bcrypt
- Input validation with Pydantic
- CORS middleware configured

## Deployment

The application is containerized and ready for deployment to any Docker-compatible platform (AWS ECS, Google Cloud Run, etc.).