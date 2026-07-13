# Expense Tracker API

A FastAPI-based personal expense tracking application with monthly analytics and category management.

## Features

- **Transaction Management**: Create and track income/expense transactions
- **Category Management**: Organize transactions with customizable categories
- **Monthly Analytics**: View income vs expense summaries by month
- **Chart Data**: Get historical data for visualization (up to 24 months)
- **Filtering & Pagination**: Filter transactions by month, type, and category
- **In-Memory Storage**: No database required - uses in-memory dict storage

## Quick Start

### Using Docker

1. Build and run the container:
```bash
docker build -t expense-tracker-api .
docker run -p 8000:8000 expense-tracker-api
```

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **OpenAPI Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Transactions
- `POST /api/v1/transactions` - Create a new transaction
- `GET /api/v1/transactions` - List transactions with filtering
- `GET /api/v1/transactions/{id}` - Get specific transaction

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `PUT /api/v1/categories/{id}` - Update a category
- `DELETE /api/v1/categories/{id}` - Delete a category

### Analytics
- `GET /api/v1/analytics/monthly-summary` - Monthly income/expense summary
- `GET /api/v1/analytics/chart-data` - Historical chart data

## Sample Usage

### Create a Category
```bash
curl -X POST http://localhost:8000/api/v1/categories \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Groceries",
    "type": "expense",
    "color": "#ef4444"
  }'
```

### Add a Transaction
```bash
curl -X POST http://localhost:8000/api/v1/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2024-01-15",
    "amount": 85.50,
    "description": "Weekly grocery shopping",
    "category_id": "your-category-id",
    "type": "expense"
  }'
```

### Get Monthly Summary
```bash
curl "http://localhost:8000/api/v1/analytics/monthly-summary?month=2024-01"
```

## Data Model

### Transaction
- `id`: UUID (auto-generated)
- `date`: Date of transaction
- `amount`: Positive decimal amount
- `description`: Transaction description (max 500 chars)
- `category_id`: Reference to category
- `type`: "income" or "expense"
- `created_at`, `updated_at`: Auto-managed timestamps

### Category  
- `id`: UUID (auto-generated)
- `name`: Category name (max 100 chars, unique per type)
- `type`: "income" or "expense"
- `color`: Hex color code (#RRGGBB format)
- `created_at`, `updated_at`: Auto-managed timestamps

## Configuration

The application supports configuration via environment variables:

- `APP_BASE_PATH`: Base URL path for reverse proxy setups (optional)

Create a `.env` file based on `.env.example` to set these values.

## Sample Data

The application automatically seeds sample data on startup including:
- Common income/expense categories with colors
- Sample transactions across the last 3 months
- Realistic amounts and descriptions for demo purposes

## Development Notes

- Uses in-memory dict storage - data resets on restart
- No external database dependencies
- Pydantic v2 for request/response validation
- FastAPI with uvicorn server
- CORS enabled for frontend integration
- Static file serving for SPA deployment