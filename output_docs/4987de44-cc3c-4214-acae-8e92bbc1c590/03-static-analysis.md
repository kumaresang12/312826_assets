# Static Code Analysis

Generated at: 2026-05-12T17:19:01.526Z

## Symbol Graph

_No entries found._

## Dependency Graph

_No entries found._

## Api Catalog

_No entries found._

## Entity Candidates

_No entries found._

## Sql Usage

_No entries found._

## Event Producers Consumers

_No entries found._

## Architecture Layers

_No entries found._

## Key Modules

_No entries found._

## Dependency Hotspots

_No entries found._

## Architectural Patterns

### Item 1

- **Pattern:** feature-based structure

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 2

- **Pattern:** service layer pattern

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 3

- **Pattern:** guard/interceptor usage

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 4

- **Pattern:** API abstraction layer

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 5

- **Pattern:** mock-data pattern

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 6

- **Pattern:** shared component reuse

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 7

- **Pattern:** routing-driven navigation

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

## Mock Vs Api Assessment

- **Classification:** unknown

### Mock Data Signals

_No entries found._

### Real Api Signals

_No entries found._

- **Notes:** No endpoint catalog confidently inferred from frontend-only evidence

## Code Quality Observations

_No entries found._

## Missing Or Weak Areas

### Item 1

- **Issue:** Service layer pattern not clearly detected

- **Why It Matters:** Without service orchestration boundaries, business logic may be scattered and harder to govern.

- **Confidence:** medium

- **Suggested Next Refinement:** Improve role inference for domain-specific orchestrator files and facades.

### Item 2

- **Issue:** Routing/navigation structure not clearly detected

- **Why It Matters:** Navigation control points are critical for feature boundaries and UX flow analysis.

- **Confidence:** medium

- **Suggested Next Refinement:** Expand routing detection to framework-specific route registration styles.

### Item 3

- **Issue:** Domain model layer is weak or not explicit

- **Why It Matters:** Weak domain representation reduces confidence in business-architecture mapping.

- **Confidence:** medium

- **Suggested Next Refinement:** Expand model detection to include view-model/state interfaces and schema objects.

## Confidence Notes

- **Overall:** low

### Evidence Coverage

- **Files Analyzed:** 0

- **Key Modules:** 0

- **Hotspots:** 0

- **Api Signals:** 0

### Caveats

- API inference depends on explicit HTTP usage patterns in code

## Service Http Summary

_No entries found._

## Notable Snippets

_No entries found._

## Llm Module Annotations

_No entries found._

- **Llm Architecture Summary:** Unable to provide architecture summary: no modules, entities, or API endpoints were detected in the codebase analysis. Please verify the codebase contains source files and re-run the static analysis.

## Llm Code Quality Insights

### Item 1

- **Area:** Service Layer Architecture

- **Observation:** Service layer pattern is not clearly detected. This suggests business logic may be scattered across controllers, utilities, or mixed with infrastructure concerns. Without a dedicated service layer, code becomes difficult to test, reuse, and maintain. Business rules become tightly coupled to HTTP handlers or data access logic.

- **Severity:** high

### Item 2

- **Area:** Domain Model Definition

- **Observation:** Domain model layer is weak or not explicit. The absence of a clear domain model indicates entities and value objects are either missing or poorly organized. This leads to anemic models, procedural code, and difficulty in expressing business concepts. Domain logic tends to migrate to services or utilities, reducing code clarity and increasing cognitive load.

- **Severity:** high

### Item 3

- **Area:** Routing and Navigation Structure

- **Observation:** Routing/navigation structure is not clearly detected. Undefined routing patterns suggest inconsistent endpoint organization, unclear request flow, or missing API gateway patterns. This creates maintenance challenges, makes onboarding difficult, and increases the risk of routing conflicts or security gaps.

- **Severity:** medium

### Item 4

- **Area:** Layered Architecture Clarity

- **Observation:** Layers are unknown with zero files analyzed and no entities detected. The codebase lacks explicit architectural layering (presentation, business, data access, infrastructure). Without clear separation of concerns, dependencies become bidirectional, circular references emerge, and the codebase becomes a monolithic blob difficult to scale or refactor.

- **Severity:** high

### Item 5

- **Area:** API Contract Definition

- **Observation:** Zero APIs detected despite analysis completion suggests missing API documentation, contracts, or interface definitions. Without explicit API boundaries, integration becomes fragile, versioning is problematic, and contract-driven development is impossible. This increases the risk of breaking changes and reduces system interoperability.

- **Severity:** medium

## Decorator Patterns

_No entries found._
