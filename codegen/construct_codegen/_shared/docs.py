"""Fetch ``spec_doc`` / ``supporting_docs`` referenced in a request.

URLs are fetched server-side; anything else is treated as a path on the remote
client and read via the active session's ``read_file`` RPC.
"""

from __future__ import annotations

import httpx

from .logger import create_logger
from .session import RemoteSession

log = create_logger("docs")


async def fetch_doc(url_or_path: str, session: RemoteSession | None = None) -> str:
    if url_or_path.startswith(("http://", "https://")):
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.get(url_or_path)
            r.raise_for_status()
            return r.text
    if not session:
        raise RuntimeError(
            f"spec_doc/supporting_docs must be an HTTP(S) URL when no remote session is open (got: {url_or_path})."
        )
    return await session.request_tool("read_file", {"path": url_or_path})


async def build_extra_context(
    spec_doc: str | None,
    supporting_docs: list[str] | None,
    session: RemoteSession | None = None,
) -> str | None:
    parts: list[str] = []
    if spec_doc:
        try:
            parts.append(f"### Specification document\n{await fetch_doc(spec_doc, session)}")
        except Exception as err:
            log.warn("skipping spec_doc", path=spec_doc, err=str(err))
    for doc in supporting_docs or []:
        try:
            parts.append(f"### Supporting document: {doc}\n{await fetch_doc(doc, session)}")
        except Exception as err:
            log.warn("skipping supporting_doc", path=doc, err=str(err))
    return "\n\n".join(parts) if parts else None
