"""Start script for the Codegen Agent.

Run from the codegen/ directory:
    python start_codegen.py
"""

import os
from dotenv import load_dotenv

# Load .env before anything else so LOG_LEVEL, PORT, etc. are available
load_dotenv()

import uvicorn

if __name__ == "__main__":
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "6001"))
    reload = os.environ.get("DEV_RELOAD", "0") == "1"

    uvicorn.run(
        "construct_codegen.main:app",
        host=host,
        port=port,
        reload=reload,
        log_level="info",  # uvicorn's own access/error logs
        access_log=True,
    )
