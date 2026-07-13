# Library Management API

A FastAPI application for managing books and authors with JWT authentication.

## Features

- **Author Management**: Create, read, update, and delete authors
- **Book Management**: Create, read, update, and delete books  
- **One-to-One Relationship**: Each author can have at most one book
- **JWT Authentication**: Admin login with access and refresh tokens
- **Search & Filtering**: Search authors by name/email, books by title/ISBN
- **Pagination**: Configurable page size with sorting options
- **Input Validation**: Comprehensive request/response validation with Pydantic

## Quick Start

### Using Docker

```bash
docker build -t library-api .
docker run -p 8000:8000 library-api
```

### Local Development

```bash
pip install -r requirements.txt
python app.py
```

The API will be available at http://localhost:8000

## API Documentation

- **Interactive Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Authentication

Default admin credentials:
- Username: `admin`
- Password: `admin123`

### Login Example

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

## Sample Data

The application comes pre-seeded with:
- **Authors**: George Orwell, Jane Austen, Isaac Asimov, Agatha Christie
- **Books**: 1984, Pride and Prejudice, Foundation
- **Admin User**: admin/admin123

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Admin login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout (returns 204)

### Authors
- `GET /api/v1/authors` - List authors with filtering and pagination
- `POST /api/v1/authors` - Create new author
- `GET /api/v1/authors/{id}` - Get author details with associated book
- `PATCH /api/v1/authors/{id}` - Update author
- `DELETE /api/v1/authors/{id}` - Delete author and associated book

### Books
- `GET /api/v1/books` - List books with filtering and pagination
- `POST /api/v1/books` - Create new book
- `GET /api/v1/books/{id}` - Get book details with author information
- `PATCH /api/v1/books/{id}` - Update book
- `DELETE /api/v1/books/{id}` - Delete book

## Business Rules

- **Email Uniqueness**: Author emails must be unique
- **ISBN Uniqueness**: Book ISBNs must be unique  
- **One-to-One Relationship**: Each author can have at most one book
- **Cascade Delete**: Deleting an author also deletes their book
- **Search**: Case-insensitive partial matching on relevant text fields

## Environment Variables

- `APP_BASE_PATH`: Optional base path prefix for all routes
- `SECRET_KEY`: JWT signing secret (change in production)

## Project Structure

```
src/
├── __init__.py
├── database.py          # In-memory store singleton
├── models.py            # Entity collection keys
├── schemas.py           # Pydantic request/response models
├── main.py              # FastAPI application setup
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py
    └── core.py           # Business logic and CRUD operations
app.py                   # Uvicorn entry point
requirements.txt         # Python dependencies
Dockerfile              # Container image definition
```

## Technology Stack

- **Framework**: FastAPI 0.104+
- **Server**: Uvicorn with standard extras
- **Validation**: Pydantic v2
- **Storage**: In-memory Python dictionaries
- **Authentication**: Simple JWT-like tokens with HMAC
- **Documentation**: Auto-generated OpenAPI/Swagger docs