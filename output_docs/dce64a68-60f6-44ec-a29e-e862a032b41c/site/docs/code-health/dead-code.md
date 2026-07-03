# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation — Dead-code candidates

Exported symbols (functions, methods, classes, interfaces) with **zero internal callers** *and* **zero references from any test file**. Conservative: we only flag symbols where both signals agree; a single test reference or single intra-module call removes the candidate.

Test files are detected by path pattern: anything under `tests/` or `test/`, anything ending in `_test.py`, `.test.{js,jsx,ts,tsx}`, or `Test.{js,jsx,ts,tsx}`, plus files starting with `test_`.

False positives are common for: framework entry points (FastAPI / Flask handlers — they're called by the framework, not by user code), ORM models (SQLAlchemy `declarative_base` registers them implicitly), and anything imported via reflection. Skim before deleting.

_No dead-code candidates detected. Every exported symbol has at least one call edge or test reference._