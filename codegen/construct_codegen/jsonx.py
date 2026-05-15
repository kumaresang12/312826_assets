"""Pull the last balanced JSON object out of a model's text response."""

from __future__ import annotations

import re


def extract_json(text: str) -> str:
    fenced = list(re.finditer(r"```(?:json)?\s*(\{[\s\S]*?\})\s*```", text))
    if fenced:
        return fenced[-1].group(1)

    last_start = -1
    last_end = -1
    depth = 0
    in_string = False
    current_start = -1
    i = 0
    while i < len(text):
        ch = text[i]
        if in_string:
            if ch == "\\":
                i += 2
                continue
            if ch == '"':
                in_string = False
            i += 1
            continue
        if ch == '"':
            in_string = True
        elif ch == "{":
            if depth == 0:
                current_start = i
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0 and current_start != -1:
                last_start = current_start
                last_end = i
                current_start = -1
        i += 1

    if last_start == -1:
        raise ValueError("Planning agent returned no JSON object. Raw response:\n" + text)
    return text[last_start : last_end + 1]
