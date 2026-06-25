# AI Marketplace API

API for AI agent marketplace with agent creation workflow, chat, projects, and notifications.

## Features

- **Agents**: Browse, create, and manage AI agents
- **Categories**: Organize agents by category
- **Projects**: Create and manage projects
- **Chats**: Have conversations with AI agents
- **Favorites**: Save favorite agents
- **Notifications**: Receive updates and alerts
- **Connectors**: Connect to external data sources
- **Worklist**: Manage tasks and work items
- **Agent Drafts**: Multi-step agent creation workflow
- **Knowledge Base**: Upload files for agent context

## Quick Start

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t ai-marketplace-api .

# Run the container
docker run -p 8000:8000 ai-marketplace-api
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Agents
- `GET /api/v1/agents` - List agents with search and filtering
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create category
- `GET /api/v1/categories/{category_id}` - Get category
- `PUT /api/v1/categories/{category_id}` - Update category
- `DELETE /api/v1/categories/{category_id}` - Delete category

### Users
- `GET /api/v1/users/me` - Get current user
- `PUT /api/v1/users/me` - Update current user

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{agent_id}` - Remove favorite

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Connectors
- `GET /api/v1/connectors` - List connectors
- `GET /api/v1/connectors/{connector_id}` - Get connector

### Worklist
- `GET /api/v1/worklist` - List worklist items
- `POST /api/v1/worklist` - Create worklist item
- `GET /api/v1/worklist/{item_id}` - Get worklist item
- `PUT /api/v1/worklist/{item_id}` - Update worklist item
- `DELETE /api/v1/worklist/{item_id}` - Delete worklist item

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Files
- `POST /api/v1/files/upload` - Upload file

### Agent Drafts
- `POST /api/v1/agent-drafts` - Create draft
- `GET /api/v1/agent-drafts` - List drafts
- `GET /api/v1/agent-drafts/{draft_id}` - Get draft
- `DELETE /api/v1/agent-drafts/{draft_id}` - Delete draft
- `PUT /api/v1/agent-drafts/{draft_id}/identity` - Update identity
- `PUT /api/v1/agent-drafts/{draft_id}/instructions` - Update instructions
- `POST /api/v1/agent-drafts/{draft_id}/instructions/generate` - Generate instructions
- `POST /api/v1/agent-drafts/{draft_id}/instructions/improve` - Improve instructions
- `GET /api/v1/agent-drafts/{draft_id}/knowledge` - List knowledge files
- `POST /api/v1/agent-drafts/{draft_id}/knowledge` - Upload knowledge file
- `DELETE /api/v1/agent-drafts/{draft_id}/knowledge/{file_id}` - Delete knowledge file
- `GET /api/v1/agent-drafts/{draft_id}/progress` - Get progress

### Instruction Templates
- `GET /api/v1/instruction-templates` - List templates
- `GET /api/v1/instruction-templates/{template_id}` - Get template

### Agent Icons
- `GET /api/v1/agent-icons` - List icons

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional)

## Data Storage

This API uses in-memory storage. Data is seeded on startup with sample data and will be reset when the server restarts.