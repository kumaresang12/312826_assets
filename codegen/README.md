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
| `DEV_RELOAD` | Set to `1` to enable uvicorn auto-reload (development only) |

## Run

```bash
python -m construct_codegen.main
```

> **Important:** always run from the `codegen/` directory so `load_dotenv()` finds the `.env` file. Running `uvicorn` directly from a parent directory will cause env vars (including `LOG_LEVEL`) to be silently ignored.
The server will be available at `http://localhost:6001`.
