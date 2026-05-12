# Static Code Analysis

Generated at: 2026-05-12T13:55:08.816Z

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

- **Observation:** Service layer pattern is not clearly detected, indicating potential lack of separation between business logic and presentation/data access layers. This suggests business logic may be scattered across controllers, utilities, or directly in data access code, making it difficult to test, reuse, and maintain.

- **Severity:** high

- **Business Impact:** Increased time to implement features, higher defect rates due to untestable code, difficulty in code reuse across different interfaces (REST, GraphQL, CLI), and increased risk during refactoring.

### Item 2

- **Area:** Domain Model Layer

- **Observation:** Domain model layer is weak or not explicit. Entities are not clearly defined, suggesting the codebase lacks a rich domain model or uses anemic domain models. Business rules and domain logic may be scattered or implemented in procedural style rather than object-oriented encapsulation.

- **Severity:** high

- **Business Impact:** Difficulty in understanding and communicating business requirements, increased bug rates in complex business logic, poor maintainability, and challenges in onboarding new developers to understand domain concepts.

### Item 3

- **Area:** Routing and Navigation Structure

- **Observation:** Routing/navigation structure is not clearly detected, indicating potential lack of centralized route management or unclear navigation patterns. Routes may be defined ad-hoc across multiple files or lack consistent conventions.

- **Severity:** medium

- **Business Impact:** Difficulty in maintaining URL consistency, increased likelihood of broken links, challenges in implementing cross-cutting concerns like authentication/authorization at routing level, and poor user experience due to inconsistent navigation patterns.

### Item 4

- **Area:** Architectural Clarity and Documentation

- **Observation:** No clear architectural layers detected (unknown layer structure), no API count baseline, and no files analyzed suggest either missing architectural documentation or lack of enforced architectural patterns. This indicates potential architectural drift or absence of intentional design.

- **Severity:** high

- **Business Impact:** Increased onboarding time for new team members, higher risk of architectural inconsistencies, difficulty in code reviews, and potential for uncontrolled technical debt accumulation over time.

## Decorator Patterns

_No entries found._
