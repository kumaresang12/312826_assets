# CloudCost Optimization API

Multi-cloud cost optimization tool API built with FastAPI and in-memory storage.

## Features

- **Multi-Cloud Support**: Manage AWS, Azure, and GCP accounts
- **Cost Data Management**: Track and analyze cloud spending across providers
- **Cost Alerting**: Set up threshold-based and anomaly detection alerts
- **Executive Dashboard**: Summary views with spending trends and insights
- **Data Export**: CSV/Excel export capabilities for cost analysis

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
   - API Base URL: `http://localhost:8000/api/v1`
   - Health Check: `http://localhost:8000/api/v1/health`
   - Interactive API Docs: `http://localhost:8000/docs`

### Docker Deployment

1. **Build Image**
   ```bash
   docker build -t cloudcost-api .
   ```

2. **Run Container**
   ```bash
   docker run -p 8000:8000 cloudcost-api
   ```

## API Endpoints

### Cloud Accounts
- `GET /api/v1/cloud-accounts` - List cloud accounts with filtering
- `POST /api/v1/cloud-accounts` - Create new cloud account
- `GET /api/v1/cloud-accounts/{id}` - Get account details
- `PUT /api/v1/cloud-accounts/{id}` - Update account
- `DELETE /api/v1/cloud-accounts/{id}` - Delete account

### Cost Data
- `GET /api/v1/cost-data` - Query cost data with filtering and aggregation
- `GET /api/v1/cost-data/export` - Export cost data as CSV/Excel

### Cost Alerts
- `GET /api/v1/cost-alerts` - List cost alerts
- `POST /api/v1/cost-alerts` - Create new alert rule
- `GET /api/v1/cost-alerts/{id}` - Get alert details
- `PUT /api/v1/cost-alerts/{id}` - Update alert
- `DELETE /api/v1/cost-alerts/{id}` - Delete alert
- `POST /api/v1/cost-alerts/{id}/resolve` - Mark alert as resolved

### Dashboard
- `GET /api/v1/dashboard/summary` - Executive summary with spending trends

## Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Application base path (for reverse proxy deployment)
APP_BASE_PATH=""
```

### Deployment Behind Reverse Proxy

If deploying behind a reverse proxy at a subpath (e.g., `/cloudcost`):

1. Set `APP_BASE_PATH="/cloudcost"` in your environment
2. Configure your proxy to forward requests to the container
3. The API will be available at `/cloudcost/api/v1/`

## Data Model

### Cloud Account
- Supports AWS, Azure, GCP providers
- Stores encrypted credentials and sync status
- Unique constraint on provider + external account ID

### Cost Data
- Daily cost records per account
- Supports multiple currencies (normalized to USD)
- Validation status tracking for data quality

### Cost Alerts
- Threshold breach, month-over-month, and anomaly detection
- Account-specific or provider-level alerts
- Automatic severity calculation based on threshold values

## Sample Data

The application includes sample data for demonstration:
- 3 cloud accounts (AWS, Azure, GCP)
- 30 days of cost history per account
- 3 sample cost alert rules

Sample data is automatically loaded on first startup and persists in memory during the application lifecycle.

## Architecture

- **FastAPI**: Modern async Python web framework
- **Pydantic v2**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based data store (no external database required)
- **Docker Ready**: Production-ready containerization

## Development

### Project Structure
```
├── src/
│   ├── main.py              # FastAPI application and routing setup
│   ├── schemas.py           # Pydantic models for request/response validation
│   ├── database.py          # In-memory store management
│   ├── models.py            # Data model constants
│   ├── routes/
│   │   └── api.py           # API route handlers
│   └── services/
│       └── core.py          # Business logic and CRUD operations
├── app.py                   # Application entry point
├── requirements.txt         # Python dependencies
├── Dockerfile              # Container build configuration
└── README.md               # This file
```

### Adding New Features

1. Define Pydantic schemas in `src/schemas.py`
2. Add business logic functions to `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update entity keys in `src/models.py` if adding new entities

The in-memory storage automatically handles data persistence for the lifetime of the application process.