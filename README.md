# Agricultural Marketplace API

API for agricultural marketplace platform connecting farmers with government procurement.

## Features

- **Farmer Management**: Registration, verification, and profile management
- **Crop Listings**: Create and manage crop listings with quality grades
- **Procurement Orders**: Government procurement workflow with order tracking
- **OTP Verification**: Phone number verification for farmers
- **MSP Integration**: Minimum Support Price reference for crops
- **Digital Receipts**: PDF receipt generation for completed orders

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t agricultural-marketplace .
docker run -p 8000:8000 agricultural-marketplace
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py

# Or using uvicorn directly
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

- API Documentation: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/v1/health`

## API Endpoints

### Farmers
- `GET /api/v1/farmers` - List farmers with filtering and pagination
- `POST /api/v1/farmers` - Register a new farmer
- `GET /api/v1/farmers/{id}` - Get farmer by ID
- `PUT /api/v1/farmers/{id}` - Update farmer details
- `DELETE /api/v1/farmers/{id}` - Delete farmer
- `POST /api/v1/farmers/{id}/verify` - Verify farmer with OTP

### Crops
- `GET /api/v1/crops` - List crop listings with filtering and pagination
- `POST /api/v1/crops` - Create a new crop listing
- `GET /api/v1/crops/{id}` - Get crop listing by ID
- `PUT /api/v1/crops/{id}` - Update crop listing
- `DELETE /api/v1/crops/{id}` - Delete crop listing

### Procurement Orders
- `GET /api/v1/procurement-orders` - List procurement orders with filtering
- `POST /api/v1/procurement-orders` - Create a new procurement order
- `GET /api/v1/procurement-orders/{id}` - Get procurement order by ID
- `PUT /api/v1/procurement-orders/{id}` - Update procurement order
- `DELETE /api/v1/procurement-orders/{id}` - Delete procurement order
- `POST /api/v1/procurement-orders/{id}/accept` - Accept procurement order
- `POST /api/v1/procurement-orders/{id}/reject` - Reject procurement order
- `GET /api/v1/procurement-orders/{id}/receipt` - Download digital receipt

## Data Model

### Farmer
- **id**: Unique identifier (UUID)
- **name**: Farmer name (max 100 chars)
- **phone**: Phone number (unique, 10-15 digits)
- **location**: Farmer location (max 200 chars)
- **preferred_language**: Language preference (en|hi|ta|te|kn)
- **bank_account_number**: Bank account (max 20 chars)
- **bank_ifsc_code**: IFSC code (optional, max 11 chars)
- **bank_name**: Bank name (optional, max 100 chars)
- **verification_status**: pending|verified|rejected
- **created_at/updated_at**: Timestamps

### Crop
- **id**: Unique identifier (UUID)
- **farmer_id**: Reference to farmer
- **crop_type**: rice|wheat|sugarcane|cotton|maize|pulses
- **variety**: Crop variety (max 100 chars)
- **quantity_kg**: Available quantity in kg
- **price_per_kg**: Price per kg
- **harvest_date**: Harvest date
- **quality_grade**: A|B|C quality grade
- **description**: Optional description (max 500 chars)
- **certification_documents**: Array of document URLs
- **certification_status**: pending|approved|rejected|none
- **msp_price**: Government MSP reference price
- **created_at/updated_at**: Timestamps

### Procurement Order
- **id**: Unique identifier (UUID)
- **order_number**: Auto-generated (PO-YYYYMMDD-NNN format)
- **crop_id**: Reference to crop
- **quantity_requested**: Requested quantity in kg
- **offered_price_per_kg**: Offered price per kg
- **total_amount**: Calculated total (quantity × price)
- **delivery_location**: Optional delivery location
- **delivery_date**: Optional delivery date
- **notes**: Optional notes (max 500 chars)
- **status**: pending|accepted|rejected|completed|paid
- **payment_status**: pending|verified|processing|completed
- **rejection_reason**: Reason if rejected
- **created_at/updated_at**: Timestamps

## Business Logic

### Farmer Verification
- Phone number uniqueness enforced across all farmers
- OTP verification required before creating crop listings
- OTP code "123456" accepted for demo purposes

### Crop Management
- Farmers must be verified to create crop listings
- MSP (Minimum Support Price) automatically populated based on crop type
- Certification status auto-set based on uploaded documents

### Procurement Workflow
- Orders follow status flow: pending → accepted/rejected → completed → paid
- Only pending orders can be accepted/rejected
- Deleting crops automatically rejects pending orders for that crop
- Order numbers auto-generated with date-based sequence

### Sample Data
The application includes seed data with:
- 4 sample farmers (2 verified, 2 pending)
- 4 crop listings across different types
- 3 procurement orders (1 accepted, 2 pending)

## Environment Variables

- `APP_BASE_PATH`: Optional base path for reverse proxy deployments
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Store**: Simple dict-based storage (no database required)
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server for production deployment

## Production Considerations

- Replace in-memory storage with persistent database (PostgreSQL recommended)
- Implement proper OTP service integration (SMS gateway)
- Add authentication and authorization middleware
- Set up proper logging and monitoring
- Configure reverse proxy (nginx) for production deployment
- Implement rate limiting and security headers