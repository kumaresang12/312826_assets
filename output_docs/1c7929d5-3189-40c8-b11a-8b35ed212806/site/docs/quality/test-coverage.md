# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation — Test coverage (per-symbol)

Every public, documentable symbol declared in **non-test** files, grouped by module. The 'Referenced by tests?' column is a token-grep of the symbol's short name across every test file's chunk text — honest on the over-count side (a comment that mentions the symbol name will count as a reference; we'd rather over-count than miss real coverage).

| Signal | Value |
|---|---|
| Public documentable symbols (non-test files) | 6 |
| Referenced by at least one test file | 0 |
| Untested | 6 |
| Test files scanned | 0 |
| Coverage ratio | 0% (0/6) |

## Symbols by module

Untested symbols within each module render first (audit priority). Tested rows follow.

### `/`

_6 symbol(s); 0 referenced (0% (0/6))._

| Symbol | Kind | Referenced? | Source |
|---|---|---|---|
| `AgentState` | `class` | ❌ no | `agent.py:14` |
| `agent_node` | `function` | ❌ no | `agent.py:25` |
| `build_graph` | `function` | ❌ no | `agent.py:31` |
| `run_agent` | `function` | ❌ no | `agent.py:42` |
| `search_knowledge_base` | `function` | ❌ no | `em_tool.py:98` |
| `set_subject_token` | `function` | ❌ no | `em_tool.py:41` |
