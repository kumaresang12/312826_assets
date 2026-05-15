# Codegen Agent

FastAPI server for the GWP Codegen Agent. Requires Python 3.11+.

## Setup

```bash
# 1. Create and activate a virtual environment
python3 -m venv venv_codegen
source venv_codegen/bin/activate

# 2. Install dependencies
pip install -r requirements.txt
```

## Configuration

Copy `.env` and fill in the required values:

| Variable | Description |
|----------|-------------|
| `PORT` | Port to run the server on (default: `6001`) |
| `HOST` | Host to bind to (default: `0.0.0.0`) |
| `SERVER_API_KEY` | API key required on every request (leave unset for unauthenticated dev) |
| `LITELLM_PROXY_URL` | LiteLLM proxy endpoint |
| `LITELLM_API_KEY` | LiteLLM API key |
| `CODEGEN_MODEL` | Model to use (e.g. `sonnet-4-5`) |

## Run

```bash
uvicorn construct_codegen.main:app --host 0.0.0.0 --port 6001 --reload
```

The server will be available at `http://localhost:6001`.
