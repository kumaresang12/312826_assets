# GWP Agents

This repository contains 3 GWP agents, each living in its own dedicated folder:

| Folder | Agent |
|--------|-------|
| `codegen/` | Codegen Agent |
| `builder/` | Builder Agent |
| `tester/` | Tester Agent |

## Overview

Each agent is **fully independent** of the others and runs on its **own separate server**. There are no shared dependencies or cross-agent runtime coupling. All code related to a given agent — including its server, logic, configuration, and dependencies — lives entirely within that agent's folder.

## Structure

```
codegen/   # Codegen Agent — all code, config, and server for the Codegen Agent
builder/   # Builder Agent — all code, config, and server for the Builder Agent
tester/    # Tester Agent  — all code, config, and server for the Tester Agent
```
