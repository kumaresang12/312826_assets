# Support Platform API

A comprehensive support platform API built with FastAPI for managing customer tickets, SLA tracking, and support operations.

## Features

- **Ticket Management**: Create, update, track, and escalate support tickets
- **Customer Management**: Maintain customer profiles with tier-based SLA configurations
- **SLA Monitoring**: Real-time SLA tracking with breach detection and dashboard metrics
- **Priority-based Routing**: Automatic team assignment based on product categories
- **Escalation Workflow**: Multi-level escalation system with automatic routing
- **Search & Filtering**: Advanced filtering across tickets and customers
- **Dashboard Analytics**: Comprehensive SLA and workload metrics

## Quick Start

### Using Docker

1. **Build and run the container:**
   ```bash
   docker build -t support-platform-api .
   docker run -p 8000:8000 support-platform-api
   ```

2. **Access the API:**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

## API Overview

### Core Endpoints

- **Tickets**
  - `GET /api/v1/tickets` - List tickets with filtering and pagination
  - `POST /api/v1/tickets` - Create new ticket
  - `GET /api/v1/tickets/{id}` - Get ticket details
  - `PUT /api/v1/tickets/{id}` - Update ticket
  - `POST /api/v1/tickets/{id}/escalate` - Escalate ticket

- **Customers**
  - `GET /api/v1/customers` - List customers
  - `POST /api/v1/customers` - Create customer
  - `GET /api/v1/customers/{id}` - Get customer details
  - `PUT /api/v1/customers/{id}` - Update customer

- **Analytics**
  - `GET /api/v1/sla-dashboard` - SLA metrics and team workload

### SLA Configuration

The system implements a priority and tier-based SLA matrix:

| Priority | Enterprise | Premium | Standard | Basic |
|----------|------------|---------|----------|-------|
| P1 | 15min/2hr | 30min/4hr | 1hr/8hr | 2hr/24hr |
| P2 | 1hr/8hr | 2hr/12hr | 4hr/24hr | 8hr/48hr |
| P3 | 4hr/24hr | 8hr/48hr | 24hr/72hr | 48hr/168hr |
| P4 | 8hr/72hr | 24hr/168hr | 72hr/336hr | 168hr/720hr |

### Team Assignment Rules

- **CORE/APP** → PRODUCT teams
- **INT** → INTEGRATION_SUPPORT  
- **INFRA** → INFRA_CRITICAL
- **DATA** → DATA_ENGINEERING
- **SEC** → SECURITY_CRITICAL

## Sample Data

The application includes seed data with:
- 4 customers across different tiers (Enterprise, Premium, Standard, Basic)
- 5 sample tickets demonstrating various scenarios and priorities
- Realistic business scenarios for testing

## Configuration

Set environment variables in `.env` file:
- `APP_BASE_PATH`: Base path for subdirectory deployment (optional)

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Storage**: Dict-based storage for development/demo
- **Pydantic**: Data validation and serialization
- **SLA Engine**: Real-time SLA calculation and breach detection
- **Escalation System**: Multi-level escalation with automatic routing

## Testing

Access the interactive API documentation at `/docs` to test all endpoints with the pre-populated sample data.

The application starts with sample tickets in various states to demonstrate SLA tracking, escalation workflows, and dashboard metrics.