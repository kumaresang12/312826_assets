# ChronoQuest Game API

FastAPI backend for managing time-manipulation roguelike game data with players, sessions, and leaderboards.

## Features

- **Player Management**: Create and manage player accounts with prestige levels, playtime tracking, and status management
- **Game Sessions**: Track active game sessions with biome selection, scoring, and ability usage
- **Leaderboards**: Dynamic leaderboards with category filtering (daily/weekly/monthly/alltime) and regional rankings
- **In-Memory Storage**: Fast, lightweight data storage using Python dictionaries
- **Full API Documentation**: Auto-generated OpenAPI/Swagger documentation

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t chronoquest-api .
docker run -p 8000:8000 chronoquest-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## Endpoints

### Players
- `GET /api/v1/players` - List players with filtering and pagination
- `POST /api/v1/players` - Create new player
- `GET /api/v1/players/{id}` - Get player details
- `PUT /api/v1/players/{id}` - Update player
- `DELETE /api/v1/players/{id}` - Delete player (cascades to sessions/leaderboards)

### Game Sessions
- `GET /api/v1/sessions` - List game sessions with filtering
- `POST /api/v1/sessions` - Create new game session
- `GET /api/v1/sessions/{id}` - Get session details
- `PUT /api/v1/sessions/{id}` - Update session (auto-sets end time)
- `DELETE /api/v1/sessions/{id}` - Delete session

### Leaderboards
- `GET /api/v1/leaderboards` - Get leaderboard entries with category/region filtering
- `GET /api/v1/leaderboards/{id}` - Get specific leaderboard entry

## Data Models

### Player
- Unique username and email
- Status: active, inactive, banned
- Prestige level (0-20)
- Playtime and game statistics
- Highest score tracking

### Game Session  
- Linked to player account
- Biome selection (forest, cavern, ruins)
- Real-time score and ability tracking
- Auto-generated session IDs (SESS-NNNNNN)

### Leaderboard Entry
- Category-based rankings (daily/weekly/monthly/alltime)
- Regional filtering (global/na/eu/asia)
- Score verification system
- Dynamic rank calculation

## Configuration

Set environment variables in `.env` file:

```bash
APP_BASE_PATH=""  # Base path for deployment (e.g., "/api" for subpath deployment)
DEBUG=false
LOG_LEVEL=info
```

## Sample Data

The application automatically seeds with sample players, sessions, and leaderboard entries on startup. Data includes:

- 4 sample players with varying prestige levels and activity
- 3 sample game sessions across different biomes  
- 3 sample leaderboard entries with different categories

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization using Python type hints
- **In-Memory Storage**: Dictionary-based storage for development and testing
- **Modular Design**: Separated routes, schemas, services, and data layers

## Development

The codebase follows clean architecture principles:

- `src/routes/` - API endpoint definitions
- `src/schemas/` - Pydantic models for request/response validation
- `src/services/` - Business logic and data operations
- `src/database.py` - In-memory storage management

All CRUD operations include proper validation, error handling, and maintain referential integrity through cascade operations.