# AI Marketplace API

API for AI Agent Marketplace - buying, selling, and managing AI agents.

## Features

- **Agent Management**: Create, update, publish, and manage AI agents
- **Marketplace**: Browse, search, and filter published agents
- **Orders & Purchases**: Buy agents and access purchased ones
- **Conversations**: Chat with purchased agents
- **Reviews**: Rate and review agents
- **Seller Dashboard**: Analytics and sales tracking
- **Projects**: Organize conversations into projects
- **Notifications**: Stay updated on sales, reviews, and more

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

4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t ai-marketplace-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-marketplace-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Agents
- `GET /api/v1/agents` - List marketplace agents
- `POST /api/v1/agents` - Create agent draft
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent (draft only)
- `PUT /api/v1/agents/{id}/identity` - Update agent identity
- `PUT /api/v1/agents/{id}/instructions` - Update agent instructions
- `POST /api/v1/agents/{id}/instructions/generate` - Generate instructions with AI
- `PUT /api/v1/agents/{id}/intelligence` - Update AI model config
- `GET /api/v1/agents/{id}/intelligence/recommend` - Get model recommendation
- `GET /api/v1/agents/{id}/knowledge` - List agent documents
- `POST /api/v1/agents/{id}/knowledge` - Upload document
- `DELETE /api/v1/agents/{id}/knowledge/{doc_id}` - Delete document
- `POST /api/v1/agents/{id}/preview` - Preview agent chat
- `DELETE /api/v1/agents/{id}/preview` - Clear preview history
- `POST /api/v1/agents/{id}/publish` - Publish agent
- `POST /api/v1/agents/{id}/unpublish` - Unpublish agent
- `POST /api/v1/agents/{id}/clone` - Clone agent

### AI Models
- `GET /api/v1/ai-models` - List available AI models

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create category

### Instruction Templates
- `GET /api/v1/instruction-templates` - List templates
- `GET /api/v1/instruction-templates/{id}` - Get template

### Users
- `POST /api/v1/users` - Register user
- `GET /api/v1/users/me` - Get current user
- `PUT /api/v1/users/me` - Update current user

### Authentication
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout

### Orders
- `GET /api/v1/orders` - List orders
- `POST /api/v1/orders` - Create order
- `GET /api/v1/orders/{id}` - Get order
- `POST /api/v1/orders/{id}/cancel` - Cancel order

### Purchased Agents
- `GET /api/v1/purchased-agents` - List purchased agents
- `GET /api/v1/purchased-agents/{id}` - Get purchased agent
- `POST /api/v1/purchased-agents/{id}/chat` - Chat with agent
- `GET /api/v1/purchased-agents/{id}/conversations` - List conversations
- `POST /api/v1/purchased-agents/{id}/conversations` - Start conversation

### Conversations
- `GET /api/v1/conversations/{id}` - Get conversation
- `DELETE /api/v1/conversations/{id}` - Delete conversation
- `POST /api/v1/conversations/{id}/messages` - Send message
- `POST /api/v1/conversations/{id}/archive` - Archive conversation

### Reviews
- `GET /api/v1/reviews` - List reviews
- `POST /api/v1/reviews` - Create review
- `PUT /api/v1/reviews/{id}` - Update review
- `DELETE /api/v1/reviews/{id}` - Delete review

### Seller
- `GET /api/v1/seller/dashboard` - Get seller dashboard
- `GET /api/v1/seller/agents` - List seller's agents
- `GET /api/v1/seller/sales` - List seller's sales
- `GET /api/v1/seller/analytics` - Get seller analytics

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{id}` - Get project
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{agent_id}` - Remove from favorites

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### Chats
- `GET /api/v1/chats/recent` - List recent chats
- `GET /api/v1/chats/archived` - List archived chats

### Worklist
- `GET /api/v1/worklist` - Get worklist
- `PATCH /api/v1/worklist/{id}` - Update worklist item

### Connectors
- `GET /api/v1/connectors` - List connectors
- `GET /api/v1/agents/{id}/connectors` - List agent connectors
- `POST /api/v1/agents/{id}/connectors` - Add connector
- `DELETE /api/v1/agents/{id}/connectors/{connector_id}` - Remove connector

## Data Storage

This application uses an in-memory store for data persistence. Data is seeded on startup with sample agents, categories, AI models, and more for demonstration purposes.

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## License

MIT License