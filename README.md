# FoodieLocal - Hyperlocal Food Delivery Platform API

A production-ready FastAPI backend for a multi-city food delivery platform with regional cuisine focus.

## Features

- **Restaurant Management**: CRUD operations for restaurants with cuisine-based filtering
- **Order Management**: Complete order lifecycle from creation to delivery
- **Delivery Partner Management**: Partner registration and assignment system
- **Analytics Dashboard**: Real-time metrics and insights
- **Multi-city Support**: Location-based filtering and operations
- **In-memory Storage**: Fast, lightweight data persistence for development

## Quick Start

### Local Development

1. **Clone and Setup**
   ```bash
   git clone <repository-url>
   cd foodie-local-api
   pip install -r requirements.txt
   ```

2. **Run the Application**
   ```bash
   python app.py
   ```
   
   The API will be available at `http://localhost:8000`

3. **Access API Documentation**
   - Swagger UI: `http://localhost:8000/docs`
   - ReDoc: `http://localhost:8000/redoc`
   - OpenAPI JSON: `http://localhost:8000/openapi.json`

### Docker Deployment

1. **Build Image**
   ```bash
   docker build -t foodie-local-api .
   ```

2. **Run Container**
   ```bash
   docker run -p 8000:8000 foodie-local-api
   ```

## API Endpoints

### Core Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check |
| GET | `/api/v1/restaurants` | List restaurants with filters |
| POST | `/api/v1/restaurants` | Create new restaurant |
| GET | `/api/v1/restaurants/{id}` | Get restaurant by ID |
| PUT | `/api/v1/restaurants/{id}` | Update restaurant |
| DELETE | `/api/v1/restaurants/{id}` | Delete restaurant |

### Order Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/orders` | List orders with filters |
| POST | `/api/v1/orders` | Create new order |
| GET | `/api/v1/orders/{id}` | Get order by ID |
| PUT | `/api/v1/orders/{id}` | Update order status |

### Delivery Partners

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/delivery-partners` | List delivery partners |
| POST | `/api/v1/delivery-partners` | Create new delivery partner |
| GET | `/api/v1/delivery-partners/{id}` | Get delivery partner by ID |
| PUT | `/api/v1/delivery-partners/{id}` | Update delivery partner |

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/analytics/dashboard` | Get analytics dashboard data |

## Sample Data

The application automatically seeds sample data on startup:

- **5 Restaurants** across Bangalore, Mumbai, and Pune
- **4 Delivery Partners** with different vehicle types
- **Multiple Cuisine Types**: North Indian, South Indian, Chinese, Italian, Street Food

## Configuration

Environment variables can be set via `.env` file:

```bash
APP_BASE_PATH=           # Base path for API routes
API_VERSION=v1          # API version
CORS_ORIGINS=*          # CORS allowed origins
```

## Architecture

### Components

- **FastAPI Application**: High-performance async web framework
- **In-memory Storage**: Dict-based data persistence
- **Pydantic Models**: Request/response validation and serialization  
- **Service Layer**: Business logic and data operations
- **Router Structure**: Organized endpoint definitions

### Data Models

- **Restaurant**: Location, cuisine, delivery info, ratings
- **Order**: Customer details, items, status tracking
- **DeliveryPartner**: Partner info, vehicle details, availability
- **Analytics**: Aggregated metrics and insights

## Business Rules

### Restaurant Management
- Restaurants can be filtered by city, cuisine, rating, and delivery time
- Search functionality covers restaurant name and description
- Soft delete preserves data while hiding from listings

### Order Processing  
- Orders must reference active restaurants
- Status progression: pending → confirmed → preparing → out_for_delivery → delivered
- Delivery partners can only be assigned if available
- Total amount calculated from items + delivery fee

### Delivery Partner Assignment
- Partners can be in states: available, busy, offline
- Status computed from active order assignments
- Location tracking with latitude/longitude coordinates

### Analytics
- Real-time aggregation of order metrics
- Revenue tracking and completion rates
- Top cuisine analysis by order volume
- City-wise filtering for regional insights

## Development

### Project Structure
```
src/
├── main.py              # FastAPI app and static file serving
├── database.py          # In-memory store management  
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API endpoint definitions
└── services/
    └── core.py         # Business logic and data operations
```

### Adding New Features

1. **Define Schema**: Add Pydantic models in `schemas.py`
2. **Add Routes**: Create endpoints in `routes/api.py`  
3. **Implement Logic**: Add business functions in `services/core.py`
4. **Update Models**: Add entity keys to `models.py`

## Production Considerations

- **Database**: Replace in-memory store with PostgreSQL/MongoDB
- **Authentication**: Add JWT-based auth for multi-tenant access  
- **Caching**: Implement Redis for frequently accessed data
- **Monitoring**: Add logging, metrics, and health checks
- **Deployment**: Use container orchestration (Kubernetes/Docker Swarm)

## License

MIT License - see LICENSE file for details.