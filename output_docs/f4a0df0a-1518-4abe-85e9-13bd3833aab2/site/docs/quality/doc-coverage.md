# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation — Doc coverage (per-symbol)

Every public, documentable symbol in non-test files, with a 'Has docstring?' verdict. Languages whose docstrings live **before** the declaration (JSDoc, Javadoc, Rustdoc, Go doc) aren't detectable from the chunk text alone — the parser hands us the declaration without the preceding comment block. Those rows are reported as **undetected**, never as undocumented, so the page never lies about coverage.

| Signal | Value |
|---|---|
| Public documentable symbols | 6 |
| Detection-supported (Python today) | 6 |
| Documented | 2 |
| Undocumented | 4 |
| Undetected (language-limited) | 0 |
| Coverage ratio (over detected) | 33% (2/6) |

## Symbols by module (detection-supported only)

Undocumented symbols within each module render first (the 'go fix this' priority).

### `/`

_6 symbol(s); 2 documented (33% (2/6))._

| Symbol | Kind | Has docstring? | Source |
|---|---|---|---|
| `AgentState` | `class` | ❌ no | `agent.py:14` |
| `agent_node` | `function` | ❌ no | `agent.py:25` |
| `build_graph` | `function` | ❌ no | `agent.py:31` |
| `run_agent` | `function` | ❌ no | `agent.py:42` |
| `search_knowledge_base` | `function` | ✅ yes | `em_tool.py:98` |
| `set_subject_token` | `function` | ✅ yes | `em_tool.py:41` |
