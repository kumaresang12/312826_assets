# Zelda Application API

REST API for Zelda game character management system built with FastAPI.

## Features

- **Character Management**: Create, read, update, and delete Zelda characters
- **Quest System**: Manage quests with different difficulties and statuses  
- **Item Inventory**: Handle weapons, armor, consumables, and materials
- **Search & Filtering**: Advanced filtering and pagination for all entities
- **In-Memory Storage**: Fast in-memory data store for development

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker

1. **Build and run**:
   ```bash
   docker build -t zelda-api .
   docker run -p 8000:8000 zelda-api
   ```

## API Endpoints

### Characters
- `GET /api/v1/characters` - List all characters with filtering
- `POST /api/v1/characters` - Create a new character
- `GET /api/v1/characters/{id}` - Get character by ID
- `PUT /api/v1/characters/{id}` - Update character
- `DELETE /api/v1/characters/{id}` - Delete character

### Quests
- `GET /api/v1/quests` - List all quests with filtering
- `POST /api/v1/quests` - Create a new quest
- `GET /api/v1/quests/{id}` - Get quest by ID
- `PUT /api/v1/quests/{id}` - Update quest
- `DELETE /api/v1/quests/{id}` - Delete quest

### Items
- `GET /api/v1/items` - List all items with filtering
- `POST /api/v1/items` - Create a new item
- `GET /api/v1/items/{id}` - Get item by ID
- `PUT /api/v1/items/{id}` - Update item
- `DELETE /api/v1/items/{id}` - Delete item

## Sample Data

The application includes sample data for testing:

- **5 Characters**: Link, Princess Zelda, Mipha, Daruk, Urbosa
- **5 Quests**: Various difficulty levels from easy deliveries to legendary battles
- **5 Items**: Weapons, armor, consumables, materials, and key items

## Configuration

Environment variables can be set in `.env` file:

- `APP_BASE_PATH`: Base path prefix for all routes (default: "")

## Development

The application uses:
- **FastAPI** for the web framework
- **Pydantic v2** for data validation
- **In-memory dict** for data storage
- **UUID** for entity IDs
- **Uvicorn** as the ASGI server

## Architecture

```
src/
├── main.py          # FastAPI app setup and static file serving
├── database.py      # In-memory store singleton
├── models.py        # Entity collection keys
├── schemas.py       # Pydantic request/response models
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and CRUD operations
```

All data is stored in memory and will be reset when the application restarts. This is suitable for development and testing purposes.