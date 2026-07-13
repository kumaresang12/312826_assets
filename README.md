# LinkedList Algorithm Visualizer API

A FastAPI application for managing and visualizing linked list algorithms with test cases and operations tracking.

## Features

- **LinkedList Management**: Create, read, update, delete linked lists with integer or string node types
- **Algorithm Visualization**: Reverse linked lists using three-pointer algorithm with step-by-step tracking
- **Test Case Management**: Create and manage test cases for algorithm validation
- **Test Execution**: Run test cases and compare actual vs expected results
- **Operation History**: Track all operations (create, update, reverse, test) with execution times
- **Filtering & Querying**: Filter lists by node type/status, test cases by category/status, operations by type/status

## Quick Start

### Using Docker

```bash
# Build the image
docker build -t linkedlist-visualizer .

# Run the container
docker run -p 8000:8000 linkedlist-visualizer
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

- **OpenAPI/Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### LinkedList Management
- `GET /api/v1/lists` - List all linked lists (filter by node_type, status)
- `POST /api/v1/lists` - Create new linked list
- `GET /api/v1/lists/{id}` - Get specific linked list
- `PUT /api/v1/lists/{id}` - Update linked list
- `DELETE /api/v1/lists/{id}` - Delete linked list
- `POST /api/v1/lists/{id}/reverse` - Reverse linked list with algorithm visualization

### Test Case Management
- `GET /api/v1/test-cases` - List all test cases (filter by status, category)
- `POST /api/v1/test-cases` - Create new test case
- `GET /api/v1/test-cases/{id}` - Get specific test case
- `PUT /api/v1/test-cases/{id}` - Update test case
- `DELETE /api/v1/test-cases/{id}` - Delete test case
- `POST /api/v1/test-cases/{id}/run` - Execute test case

### Operation History
- `GET /api/v1/operations` - List operation history (filter by operation_type, status)
- `GET /api/v1/operations/{id}` - Get specific operation details

## Data Models

### LinkedList
- Supports Integer and String node types
- Stores values as string arrays (converted during algorithm execution)
- Auto-calculates node count
- Tracks active/archived status

### TestCase
- Categorized as empty/single/multiple node tests
- Stores input values and expected output for validation
- Tracks pass/fail/pending status with last run timestamp

### Operation
- Records all system operations (reverse, create, update, test)
- Includes execution timing and detailed step-by-step information
- Links to related entities (LinkedList or TestCase)

## Algorithm Implementation

The three-pointer reversal algorithm:
1. Initialize: `previous=null`, `current=head`, `next=null`
2. For each node:
   - Save `next` pointer
   - Reverse current node's link to point to `previous`
   - Move `previous` and `current` pointers forward
3. Return new head (previously the tail)

Time Complexity: O(n), Space Complexity: O(1)

## Sample Data

The application seeds with sample data on startup:
- 5 diverse linked lists (empty, single, multiple nodes)
- 5 test cases covering different scenarios
- Demonstrates integer and string node types

## Environment Configuration

Optional environment variables:
- `APP_BASE_PATH`: Base path prefix for all routes (default: empty)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **In-Memory Storage**: Uses Python dictionaries for data persistence during runtime
- **Pydantic**: Data validation and serialization
- **Modular Design**: Clean separation of routes, services, and data models

## Development

The application uses:
- Python 3.11+
- FastAPI with uvicorn server
- Pydantic v2 for data validation
- In-memory storage (no database required)
- Docker for containerization

For frontend integration, the application serves static files and provides SPA fallback routing for React applications.