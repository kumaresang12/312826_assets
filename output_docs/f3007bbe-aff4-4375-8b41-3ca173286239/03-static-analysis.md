# Static Code Analysis

Generated at: 2026-05-12T14:43:48.321Z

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

- **Observation:** Service layer pattern is not clearly detected, indicating potential lack of business logic separation from presentation and data access layers. This suggests business logic may be scattered across controllers, utilities, or directly in data access code, making it difficult to test, reuse, and maintain.

- **Severity:** high

- **Business Impact:** Increased time to implement features, higher defect rates in business logic, difficulty in unit testing, and reduced code reusability across different interfaces (API, CLI, etc.)

### Item 2

- **Area:** Routing and Navigation Structure

- **Observation:** Routing/navigation structure is not clearly detected, suggesting either ad-hoc route definition, missing centralized routing configuration, or unclear navigation patterns. This indicates potential inconsistency in how requests are handled and directed through the application.

- **Severity:** high

- **Business Impact:** Difficult onboarding for new developers, increased risk of routing conflicts, inconsistent API contracts, and challenges in implementing cross-cutting concerns like authentication and logging

### Item 3

- **Area:** Domain Model Layer

- **Observation:** Domain model layer is weak or not explicit, indicating insufficient separation between domain entities and infrastructure concerns. Business entities may lack clear boundaries, validation rules, and behavior encapsulation.

- **Severity:** high

- **Business Impact:** Business logic becomes fragile and scattered, making it harder to evolve business rules, increased risk of data inconsistency, and reduced ability to reason about system behavior

### Item 4

- **Area:** Lack of Architectural Layering

- **Observation:** No clear layering detected (presentation, business logic, data access, infrastructure), suggesting a monolithic or poorly organized structure. This indicates potential tight coupling between concerns and unclear module responsibilities.

- **Severity:** high

- **Business Impact:** Difficult to scale development team, high risk of unintended side effects when making changes, reduced ability to test components in isolation, and increased technical debt accumulation

### Item 5

- **Area:** Missing API Contract Definition

- **Observation:** Zero API count detected despite codebase analysis, suggesting either missing API documentation, lack of explicit API definitions, or absence of API versioning strategy. This indicates potential inconsistency in external contracts.

- **Severity:** medium

- **Business Impact:** Integration challenges with external systems, difficulty in maintaining backward compatibility, increased support burden from unclear API behavior, and reduced ability to track API usage and deprecation

## Decorator Patterns

_No entries found._
