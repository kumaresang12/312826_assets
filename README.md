# Inventory Replenishment API

ERP inventory monitoring, purchase request generation, approval workflows, and warehouse receipt handling system.

## Features

- **Inventory Management**: Track stock levels with ABC classification and automated reorder alerts
- **Purchase Requests**: Generate and manage purchase requests with approval workflows
- **Warehouse Receipts**: Handle incoming shipments with variance tracking and inspection notes
- **Dashboard Analytics**: Real-time statistics and key performance indicators
- **Auto-Approval Rules**: Automated approval for requests under $1,000, escalation for higher amounts

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t inventory-api .
docker run -p 8000:8000 inventory-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at http://localhost:8000

## API Documentation

- **Interactive Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Key Endpoints

### Inventory Items
- `GET /api/v1/inventory-items` - List inventory with filtering and pagination
- `POST /api/v1/inventory-items` - Create new inventory item
- `GET /api/v1/inventory-items/{id}` - Get inventory item details
- `PUT /api/v1/inventory-items/{id}` - Update inventory item
- `DELETE /api/v1/inventory-items/{id}` - Delete inventory item

### Purchase Requests
- `GET /api/v1/purchase-requests` - List purchase requests with filtering
- `POST /api/v1/purchase-requests` - Create new purchase request
- `POST /api/v1/purchase-requests/{id}/approve` - Approve purchase request
- `POST /api/v1/purchase-requests/{id}/reject` - Reject purchase request

### Warehouse Receipts
- `GET /api/v1/warehouse-receipts` - List warehouse receipts
- `POST /api/v1/warehouse-receipts` - Create warehouse receipt
- `PUT /api/v1/warehouse-receipts/{id}` - Update receipt status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

### Inventory Status Calculation
- **Out of Stock**: Quantity = 0
- **Reorder Needed**: Quantity ≤ reorder point
- **Low Stock**: Quantity < minimum stock level
- **In Stock**: Quantity ≥ minimum stock level

### Purchase Request Approval
- **Auto-Approve**: Requests < $1,000
- **Manager Approval**: Requests $1,000 - $4,999
- **Finance Approval**: Requests ≥ $5,000

### ABC Classification
- **Class A**: High-value, critical items
- **Class B**: Medium-value items
- **Class C**: Low-value, high-volume items

## Data Model

### Inventory Item
- Unique SKU codes with supplier information
- Stock levels with min/max thresholds
- ABC classification for priority management
- Lead time tracking for procurement planning

### Purchase Request
- Auto-generated request numbers (PR-NNNN format)
- Total amount calculation based on quantity × unit cost
- Priority levels: critical, high, normal, low
- Approval workflow with comments and timestamps

### Warehouse Receipt
- Auto-generated receipt numbers (WR-NNNN format)
- Expected vs. received quantity variance tracking
- Status progression: pending → received → inspected → posted
- Integration with purchase request lifecycle

## Sample Data

The application includes realistic sample data:
- Office supplies with varying stock levels
- Purchase requests in different approval states  
- Warehouse receipts with variance scenarios
- Dashboard metrics for immediate testing

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base URL path for deployment (default: "")
- `DEBUG`: Enable debug mode (default: true)
- `LOG_LEVEL`: Logging level (default: INFO)

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Fast development and testing without database dependencies
- **Docker Ready**: Production-ready containerization

The system uses an in-memory data store for simplicity and fast development. For production use, integrate with your preferred database system while maintaining the same API contracts.