# Lead Management & Automation API

API for lead capture, scoring, nurture campaigns, and sales routing.

## Features

- **Lead Management**: Capture, score, and segment leads automatically
- **Nurture Campaigns**: Create and manage multi-track nurture campaigns
- **Email Templates**: Manage email templates for different campaign tracks
- **Dashboard**: Real-time statistics and lead distribution

## Quick Start

### Using Docker

```bash
docker build -t lead-management-api .
docker run -p 8000:8000 lead-management-api
```

### Using Python directly

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Leads
- `GET /api/v1/leads` - List leads with filtering and pagination
- `POST /api/v1/leads` - Create a new lead
- `GET /api/v1/leads/{lead_id}` - Get lead details
- `PUT /api/v1/leads/{lead_id}` - Update a lead
- `DELETE /api/v1/leads/{lead_id}` - Delete a lead
- `POST /api/v1/leads/{lead_id}/recalculate-score` - Recalculate lead score

### Campaigns
- `GET /api/v1/campaigns` - List campaigns
- `POST /api/v1/campaigns` - Create a campaign
- `GET /api/v1/campaigns/{campaign_id}` - Get campaign details
- `PUT /api/v1/campaigns/{campaign_id}` - Update a campaign
- `DELETE /api/v1/campaigns/{campaign_id}` - Delete a campaign
- `POST /api/v1/campaigns/{campaign_id}/enroll` - Enroll a lead

### Email Templates
- `GET /api/v1/email-templates` - List templates
- `POST /api/v1/email-templates` - Create a template
- `GET /api/v1/email-templates/{template_id}` - Get template details
- `PUT /api/v1/email-templates/{template_id}` - Update a template
- `DELETE /api/v1/email-templates/{template_id}` - Delete a template

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/segment-distribution` - Get segment distribution
- `GET /api/v1/dashboard/recent-leads` - Get recent leads

### Health
- `GET /api/v1/health` - Health check

## Lead Scoring

Leads are automatically scored based on:
- **Demographic factors (40%)**: Name, job title, phone
- **Behavioral factors (35%)**: Status, activity
- **Firmographic factors (25%)**: Company, email domain, source

## Segments

| Segment | Score Range |
|---------|-------------|
| S1 | 90-100 |
| S2 | 80-89 |
| S3 | 70-79 |
| S4 | 60-69 |
| S5 | 50-59 |
| S6 | 40-49 |
| S7 | 30-39 |
| S8 | 20-29 |
| S9 | 10-19 |
| S10 | 0-9 |

## Lead Sources

- LC-01: Website Form (Tier 1)
- LC-02: Webinar Registration (Tier 2)
- LC-03: Content Download (Tier 3)
- LC-04: Partner Referral (Tier 2)
- LC-05: Social Media (Tier 4)
- LC-06: Direct Sales Contact (Tier 1)
- LC-07: Event Attendee (Tier 3)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for API routes | (empty) |