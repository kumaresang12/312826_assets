# MES Final Test & Pack Pilot API

Manufacturing Execution System API for Final Test & Pack station quality checks, defect management, and pack verification.

## Features

- **Work Order Management**: Create, track, and manage manufacturing work orders
- **Test Results**: Record and analyze electrical test results with pass/fail determination
- **Inspections**: Checklist-based visual inspections with digital signatures
- **Defect Management**: Track defects with severity levels and disposition workflows
- **Serial Number Tracking**: Full traceability with quarantine/release capabilities
- **Pack Verification**: Verify units before packing with automatic validation
- **Dashboard Metrics**: Real-time quality metrics and defect summaries

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t mes-final-test-pack .

# Run the container
docker run -p 8000:8000 mes-final-test-pack
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Work Orders
- `GET /api/v1/work-orders` - List work orders
- `POST /api/v1/work-orders` - Create work order
- `GET /api/v1/work-orders/{id}` - Get work order
- `PUT /api/v1/work-orders/{id}` - Update work order
- `POST /api/v1/work-orders/{id}/start-test` - Start testing

### Test Results
- `GET /api/v1/test-results` - List test results
- `POST /api/v1/test-results` - Create test result
- `GET /api/v1/test-results/{id}` - Get test result

### Inspections
- `GET /api/v1/inspections` - List inspections
- `POST /api/v1/inspections` - Create inspection
- `GET /api/v1/inspections/{id}` - Get inspection
- `PUT /api/v1/inspections/{id}` - Update inspection
- `POST /api/v1/inspections/{id}/complete` - Complete with signature

### Defects
- `GET /api/v1/defects` - List defects
- `POST /api/v1/defects` - Create defect
- `GET /api/v1/defects/{id}` - Get defect
- `PUT /api/v1/defects/{id}` - Update defect
- `POST /api/v1/defects/{id}/disposition` - Set disposition

### Serial Numbers
- `GET /api/v1/serial-numbers` - List serial numbers
- `GET /api/v1/serial-numbers/{id}` - Get serial number
- `POST /api/v1/serial-numbers/{id}/quarantine` - Quarantine unit
- `POST /api/v1/serial-numbers/{id}/release` - Release unit

### Pack Verifications
- `GET /api/v1/pack-verifications` - List pack verifications
- `POST /api/v1/pack-verifications` - Verify for packing

### Defect Codes
- `GET /api/v1/defect-codes` - List defect codes
- `POST /api/v1/defect-codes` - Create defect code
- `GET /api/v1/defect-codes/{id}` - Get defect code
- `PUT /api/v1/defect-codes/{id}` - Update defect code
- `DELETE /api/v1/defect-codes/{id}` - Delete defect code

### Dashboard
- `GET /api/v1/dashboard/metrics` - Quality metrics
- `GET /api/v1/dashboard/defect-summary` - Defect summary

## Sample Data

The application starts with sample data including:
- 4 work orders in various states
- 5 defect codes (VIS-001, VIS-002, ELE-001, ELE-002, MEC-001)
- 3 serial numbers with test results
- 1 completed inspection
- 1 defect record
- 1 pack verification

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |