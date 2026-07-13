# Currency Converter & Expense Tracker API

Multi-currency expense tracking with real-time conversion and budget management.

## Features

- **Multi-currency Support**: Track expenses in different currencies with real-time conversion
- **Trip Management**: Organize expenses by trips with automatic status tracking
- **Budget Tracking**: Set budgets by category and monitor spending
- **Exchange Rates**: Built-in currency conversion with cached exchange rates
- **Expense Categories**: Organize expenses by accommodation, food, transport, activities, shopping, and other
- **Filtering & Pagination**: Advanced filtering options for expenses and trips

## Quick Start

### Local Development

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Application**
   ```bash
   python app.py
   ```

3. **Access the API**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker Deployment

1. **Build Image**
   ```bash
   docker build -t currency-expense-tracker .
   ```

2. **Run Container**
   ```bash
   docker run -p 8000:8000 currency-expense-tracker
   ```

## API Endpoints

### Core Features

- `GET /api/v1/health` - Health check
- `GET /api/v1/currencies` - List supported currencies
- `GET /api/v1/exchange-rates` - Get exchange rates
- `POST /api/v1/convert` - Convert currency amounts

### Trip Management

- `GET /api/v1/trips` - List trips (with status filtering)
- `POST /api/v1/trips` - Create new trip
- `GET /api/v1/trips/{id}` - Get trip details
- `PUT /api/v1/trips/{id}` - Update trip
- `DELETE /api/v1/trips/{id}` - Delete trip

### Expense Tracking

- `GET /api/v1/expenses` - List expenses (with advanced filtering)
- `POST /api/v1/expenses` - Create expense
- `GET /api/v1/expenses/{id}` - Get expense details
- `PUT /api/v1/expenses/{id}` - Update expense
- `DELETE /api/v1/expenses/{id}` - Delete expense

### Budget Management

- `GET /api/v1/budgets` - List budgets with spent amounts
- `POST /api/v1/budgets` - Create budget
- `PUT /api/v1/budgets/{id}` - Update budget
- `DELETE /api/v1/budgets/{id}` - Delete budget

## Data Model

### Supported Currencies
- USD (US Dollar)
- EUR (Euro)
- GBP (British Pound)
- JPY (Japanese Yen)
- CAD (Canadian Dollar)

### Expense Categories
- Accommodation
- Food
- Transport
- Activities
- Shopping
- Other

### Trip Status
- **Upcoming**: Start date is in the future
- **Active**: Current date is between start and end dates
- **Completed**: End date is in the past

## Business Rules

1. **Trip Validation**: End date must be greater than or equal to start date
2. **Budget Uniqueness**: Only one budget allowed per trip category combination
3. **Cascade Deletion**: Deleting a trip removes all related expenses and budgets
4. **Auto Status**: Trip status is automatically calculated based on dates
5. **Currency Validation**: All currency references must exist in the supported currencies list

## Sample Data

The application comes pre-loaded with:
- 5 supported currencies with exchange rates
- 3 sample trips (upcoming, active, completed)
- Sample expenses across different categories
- Budget examples with spending calculations

## Configuration

The application uses environment variables for configuration:

- `APP_BASE_PATH`: Base path for the application (default: "")
- `API_PREFIX`: API prefix (default: "api/v1")
- `CORS_ORIGINS`: CORS allowed origins (default: "*")

## Technology Stack

- **Framework**: FastAPI
- **Runtime**: Python 3.11+
- **Data Storage**: In-memory dictionary (no external database)
- **Validation**: Pydantic v2
- **Documentation**: Auto-generated OpenAPI/Swagger

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application setup
├── database.py          # In-memory store management
├── models.py           # Data model definitions
├── schemas.py          # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and data operations
```

### Adding New Features

1. **Add Schema**: Define Pydantic models in `schemas.py`
2. **Add Routes**: Create endpoints in `routes/api.py`
3. **Add Logic**: Implement business logic in `services/core.py`
4. **Update Store**: Add new collections to `models.py`

The in-memory store automatically persists data for the lifetime of the application process.