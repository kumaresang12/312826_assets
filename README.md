# Expense Tracker API

Mobile-responsive expense tracking application with OCR receipt processing built with FastAPI.

## Features

- **User Management**: Registration, authentication, and 2FA support
- **Expense Tracking**: Create, update, delete, and filter expenses
- **Receipt Processing**: Upload receipts with OCR text extraction
- **Categories**: Organize expenses with customizable categories  
- **Workspaces**: Multi-tenant workspace support for teams
- **Workspace Members**: Manage team access and permissions
- **Filtering & Search**: Advanced filtering by date, amount, category
- **Pagination**: Efficient data handling for large datasets

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t expense-tracker-api .
docker run -p 8000:8000 expense-tracker-api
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

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/2fa/setup` - Setup two-factor authentication
- `POST /api/v1/auth/2fa/verify` - Verify 2FA token

### Expenses
- `GET /api/v1/expenses` - List expenses with filtering
- `POST /api/v1/expenses` - Create new expense
- `GET /api/v1/expenses/{id}` - Get expense details
- `PUT /api/v1/expenses/{id}` - Update expense
- `DELETE /api/v1/expenses/{id}` - Delete expense

### Receipts
- `POST /api/v1/receipts/upload` - Upload receipt image
- `GET /api/v1/receipts/{id}` - Get receipt details
- `DELETE /api/v1/receipts/{id}` - Delete receipt
- `POST /api/v1/receipts/{id}/ocr` - Process OCR for receipt

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create category
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Workspaces
- `GET /api/v1/workspaces` - List workspaces
- `POST /api/v1/workspaces` - Create workspace
- `GET /api/v1/workspaces/{id}/members` - Get workspace members
- `POST /api/v1/workspaces/{id}/members` - Add workspace member

## Data Storage

This implementation uses **in-memory storage** for development and testing. Data is stored in Python dictionaries and will be lost when the application restarts.

For production deployment, replace the in-memory storage with a persistent database like PostgreSQL.

## Sample Data

The application automatically seeds with sample data on startup:

- **Users**: 3 demo users with different roles (admin, manager, user)
- **Categories**: 5 expense categories with colors and icons
- **Workspaces**: 3 sample workspaces
- **Expenses**: 5 sample expense records with realistic data

## Environment Variables

Copy `.env.example` to `.env` and configure:

- `APP_BASE_PATH` - Base path for the application (default: "")
- `JWT_SECRET_KEY` - Secret key for JWT tokens
- `AWS_*` - AWS credentials for S3 storage and OCR processing
- `MAX_FILE_SIZE_MB` - Maximum file upload size (default: 10MB)

## File Upload & OCR

- **Supported formats**: JPG, PNG, PDF
- **Size limit**: 10MB per file
- **OCR Processing**: Simulated processing with mock extracted data
- **Storage**: Simulated S3 URLs (replace with actual AWS integration)

## Security Features

- **Password hashing**: SHA-256 hashing (upgrade to bcrypt for production)
- **JWT tokens**: Access tokens with 1-hour expiration
- **2FA support**: TOTP-based two-factor authentication
- **Input validation**: Pydantic schema validation
- **CORS**: Configurable cross-origin resource sharing

## Development

### Project Structure

```
src/
├── __init__.py
├── main.py           # FastAPI application and routing
├── database.py       # In-memory data store
├── models.py         # Data model definitions
├── schemas.py        # Pydantic request/response schemas
├── routes/
│   └── api.py        # API route handlers
└── services/
    └── core.py       # Business logic and data operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add route handlers in `routes/api.py`
3. Implement business logic in `services/core.py`
4. Update `models.py` with new entity keys if needed

## Production Deployment

Before deploying to production:

1. **Replace in-memory storage** with PostgreSQL or another persistent database
2. **Update authentication** to use proper JWT signing and bcrypt password hashing
3. **Configure AWS services** for actual S3 storage and Textract OCR
4. **Set up proper logging** and monitoring
5. **Configure HTTPS** and security headers
6. **Set up database migrations** with Alembic
7. **Add rate limiting** and API throttling
8. **Configure backup** and disaster recovery

## License

MIT License - see LICENSE file for details.