# Procurement Workflow API

End-to-end procurement workflow system for purchase requests, approvals, and order management.

## Features

- **Purchase Request Management**: Create, update, and track purchase requests through approval workflows
- **Multi-Tier Approval System**: Configurable approval tiers based on amount thresholds and categories
- **Purchase Order Generation**: Convert approved requests into purchase orders
- **Vendor Management**: Maintain vendor database with performance tracking
- **Business Rules Engine**: Automated workflow routing based on amount, category, and compliance requirements

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t procurement-api .
docker run -p 8000:8000 procurement-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

- **API Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

## API Overview

### Purchase Requests (`/api/v1/purchase-requests`)
- Create and manage purchase requests
- Submit for approval workflow
- Filter by status, requester, category, amount range
- Automatic PR number generation (PR-YYYY-NNNN)

### Approvals (`/api/v1/approvals`)  
- View pending approval tasks
- Approve or reject requests with comments
- Multi-tier approval workflow (tier1-tier5)
- Auto-escalation after 48 hours

### Purchase Orders (`/api/v1/purchase-orders`)
- Generate POs from approved requests
- Track order status (draft → sent → acknowledged → delivered)
- Automatic PO number generation (PO-YYYY-NNNN)
- Vendor integration

### Vendors (`/api/v1/vendors`)
- Vendor database with contact information
- Performance scoring and order history
- Category preferences and payment terms
- Automatic vendor code generation (VEN-NNNNNN)

## Business Rules

### Approval Thresholds
- **$0 - $5K**: Tier 1 approval required
- **$5K - $25K**: Tier 1 + Tier 2 approval required  
- **$25K - $100K**: Tier 1-3 approval required
- **$100K - $500K**: Tier 1-4 approval required
- **$500K+**: Tier 1-5 approval required

### Special Cases
- **IT Equipment > $10K**: Additional compliance approval required
- **Delivery Date**: Minimum 3 business days from submission
- **Vendor Status**: Must be active to create purchase orders
- **Draft Requests**: Only draft requests can be edited or deleted

### Supported Categories
- IT Equipment
- Professional Services  
- Facilities
- Compliance
- Other

### Supported Currencies
- USD (default)
- EUR  
- GBP

## Sample Data

The application seeds with sample vendors and purchase requests on startup:

- **TechPro Solutions**: IT equipment and services vendor
- **Office Supplies Inc**: Facilities and general supplies
- **Compliance Experts LLC**: Compliance and professional services

## Data Storage

This implementation uses in-memory storage for demonstration purposes. All data is reset when the application restarts. For production use, integrate with a persistent database system.

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application and static file serving
├── schemas.py           # Pydantic request/response models  
├── routes/
│   └── api.py          # API route handlers
├── services/
│   └── core.py         # Business logic and in-memory CRUD
└── database.py         # In-memory store configuration
```

### Adding New Features

1. **New Endpoints**: Add routes in `src/routes/api.py`
2. **Business Logic**: Implement in `src/services/core.py` 
3. **Data Models**: Define Pydantic schemas in `src/schemas.py`
4. **Validation**: Add custom validation in service functions

### Configuration

Environment variables can be set via `.env` file:

```bash
# Copy example configuration
cp .env.example .env

# Edit configuration
vim .env
```

## API Documentation

Full interactive API documentation is available at `/docs` when the server is running. This includes:

- Complete endpoint documentation
- Request/response schemas
- Try-it-out functionality
- Authentication requirements (when implemented)