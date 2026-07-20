# Library Management System API

Complete library management system with book cataloging, member management, and circulation tracking.

## Features

- **Book Management**: Add, update, search, and manage book inventory
- **Member Management**: Register members, track membership status and history  
- **Loan System**: Check out books, track due dates, handle returns
- **Fine Management**: Calculate overdue fines, process payments
- **Search & Filtering**: Advanced search across books and members
- **Business Rules**: Loan limits, availability tracking, automated fine calculation

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t library-system .
docker run -p 8000:8000 library-system
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI Docs**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Books
- `GET /api/v1/books` - List books with filtering and search
- `POST /api/v1/books` - Create new book
- `GET /api/v1/books/{id}` - Get book details
- `PUT /api/v1/books/{id}` - Update book
- `DELETE /api/v1/books/{id}` - Delete book

### Members
- `GET /api/v1/members` - List members with filtering
- `POST /api/v1/members` - Register new member
- `GET /api/v1/members/{id}` - Get member details
- `PUT /api/v1/members/{id}` - Update member
- `DELETE /api/v1/members/{id}` - Delete member

### Loans
- `GET /api/v1/loans` - List loans with filtering
- `POST /api/v1/loans` - Check out book to member
- `POST /api/v1/loans/{id}/return` - Return book

### Fines
- `GET /api/v1/fines` - List fines with filtering
- `POST /api/v1/fines/{id}/pay` - Pay fine

## Sample Data

The application includes seed data:

**Books:**
- The Great Gatsby by F. Scott Fitzgerald
- To Kill a Mockingbird by Harper Lee
- 1984 by George Orwell

**Members:**
- John Smith (LIB-000001)
- Jane Doe (LIB-000002)  
- Bob Johnson (LIB-000003)

## Business Rules

- **Loan Period**: 21 days from checkout date
- **Loan Limit**: Maximum 10 active loans per member
- **Overdue Fines**: $0.25 per day overdue
- **Member Status**: Auto-suspended if fines > $50 or loans > 10
- **Book Availability**: Based on total copies minus active loans

## Data Storage

This application uses in-memory storage for simplicity. Data is seeded on startup and persists during the application lifecycle but is not saved to disk.

## Environment Variables

- `APP_BASE_PATH`: Base path for API routes (default: empty)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Development

The codebase follows FastAPI best practices:

- **Pydantic Models**: Request/response validation
- **Dependency Injection**: Database access via FastAPI dependencies  
- **Error Handling**: Proper HTTP status codes and error responses
- **Business Logic**: Separated into service layer
- **Type Safety**: Full Python type hints

## Architecture

```
src/
├── main.py          # FastAPI application setup
├── database.py      # In-memory store implementation
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response schemas
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and CRUD operations