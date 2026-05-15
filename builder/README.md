# Builder Agent

FastAPI server for the GWP Builder Agent. Requires Python 3.11+.

> **Prerequisite:** The Builder agent is independent of the Codegen agent at runtime, but it expects a running [MinIO](../services-minio/README.md) instance for artifact storage.

## Setup

```bash
# 1. Create and activate a virtual environment
python3 -m venv venv_builder
source venv_builder/bin/activate

# 2. Install dependencies
pip install -r requirements.txt
```

## Configuration

Create a `.env` file in this directory with the following variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8052` | Port to run the server on |
| `HOST` | `0.0.0.0` | Host to bind to |
| `SERVER_API_KEY` | _(unset)_ | API key required on every request (leave unset for unauthenticated dev) |
| `LITELLM_PROXY_URL` | — | LiteLLM proxy endpoint |
| `LITELLM_API_KEY` | — | LiteLLM API key |
| `BUILDER_MODEL` | `sonnet-4-5` | Model to use |
| `BUILDER_HOST_IP` | `172.17.0.1` | Host IP reachable from inside Docker containers (used to report the app URL back to the tester) |
| `DOCKER_HOST` | _(unset)_ | Docker daemon socket. Set to `unix://${HOME}/.colima/default/docker.sock` on macOS with Colima. Leave unset on Linux. |
| `MINIO_ENDPOINT` | `localhost:9000` | MinIO S3 endpoint |
| `MINIO_ACCESS_KEY` | `minioadmin` | MinIO access key |
| `MINIO_SECRET_KEY` | `minioadmin` | MinIO secret key |
| `MINIO_BUCKET` | `rai-artifacts` | MinIO bucket for build artifacts |
| `MINIO_USE_SSL` | `false` | Enable SSL for MinIO |

## Run

```bash
python -m construct_builder.main
```

This reads `HOST` and `PORT` directly from `.env`. The server will be available at `http://localhost:{PORT}` (default `6002`).

## Test with curl

**Health check:**
```bash
curl http://localhost:8052/health
```

**Trigger a build:**
```bash
curl -X POST http://localhost:8052/build \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-key" \
  -N \
  -d '{
    "plan": {
      "sourceLanguage": "java",
      "targetLanguage": "python",
      "deployMode": "docker"
    },
    "artifactId": "uploads/your-artifact.zip",
    "allowRunCommand": true
  }'
```
> `-N` disables output buffering so SSE events are printed live.

**Send a tool response to a running session:**
```bash
curl -X POST http://localhost:8052/sessions/{session_id}/tool-response \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-key" \
  -H "X-Session-Token: {session_token}" \
  -d '{
    "requestId": "req-abc",
    "ok": true,
    "result": "tool output here"
  }'
```
> `session_id` and `session_token` are emitted in the `session` SSE event at the start of a build stream.
