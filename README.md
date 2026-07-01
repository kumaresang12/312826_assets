# Help & Support API

API for Help & Support platform providing documentation, FAQs, product walkthroughs, and training materials.

## Features

- **Documents Management**: Create, read, update, delete documentation resources with categories (user guides, product walkthroughs, training materials)
- **FAQ System**: Manage frequently asked questions organized by categories
- **Notifications**: User notification system with read/unread tracking
- **Global Search**: Search across documents and FAQs
- **Support Contacts**: Retrieve support contact information

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t help-support-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 help-support-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Documents
- `GET /api/v1/documents` - List documents with filtering and pagination
- `POST /api/v1/documents` - Create a new document
- `GET /api/v1/documents/{id}` - Get a specific document
- `PUT /api/v1/documents/{id}` - Update a document
- `DELETE /api/v1/documents/{id}` - Delete a document
- `GET /api/v1/documents/{id}/view` - Get document view URL (increments view count)
- `GET /api/v1/documents/{id}/download` - Get document download URL (increments download count)

### FAQs
- `GET /api/v1/faqs` - List FAQs with filtering and pagination
- `POST /api/v1/faqs` - Create a new FAQ
- `GET /api/v1/faqs/{id}` - Get a specific FAQ
- `PUT /api/v1/faqs/{id}` - Update an FAQ
- `DELETE /api/v1/faqs/{id}` - Delete an FAQ
- `GET /api/v1/faq-categories` - List all FAQ categories with counts

### Notifications
- `GET /api/v1/notifications` - List notifications with filtering
- `PATCH /api/v1/notifications/{id}/read` - Mark notification as read
- `PATCH /api/v1/notifications/read-all` - Mark all notifications as read
- `GET /api/v1/notifications/unread-count` - Get unread notification count

### Support
- `GET /api/v1/support-contacts` - Get support contact information

### Search
- `GET /api/v1/search` - Global search across documents and FAQs

## Query Parameters

### Documents List
- `category`: Filter by category (user_guide, product_walkthrough, training)
- `search`: Search in title and description
- `sort_by`: Sort field (title, published_date, created_at)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 6, max: 100)

### FAQs List
- `category`: Filter by category (general, construct, projects, prompts, agents)
- `search`: Search in question and answer
- `sort_by`: Sort field (question, display_order, created_at)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

### Notifications List
- `is_read`: Filter by read status (true/false)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 10, max: 50)

### Global Search
- `q`: Search query (required, min 2 chars)
- `type`: Content type filter (all, documents, faqs)
- `limit`: Max results per type (default: 5, max: 20)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (optional)