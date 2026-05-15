"""Source-file structural analyzers. Ports of tools.ts ``analyzeFile``."""

from __future__ import annotations

import json
import os
import re
from typing import Any

_DIVISIONS = {"IDENTIFICATION", "ENVIRONMENT", "DATA", "PROCEDURE"}
_SECTIONS = {"WORKING-STORAGE", "FILE", "LINKAGE", "LOCAL-STORAGE"}


def _pic_to_type(pic: str) -> str:
    p = pic.upper()
    if "X" in p:
        return "string"
    if "V" in p or "." in p:
        return "decimal"
    if p.startswith("9"):
        return "integer"
    return "group"


def _analyze_cobol(content: str) -> dict[str, Any]:
    paragraphs: list[str] = []
    data_items: list[dict[str, Any]] = []
    perform_calls: list[dict[str, str]] = []
    copybooks: list[str] = []
    current_paragraph = ""

    for line in content.split("\n"):
        copy_m = re.search(r"\bCOPY\s+(\S+)", line, re.IGNORECASE)
        if copy_m:
            copybooks.append(copy_m.group(1).rstrip(".,"))

        perform_m = re.search(r"\bPERFORM\s+([A-Z][\w-]+)", line, re.IGNORECASE)
        if perform_m and current_paragraph:
            target = perform_m.group(1).upper()
            if target not in _DIVISIONS and target not in _SECTIONS:
                perform_calls.append({"from": current_paragraph, "to": perform_m.group(1)})

        area_a = line[6:11].strip()
        if area_a and not line[:6].strip() and not re.match(r"^\s+\S", line[11:]):
            label = area_a.rstrip(".")
            upper = label.upper()
            if (
                upper not in _DIVISIONS
                and upper not in _SECTIONS
                and not upper.endswith("DIVISION")
                and not upper.endswith("SECTION")
                and label
                and label[0].isalpha()
            ):
                paragraphs.append(label)
                current_paragraph = label

        data_m = re.match(r"^\s+(\d{2})\s+([A-Z][\w-]+)(?:.*\bPIC\s+(\S+))?", line, re.IGNORECASE)
        if data_m:
            name = data_m.group(2).upper()
            if name != "FILLER":
                pic = data_m.group(3)
                data_items.append(
                    {
                        "level": data_m.group(1),
                        "name": data_m.group(2),
                        "pic": pic,
                        "type": _pic_to_type(pic) if pic else "group",
                    }
                )

    return {
        "language": "cobol",
        "paragraphs": paragraphs,
        "dataItems": data_items,
        "performCalls": perform_calls,
        "copybooks": copybooks,
    }


def _analyze_python(content: str) -> dict[str, Any]:
    imports: list[str] = []
    classes: list[dict[str, Any]] = []
    functions: list[dict[str, Any]] = []
    current_class: str | None = None

    for line in content.split("\n"):
        trimmed = line.strip()

        if trimmed.startswith("import ") or trimmed.startswith("from "):
            imports.append(trimmed)

        class_m = re.match(r"^class\s+(\w+)(?:\(([^)]*)\))?:", trimmed)
        if class_m:
            current_class = class_m.group(1)
            bases_str = class_m.group(2) or ""
            bases = [b.strip() for b in bases_str.split(",") if b.strip()]
            classes.append({"name": class_m.group(1), "bases": bases})

        func_m = re.match(r"^def\s+(\w+)\s*\(([^)]*)\)(?:\s*->\s*([^:]+))?:", trimmed)
        if func_m:
            params = [p.strip() for p in func_m.group(2).split(",") if p.strip() and p.strip() not in ("self", "cls")]
            functions.append(
                {
                    "name": func_m.group(1),
                    "params": params,
                    "returns": func_m.group(3).strip() if func_m.group(3) else None,
                    "class": current_class,
                }
            )

    return {"language": "python", "imports": imports, "classes": classes, "functions": functions}


def _analyze_java(content: str) -> dict[str, Any]:
    imports: list[str] = []
    classes: list[dict[str, Any]] = []
    methods: list[dict[str, Any]] = []

    for line in content.split("\n"):
        trimmed = line.strip()

        if trimmed.startswith("import "):
            imports.append(trimmed.rstrip(";"))

        class_m = re.search(
            r"(?:public\s+|private\s+|protected\s+)?(?:abstract\s+)?(?:class|interface|enum)\s+(\w+)"
            r"(?:\s+extends\s+(\w+))?(?:\s+implements\s+([\w,\s]+))?",
            trimmed,
        )
        if class_m:
            implements = [s.strip() for s in (class_m.group(3) or "").split(",") if s.strip()]
            classes.append(
                {"name": class_m.group(1), "extends": class_m.group(2), "implements": implements}
            )

        method_m = re.search(
            r"(?:public|private|protected)\s+(?:static\s+)?(?:final\s+)?([\w<>\[\]]+)\s+(\w+)\s*\(([^)]*)\)",
            trimmed,
        )
        if method_m and " class " not in trimmed and " interface " not in trimmed:
            params = [p.strip() for p in method_m.group(3).split(",") if p.strip()]
            methods.append({"name": method_m.group(2), "returns": method_m.group(1), "params": params})

    return {"language": "java", "imports": imports, "classes": classes, "methods": methods}


def _analyze_js(content: str) -> dict[str, Any]:
    imports: list[str] = []
    classes: list[str] = []
    functions: list[str] = []
    exports: list[str] = []

    for line in content.split("\n"):
        trimmed = line.strip()

        if trimmed.startswith("import ") or re.search(r"\brequire\s*\(", trimmed):
            imports.append(trimmed.rstrip(";"))

        class_m = re.search(r"\bclass\s+(\w+)", trimmed)
        if class_m:
            classes.append(class_m.group(1))

        func_m = re.search(
            r"(?:^|\bexport\s+)(?:async\s+)?function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\(",
            trimmed,
        )
        if func_m:
            functions.append(func_m.group(1) or func_m.group(2))

        export_m = re.search(r"\bexport\s+(?:default\s+)?(?:class|function|const|let|var)\s+(\w+)", trimmed)
        if export_m:
            exports.append(export_m.group(1))

    return {"language": "javascript", "imports": imports, "classes": classes, "functions": functions, "exports": exports}


def analyze_file(file_path: str, content: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    if ext in {".cbl", ".cob", ".cobol"}:
        result = _analyze_cobol(content)
    elif ext == ".py":
        result = _analyze_python(content)
    elif ext == ".java":
        result = _analyze_java(content)
    elif ext in {".js", ".ts", ".jsx", ".tsx", ".mjs"}:
        result = _analyze_js(content)
    else:
        result = {"language": "unknown", "note": f"No analyzer for {ext} files. Use read_file instead."}
    return json.dumps(result, indent=2)
