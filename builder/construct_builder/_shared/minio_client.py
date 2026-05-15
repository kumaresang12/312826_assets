"""Thin wrapper around the MinIO client.

Mirrors backend/src/minio.ts from the minio-implementation branch: singleton
client, bucket ensure, presigned PUT/GET URLs, and direct put/get helpers used
to ship generated-code zips between codegen and builder.

Configured via the standard MINIO_* env vars (see services-minio/.env.example).
"""

from __future__ import annotations

import io
import os
from dataclasses import dataclass
from typing import BinaryIO

from minio import Minio

from .logger import create_logger

log = create_logger("minio")

ARTIFACT_PREFIX = "artifacts"
DEFAULT_PRESIGN_TTL_SECONDS = 15 * 60


@dataclass(frozen=True)
class _Config:
    endpoint: str  # "host:port" — no scheme; secure flag controls https
    access_key: str
    secret_key: str
    region: str
    bucket: str
    secure: bool


_client: Minio | None = None
_config: _Config | None = None


def _read_config() -> _Config:
    raw = os.environ.get("MINIO_ENDPOINT")
    if not raw:
        raise RuntimeError("MINIO_ENDPOINT is not set")

    # Accept "host", "host:port", or "scheme://host[:port]".
    secure = os.environ.get("MINIO_USE_SSL", "").lower() == "true" or raw.startswith("https://")
    stripped = raw.removeprefix("https://").removeprefix("http://")
    if ":" not in stripped:
        stripped = f"{stripped}:{443 if secure else 9000}"

    access_key = os.environ.get("MINIO_ACCESS_KEY")
    secret_key = os.environ.get("MINIO_SECRET_KEY")
    if not access_key or not secret_key:
        raise RuntimeError("MINIO_ACCESS_KEY and MINIO_SECRET_KEY must be set")

    return _Config(
        endpoint=stripped,
        access_key=access_key,
        secret_key=secret_key,
        region=os.environ.get("MINIO_REGION", "us-east-1"),
        bucket=os.environ.get("MINIO_BUCKET", "rai-artifacts"),
        secure=secure,
    )


def _get_client() -> tuple[Minio, _Config]:
    global _client, _config
    if _client is None or _config is None:
        _config = _read_config()
        _client = Minio(
            _config.endpoint,
            access_key=_config.access_key,
            secret_key=_config.secret_key,
            region=_config.region,
            secure=_config.secure,
        )
    return _client, _config


def key_for(artifact_id: str) -> str:
    prefix = f"{ARTIFACT_PREFIX}/" if ARTIFACT_PREFIX else ""
    return f"{prefix}{artifact_id}.zip"


def ensure_bucket() -> None:
    """Create the configured bucket if it does not already exist. Idempotent."""
    client, config = _get_client()
    try:
        if not client.bucket_exists(config.bucket):
            client.make_bucket(config.bucket, location=config.region)
    except Exception as err:
        log.warn("ensure_bucket failed", bucket=config.bucket, err=str(err))


def presign_put(artifact_id: str, expires_seconds: int = DEFAULT_PRESIGN_TTL_SECONDS) -> dict[str, object]:
    from datetime import timedelta
    client, config = _get_client()
    key = key_for(artifact_id)
    url = client.presigned_put_object(config.bucket, key, expires=timedelta(seconds=expires_seconds))
    return {"uploadUrl": url, "key": key, "expiresIn": expires_seconds}


def presign_get(artifact_id: str, expires_seconds: int = DEFAULT_PRESIGN_TTL_SECONDS) -> str:
    from datetime import timedelta
    client, config = _get_client()
    return client.presigned_get_object(
        config.bucket, key_for(artifact_id), expires=timedelta(seconds=expires_seconds)
    )


def upload(artifact_id: str, data: bytes, content_type: str = "application/zip") -> dict[str, object]:
    """Server-side upload — used by codegen after zipping the generated files."""
    client, config = _get_client()
    key = key_for(artifact_id)
    stream: BinaryIO = io.BytesIO(data)
    client.put_object(config.bucket, key, stream, length=len(data), content_type=content_type)
    return {"key": key, "size": len(data)}


def download(artifact_id: str) -> bytes:
    """Server-side download — used by builder to fetch the zip before extract."""
    client, config = _get_client()
    response = client.get_object(config.bucket, key_for(artifact_id))
    try:
        return response.read()
    finally:
        response.close()
        response.release_conn()
