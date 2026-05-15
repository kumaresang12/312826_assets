"""Namespaced logger. LOG_LEVEL env controls verbosity; LOG_NS comma-list filters namespaces."""

from __future__ import annotations

import json
import logging
import os
import sys
import time
from typing import Any

_LEVELS = {"trace": 5, "debug": 10, "info": 20, "warn": 30, "warning": 30, "error": 40, "silent": 100}
logging.addLevelName(5, "TRACE")

_LEVEL = _LEVELS.get(os.environ.get("LOG_LEVEL", "info").lower(), 20)
_JSON = os.environ.get("LOG_JSON") == "1"
_NS_FILTER = [s.strip() for s in os.environ.get("LOG_NS", "").split(",") if s.strip()]


def _ns_allowed(ns: str) -> bool:
    if not _NS_FILTER:
        return True
    return any(ns == f or ns.startswith(f + ":") for f in _NS_FILTER)


def _truncate(s: str, n: int = 200) -> str:
    return s if len(s) <= n else s[:n] + f"…(+{len(s) - n} chars)"


class Logger:
    def __init__(self, namespace: str, fields: dict[str, Any] | None = None) -> None:
        self.ns = namespace
        self.fields = fields or {}

    def child(self, **extra: Any) -> "Logger":
        return Logger(self.ns, {**self.fields, **extra})

    def _emit(self, level_name: str, level_num: int, message: str, fields: dict[str, Any]) -> None:
        if level_num < _LEVEL or not _ns_allowed(self.ns):
            return
        merged = {**self.fields, **fields}
        if _JSON:
            line = json.dumps({"ts": time.time(), "level": level_name, "ns": self.ns, "msg": message, **merged}, default=str)
        else:
            extras = " ".join(f"{k}={_truncate(str(v), 200)}" for k, v in merged.items() if v is not None)
            line = f"[{level_name:5}] [{self.ns}] {message}" + (f" {extras}" if extras else "")
        print(line, file=sys.stderr, flush=True)

    def trace(self, msg: str, **fields: Any) -> None: self._emit("TRACE", 5, msg, fields)
    def debug(self, msg: str, **fields: Any) -> None: self._emit("DEBUG", 10, msg, fields)
    def info(self, msg: str, **fields: Any) -> None: self._emit("INFO", 20, msg, fields)
    def warn(self, msg: str, **fields: Any) -> None: self._emit("WARN", 30, msg, fields)
    def error(self, msg: str, **fields: Any) -> None: self._emit("ERROR", 40, msg, fields)


def create_logger(namespace: str) -> Logger:
    return Logger(namespace)
