# Sales Lead Workflow API

API for managing sales leads, assignments, and notifications in a CRM workflow.

## Features

- **Lead Management**: Create, update, delete, and query sales leads
- **Quality Scoring**: Automatic quality score calculation based on lead data
- **Lead Submission**: Submit leads for manager review when quality threshold is met
- **Lead Assignment**: Assign leads to sales team members with full history tracking
- **Team Management**: Manage sales reps and managers with workload monitoring
- **Notifications**: Real-time notifications for lead submissions and assignments
- **Dashboard**: Comprehensive statistics and metrics

## Setup

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t sales-lead-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 sales-lead-api
```

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Leads
- `GET /api/v1/leads` - List leads with filtering and pagination
- `POST /api/v1/leads` - Create a new lead
- `GET /api/v1/leads/{lead_id}` - Get lead details
- `PUT /api/v1/leads/{lead_id}` - Update a lead
- `DELETE /api/v1/leads/{lead_id}` - Delete a lead
- `POST /api/v1/leads/{lead_id}/submit` - Submit lead for review
- `POST /api/v1/leads/{lead_id}/assign` - Assign lead to team member
- `GET /api/v1/leads/{lead_id}/quality-score` - Get quality score breakdown
- `GET /api/v1/leads/{lead_id}/assignment-history` - Get assignment history

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Create team member
- `GET /api/v1/team-members/{member_id}` - Get team member
- `PUT /api/v1/team-members/{member_id}` - Update team member
- `DELETE /api/v1/team-members/{member_id}` - Delete team member

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/mark-all-read` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Quality Score Calculation

Quality score is calculated based on:
- **Field Completeness (40%)**: 4 points per completed required field (10 fields)
- **Budget Score (25%)**: 
  - over_500k: 25 points
  - 100k_500k: 20 points
  - 50k_100k: 15 points
  - 10k_50k: 10 points
  - under_10k: 5 points
- **Timeline Score (20%)**:
  - immediate: 20 points
  - 1_3_months: 16 points
  - 3_6_months: 12 points
  - 6_12_months: 8 points
  - over_12_months: 4 points
- **Authority Score (15%)**:
  - decision_maker: 15 points
  - influencer: 12 points
  - evaluator: 8 points
  - end_user: 4 points

A lead requires a quality score of 70+ to be submitted for review.

## Business Rules

- Leads can only be submitted when status is 'new' and quality_score >= 70
- Leads can only be assigned when status is 'pending_review'
- Re-assignment increments the reassignment_count
- Team members cannot be deleted if they have active assigned leads
- High workload warning is shown when a team member has >15 active leads