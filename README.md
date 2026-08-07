# Marketing Automation Campaign Management API

API for managing Marketo/Adobe automation campaigns, lead scoring, and sales alerts.

## Features

- **Campaign Management**: Create and manage welcome, nurture, scoring, and alert campaigns
- **Lead Scoring**: Automatic lead scoring based on company size, job title, and engagement
- **Sales Alerts**: Intelligent alerts for high-value prospects and engagement activities
- **Territory Routing**: Auto-assign leads to sales territories based on company attributes
- **Consent Management**: GDPR, CCPA, and CASL compliance tracking

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t marketing-automation-api .
docker run -p 8000:8000 marketing-automation-api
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

- **OpenAPI/Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Campaigns
- `GET /api/v1/campaigns` - List campaigns with filtering
- `POST /api/v1/campaigns` - Create new campaign
- `GET /api/v1/campaigns/{id}` - Get campaign details
- `PUT /api/v1/campaigns/{id}` - Update campaign
- `DELETE /api/v1/campaigns/{id}` - Delete campaign

### Leads
- `GET /api/v1/leads` - List leads with filtering
- `POST /api/v1/leads` - Create new lead
- `GET /api/v1/leads/{id}` - Get lead details  
- `PUT /api/v1/leads/{id}` - Update lead
- `DELETE /api/v1/leads/{id}` - Delete lead

### Sales Alerts
- `GET /api/v1/sales-alerts` - List sales alerts
- `POST /api/v1/sales-alerts` - Create sales alert
- `GET /api/v1/sales-alerts/{id}` - Get alert details
- `PUT /api/v1/sales-alerts/{id}` - Update alert status

## Business Logic

### Lead Scoring
Leads are automatically scored based on:
- **Company Size**: 10-25 points (larger companies score higher)
- **Job Title**: 15-20 points (C-level and VP roles score higher)
- **UTM Source**: 10 points (LinkedIn, Google Ads, conferences)
- **Maximum Score**: 100 points

### Lead Status Progression
- **Inquiry** → **Marketing Engaged** (25+ points)
- **Marketing Engaged** → **MQL** (50+ points)  
- **MQL** → **SAL** (75+ points)
- **SAL** → **SQL** (100+ points)

### Territory Assignment
Leads are auto-assigned to territories based on company attributes:
- **Technology**: Tech, software, digital companies
- **Healthcare**: Health, medical, pharma companies
- **Financial**: Finance, banking, capital companies
- **General**: All other companies

### Alert Deduplication
Prevents multiple alerts of the same type for the same lead within 24 hours.

## Data Models

### Campaign Types
- **welcome**: Onboarding sequences for new prospects
- **nurture**: Long-term relationship building campaigns
- **scoring**: Lead scoring and threshold-based campaigns  
- **alert**: Sales alert and notification campaigns

### Alert Types
- **demo_request**: Prospect requested product demonstration
- **email_reply**: Lead replied to marketing email
- **high_score**: Lead reached scoring threshold
- **pricing_visit**: Multiple visits to pricing page
- **high_value_account**: Enterprise prospect engagement

## Environment Variables

```bash
# Optional: Set base path for deployment
APP_BASE_PATH="/marketing-api"

# Development port override
PORT=8000
```

## Sample Data

The application includes realistic sample data:
- **3 marketing campaigns** (welcome, nurture, scoring)
- **4 sample leads** across different industries
- **3 sales alerts** with various trigger types

## Development

The application uses an in-memory data store for simplicity. Data persists for the lifetime of the process but is reset on restart.

For production deployments, consider integrating with:
- PostgreSQL or MySQL for persistent storage
- Redis for caching and session management
- External services for email delivery and webhook notifications

## License

MIT License