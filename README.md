# Component Migration Tracker API

API for tracking Angular to React component migration progress, managing migration tasks, and monitoring project health.

## Features

- **Component Management**: Track components being migrated from Angular to React
- **Migration Tasks**: Create and manage tasks associated with component migrations
- **Dashboard Statistics**: Get aggregated statistics about migration progress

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

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the image:
```bash
docker build -t component-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 component-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component by ID
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks (with filtering, sorting, pagination)
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{task_id}` - Get migration task by ID
- `PUT /api/v1/migration-tasks/{task_id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a migration task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `component_type` - Filter by type (atom, molecule, organism, page)
- `migration_status` - Filter by status (pending, in_progress, review, completed)
- `priority` - Filter by priority (low, medium, high, critical)
- `sort_by` - Sort by field (name, component_type, migration_status, priority, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Migration Tasks List
- `search` - Search by task title
- `component_id` - Filter by component
- `status` - Filter by status (todo, in_progress, blocked, done)
- `task_type` - Filter by type (conversion, testing, documentation, review)
- `sort_by` - Sort by field (title, status, task_type, estimated_hours, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Model

### Component
- `id` - UUID (auto-generated)
- `name` - Component name (1-100 characters)
- `component_type` - Type: atom, molecule, organism, page
- `angular_path` - Path to Angular component
- `react_path` - Path to React component (optional)
- `description` - Component description (optional)
- `priority` - Priority: low, medium, high, critical
- `migration_status` - Status: pending, in_progress, review, completed
- `has_rxjs` - Whether component uses RxJS
- `has_ngrx` - Whether component uses NgRx
- `complexity_score` - Complexity score (1-10)
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### Migration Task
- `id` - UUID (auto-generated)
- `title` - Task title (1-150 characters)
- `component_id` - Reference to component
- `task_type` - Type: conversion, testing, documentation, review
- `description` - Task description (optional)
- `status` - Status: todo, in_progress, blocked, done
- `estimated_hours` - Estimated hours (0.5-100, optional)
- `actual_hours` - Actual hours spent (0-500, optional)
- `assignee` - Person assigned (optional)
- `notes` - Additional notes (optional)
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)