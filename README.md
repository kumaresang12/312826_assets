# AI Marketplace - Agent Creation Platform API

API for creating, configuring, testing, and publishing custom AI agents.

## Features

- **Agent Management**: Create, configure, test, and publish AI agents
- **Project Organization**: Organize agents into projects
- **Intelligence Models**: Choose from multiple AI models with different capabilities
- **Knowledge Files**: Upload documents to enhance agent responses
- **Prompt Examples**: Define example prompts for agents
- **Chat Sessions**: Test agents through interactive chat
- **Marketplace**: Browse and favorite published agents
- **Worklist**: Track tasks and to-dos
- **Dashboard**: View statistics and recent activity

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

3. Access the API at http://localhost:8000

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
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{user_id}` - Get user by ID

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `GET /api/v1/notifications/count` - Get unread count

### Projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects` - List projects
- `GET /api/v1/projects/{project_id}` - Get project
- `PATCH /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents` - List agents
- `GET /api/v1/agents/{agent_id}` - Get agent
- `PATCH /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent
- `POST /api/v1/agents/{agent_id}/archive` - Archive agent
- `POST /api/v1/agents/{agent_id}/test` - Test agent

### Knowledge Files
- `POST /api/v1/agents/{agent_id}/knowledge-files` - Upload file
- `GET /api/v1/agents/{agent_id}/knowledge-files` - List files
- `DELETE /api/v1/agents/{agent_id}/knowledge-files/{file_id}` - Delete file

### Prompt Examples
- `POST /api/v1/agents/{agent_id}/prompt-examples` - Create example
- `GET /api/v1/agents/{agent_id}/prompt-examples` - List examples
- `PATCH /api/v1/agents/{agent_id}/prompt-examples/{example_id}` - Update
- `DELETE /api/v1/agents/{agent_id}/prompt-examples/{example_id}` - Delete

### Chat Sessions
- `POST /api/v1/chat-sessions` - Create session
- `GET /api/v1/chat-sessions` - List sessions
- `GET /api/v1/chat-sessions/{session_id}` - Get session
- `DELETE /api/v1/chat-sessions/{session_id}` - Delete session
- `POST /api/v1/chat-sessions/{session_id}/archive` - Archive session
- `POST /api/v1/chat-sessions/{session_id}/messages` - Send message
- `DELETE /api/v1/chat-sessions/{session_id}/messages` - Clear messages

### Intelligence Models
- `GET /api/v1/intelligence-models` - List models
- `GET /api/v1/intelligence-models/{model_id}` - Get model
- `POST /api/v1/intelligence-models/recommend` - Get recommendation

### Instruction Templates
- `GET /api/v1/instruction-templates` - List templates
- `GET /api/v1/instruction-templates/{template_id}` - Get template
- `POST /api/v1/instructions/generate` - Generate instructions
- `POST /api/v1/instructions/improve` - Improve instructions

### Marketplace
- `GET /api/v1/marketplace/agents` - Browse published agents

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{agent_id}` - Remove favorite

### Worklist
- `POST /api/v1/worklist` - Create item
- `GET /api/v1/worklist` - List items
- `GET /api/v1/worklist/{item_id}` - Get item
- `PATCH /api/v1/worklist/{item_id}` - Update item
- `DELETE /api/v1/worklist/{item_id}` - Delete item
- `PATCH /api/v1/worklist/{item_id}/status` - Update status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/activity` - Get recent activity

### Connectors
- `GET /api/v1/connectors` - List connectors
- `GET /api/v1/connectors/{connector_id}` - Get connector

### Files
- `POST /api/v1/files/upload` - Upload file

### Search
- `GET /api/v1/search` - Global search

### Icons
- `GET /api/v1/icons` - Get icon options

## Data Storage

This application uses in-memory storage for simplicity. Data will be reset when the application restarts. For production use, integrate with a persistent database.

## License

MIT