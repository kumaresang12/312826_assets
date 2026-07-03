# Product Launch Microsite API

Backend API for managing product launch microsites with content sections, lead capture, and analytics tracking.

## Features

- **Content Management**: Create and manage hero, features, testimonials, and CTA sections
- **Lead Capture**: Handle form submissions with lead tracking and status management
- **Analytics Dashboard**: Track page views, conversion rates, and lead sources
- **In-Memory Storage**: Fast, ephemeral data storage for development and testing

## Quick Start

### Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the server**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000/api/v1/
   - Health check: http://localhost:8000/api/v1/health
   - API docs: http://localhost:8000/docs

### Docker

1. **Build and run**:
   ```bash
   docker build -t product-launch-api .
   docker run -p 8000:8000 product-launch-api
   ```

## API Endpoints

### Content Sections
- `GET /api/v1/content` - List content sections with filtering
- `POST /api/v1/content` - Create new content section
- `GET /api/v1/content/{id}` - Get content section by ID
- `PUT /api/v1/content/{id}` - Update content section
- `DELETE /api/v1/content/{id}` - Delete content section

### Leads
- `GET /api/v1/leads` - List leads with filtering and pagination
- `POST /api/v1/leads` - Create new lead from form submission
- `GET /api/v1/leads/{id}` - Get lead by ID
- `PUT /api/v1/leads/{id}` - Update lead status and notes
- `DELETE /api/v1/leads/{id}` - Delete lead

### Analytics
- `GET /api/v1/analytics/dashboard` - Get dashboard metrics
- `GET /api/v1/analytics/page-views` - Get page view analytics

## Data Models

### Content Section
- Section types: hero, features, testimonials, cta
- Rich content with images and call-to-action buttons
- Display ordering and publish status

### Lead
- Contact information and company details
- Source tracking (hero_cta, features_cta, footer_signup, social_share)
- UTM parameter capture for campaign attribution
- Status workflow: new → contacted → qualified → converted/lost

### Analytics
- Page view tracking with unique visitor counts
- Lead conversion metrics and source analysis
- Dashboard aggregations with date range filtering

## Environment Variables

- `APP_BASE_PATH` - Base path for API routes (optional)
- `DEBUG` - Enable debug mode (default: False)
- `CORS_ORIGINS` - CORS allowed origins (default: *)

## Sample Data

The application includes sample data for testing:
- 4 content sections (hero, features, testimonials, CTA)
- 4 sample leads with different sources and statuses
- 5 days of page view analytics data

## Architecture

- **FastAPI** - Modern Python web framework with automatic API documentation
- **Pydantic** - Data validation using Python type annotations
- **In-Memory Store** - Dict-based storage for fast development iteration
- **Modular Design** - Clean separation of routes, services, and schemas

Perfect for product launch microsites requiring quick deployment and easy customization.