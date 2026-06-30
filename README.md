# AI Agent Marketplace API

API for AI agent marketplace - creation, discovery, listing management, and transactions.

## Features

- **Agent Management**: Create, update, delete, and publish AI agents
- **Knowledge Files**: Upload and manage knowledge files for agents
- **Marketplace**: Browse and discover published agents
- **Favorites**: Save favorite agents for quick access
- **Projects**: Organize agents into projects
- **Worklist**: Track and manage agent-related tasks
- **Dashboard**: View aggregated statistics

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
docker build -t ai-agent-marketplace .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-agent-marketplace
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Agents
- `GET /api/v1/agents` - List agents with filtering and pagination
- `POST /api/v1/agents` - Create a new agent
- `GET /api/v1/agents/{agent_id}` - Get agent by ID
- `PUT /api/v1/agents/{agent_id}` - Update an agent
- `DELETE /api/v1/agents/{agent_id}` - Delete an agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent to marketplace
- `POST /api/v1/agents/{agent_id}/test` - Test an agent with a message

### Knowledge Files
- `GET /api/v1/knowledge-files` - List knowledge files for an agent
- `POST /api/v1/knowledge-files` - Upload a knowledge file
- `DELETE /api/v1/knowledge-files/{file_id}` - Delete a knowledge file

### Marketplace
- `GET /api/v1/marketplace` - List published agents
- `GET /api/v1/marketplace/{agent_id}` - Get marketplace agent details

### Favorites
- `GET /api/v1/favorites` - List favorite agents
- `POST /api/v1/favorites` - Add agent to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Worklist
- `GET /api/v1/worklist` - List worklist items
- `POST /api/v1/worklist` - Create a worklist item
- `GET /api/v1/worklist/{item_id}` - Get worklist item by ID
- `PUT /api/v1/worklist/{item_id}` - Update a worklist item
- `DELETE /api/v1/worklist/{item_id}` - Delete a worklist item

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This application uses an in-memory store for data persistence. Data will be reset when the application restarts. The store is automatically seeded with sample data on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes | (empty) |

## License

MIT