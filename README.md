# Transport Management System API

A FastAPI-based transport management system for handling bookings, pricing, and customer accounts.

## Features

- **Bookings Management**: Create, update, track shipment bookings with status transitions
- **Customer Management**: Manage customer accounts with credit limits and status tracking  
- **Pricing Engine**: Flexible pricing rules system with automatic cost calculation
- **Real-time Estimates**: Get shipping cost estimates before booking
- **Status Tracking**: Track shipments from draft to delivery

## Quick Start

### Local Development

1. **Clone and setup**:
   ```bash
   git clone <repository>
   cd transport-management-system
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000/api/v1/
   - Interactive docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Docker Deployment

1. **Build and run**:
   ```bash
   docker build -t transport-api .
   docker run -p 8000:8000 transport-api
   ```

## API Endpoints

### Bookings
- `GET /api/v1/bookings` - List bookings with filtering
- `POST /api/v1/bookings` - Create new booking  
- `GET /api/v1/bookings/{id}` - Get booking details
- `PUT /api/v1/bookings/{id}` - Update booking
- `DELETE /api/v1/bookings/{id}` - Delete booking
- `PATCH /api/v1/bookings/{id}/status` - Update booking status

### Customers
- `GET /api/v1/customers` - List customers
- `POST /api/v1/customers` - Create customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer

### Pricing
- `POST /api/v1/pricing/estimate` - Get shipping cost estimate
- `GET /api/v1/pricing-rules` - List pricing rules
- `POST /api/v1/pricing-rules` - Create pricing rule
- `GET /api/v1/pricing-rules/{id}` - Get pricing rule
- `PUT /api/v1/pricing-rules/{id}` - Update pricing rule
- `DELETE /api/v1/pricing-rules/{id}` - Delete pricing rule

## Business Logic

### Booking Status Flow
```
DRAFT → CONFIRMED → PICKED_UP → IN_TRANSIT → DELIVERED
```

### Pricing Calculation
The system applies pricing rules in sequence:
1. **Base Rate** - Fixed rate per shipment type
2. **Distance Charge** - Rate per kilometer
3. **Weight Charge** - Rate per kilogram
4. **Special Handling** - Additional fees for fragile, hazmat, etc.
5. **Location Surcharge** - Zone-based pricing
6. **Fuel Surcharge** - Current fuel costs
7. **Tax** - Percentage of subtotal

### Shipment Types
- **PARCEL**: Small packages (0.5-100kg)
- **LTL** (Less Than Truckload): Medium freight (100-10,000kg) 
- **FTL** (Full Truckload): Large shipments (10,000kg+)

## Sample Data

The application seeds with sample data:
- 3 customers (Acme Corp, Global Shipping, Tech Solutions)
- 6 pricing rules (base rates, distance, weight, fuel, tax)
- 3 sample bookings in various states

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: URL path prefix for deployment behind proxy
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **FastAPI**: Modern async Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: No external database required
- **Modular Design**: Separate routes, services, and schemas

## Development

The codebase follows a clean architecture:
```
src/
├── main.py          # FastAPI app and configuration
├── database.py      # In-memory data store
├── models.py        # Data model definitions  
├── schemas.py       # Pydantic request/response models
├── routes/api.py    # HTTP route handlers
└── services/core.py # Business logic and CRUD operations
```

To extend the system:
1. Add new Pydantic schemas in `schemas.py`
2. Implement business logic in `services/core.py`  
3. Create API routes in `routes/api.py`
4. Update data models in `models.py`