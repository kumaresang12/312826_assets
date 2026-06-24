# React Migration Tracker API

API for tracking React migration projects, test cases, and support tickets during hypercare phase.

## Features

- **Applications**: Track applications in migration scope with status, priority, and completion tracking
- **Test Cases**: Manage test cases linked to applications with various test types and execution tracking
- **Support Tickets**: Track support tickets during hypercare with severity levels and resolution tracking
- **Dashboard**: Aggregated statistics across all entities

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

3. Access the API at `http://localhost:8000/api/v1`

### Docker

1. Build the image:
   ```bash
   docker build -t react-migration-tracker .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 react-migration-tracker
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Applications
- `GET /api/v1/applications` - List applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application (cascades to test cases and tickets)

### Test Cases
- `GET /api/v1/test-cases` - List test cases (with filtering, sorting, pagination)
- `POST /api/v1/test-cases` - Create new test case
- `GET /api/v1/test-cases/{id}` - Get test case details
- `PUT /api/v1/test-cases/{id}` - Update test case
- `DELETE /api/v1/test-cases/{id}` - Delete test case

### Support Tickets
- `GET /api/v1/support-tickets` - List support tickets (with filtering, sorting, pagination)
- `POST /api/v1/support-tickets` - Create new support ticket
- `GET /api/v1/support-tickets/{id}` - Get support ticket details
- `PUT /api/v1/support-tickets/{id}` - Update support ticket
- `DELETE /api/v1/support-tickets/{id}` - Delete support ticket

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## Query Parameters

### Filtering
- Applications: `status`, `priority`, `search` (name/description)
- Test Cases: `application_id`, `status`, `test_type`, `search` (title)
- Support Tickets: `application_id`, `status`, `severity`, `search` (title/ticket_number)

### Sorting
- `sort_by` - Field to sort by
- `order` - `asc` or `desc` (default: desc)

### Pagination
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Status Enums

### Application Status
- `pending`, `in_progress`, `testing`, `hypercare`, `completed`

### Test Case Status
- `pending`, `passed`, `failed`, `blocked`

### Support Ticket Status
- `open`, `in_progress`, `resolved`, `closed`

### Priority/Severity
- `low`, `medium`, `high`, `critical`

### Test Types
- `unit`, `integration`, `e2e`, `regression`, `smoke`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## Data Storage

This application uses in-memory storage. Data persists for the lifetime of the process and is seeded with sample data on startup.