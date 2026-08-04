# Todo Application API

A FastAPI-based todo application with categories, filtering, and statistics.

## Features

- **Todo Management**: Create, read, update, and delete todos
- **Categories**: Organize todos with color-coded categories
- **Filtering**: Filter todos by category, completion status, or search text
- **Statistics**: Get aggregated stats including completion rates and category breakdowns
- **In-Memory Storage**: Uses in-memory dictionary for data persistence during runtime

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Todos
- `GET /api/v1/todos` - List todos with optional filtering
  - Query params: `category_id`, `completed`, `search`
- `POST /api/v1/todos` - Create a new todo
- `GET /api/v1/todos/{id}` - Get a specific todo
- `PUT /api/v1/todos/{id}` - Update a todo
- `DELETE /api/v1/todos/{id}` - Delete a todo

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{id}` - Get a specific category
- `PUT /api/v1/categories/{id}` - Update a category
- `DELETE /api/v1/categories/{id}` - Delete a category

### Statistics
- `GET /api/v1/stats` - Get todo statistics and category breakdowns

## Setup and Installation

### Using Docker

1. Build the image:
```bash
docker build -t todo-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 todo-api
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
- Interactive API docs: `http://localhost:8000/docs`
- ReDoc documentation: `http://localhost:8000/redoc`

## Data Model

### Todo
- `id`: UUID (auto-generated)
- `text`: String (1-500 characters)
- `completed`: Boolean (default: false)
- `category_id`: UUID (optional reference to Category)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Category
- `id`: UUID (auto-generated)
- `name`: String (1-100 characters, unique)
- `color`: Enum (blue, green, red, yellow, purple, gray)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

## Sample Data

The application seeds with sample data on startup:
- 3 categories: Work (blue), Personal (green), Health (red)
- 5 todos including one completed and one uncategorized

## Environment Variables

Create a `.env` file for configuration:
```
APP_BASE_PATH=
HOST=0.0.0.0
PORT=8000
```

## Business Rules

- Todo text must be 1-500 characters
- Category names must be unique
- Deleting a category sets associated todos to uncategorized
- Search filters todos by case-insensitive text matching
- Categories are sorted alphabetically
- Todos are sorted by creation date (newest first)