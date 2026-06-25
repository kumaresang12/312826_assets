# AI Marketplace API

API for an AI agent marketplace where sellers create and publish AI agents and buyers browse and purchase them.

## Features

- **User Management**: Registration, authentication, and profile management
- **Agent Creation**: Multi-step agent builder with identity, instructions, intelligence, and knowledge configuration
- **Marketplace**: Browse, search, and filter published agents
- **Purchasing**: Order management and agent library
- **Seller Dashboard**: Analytics, earnings tracking, and agent management
- **Chat System**: Project-based chat organization with AI agent integration
- **Notifications**: Real-time notification system
- **Worklist**: Task management for users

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t ai-marketplace-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-marketplace-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `GET /api/v1/auth/me` - Get current user

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent
- `PUT /api/v1/agents/{id}/identity` - Update agent identity
- `PUT /api/v1/agents/{id}/instructions` - Update agent instructions
- `PUT /api/v1/agents/{id}/intelligence` - Update agent intelligence
- `POST /api/v1/agents/{id}/publish` - Publish agent
- `POST /api/v1/agents/{id}/clone` - Clone agent

### Marketplace
- `GET /api/v1/marketplace` - Browse marketplace
- `GET /api/v1/marketplace/{listing_id}` - Get listing details

### Orders
- `GET /api/v1/orders` - List orders
- `POST /api/v1/orders` - Create order
- `GET /api/v1/orders/{id}` - Get order
- `POST /api/v1/orders/{id}/cancel` - Cancel order

### Library
- `GET /api/v1/library` - List purchased agents
- `GET /api/v1/library/{access_id}` - Get purchased agent details

### Seller
- `GET /api/v1/seller/dashboard` - Get seller dashboard
- `GET /api/v1/seller/agents` - List seller's agents
- `GET /api/v1/seller/earnings` - Get seller earnings

### Projects & Chats
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `POST /api/v1/chats/{id}/messages` - Send message

## Test Credentials

The application comes with pre-seeded data:

| Email | Password | Role |
|-------|----------|------|
| alice@example.com | password123 | seller |
| bob@example.com | password123 | seller |
| charlie@example.com | password123 | buyer |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for all routes | (empty) |

## Architecture

- **Framework**: FastAPI
- **Storage**: In-memory dictionary (for demo purposes)
- **Authentication**: Session-based (simulated)

## License

MIT