# Static Code Analysis

Generated at: 2026-05-12T14:55:11.429Z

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

- **Llm Architecture Summary:** Unable to provide architecture summary: no modules, entity candidates, API endpoints, or architecture layers were detected in the codebase analysis. Please provide codebase details or re-run the static analysis to generate meaningful annotations.

## Llm Code Quality Insights

### Item 1

- **Area:** Service Layer Architecture

- **Observation:** Service layer pattern is not clearly detected, indicating potential lack of business logic separation from presentation and data access layers. This suggests business logic may be scattered across controllers, utilities, or directly in data access code, making it difficult to test, reuse, and maintain.

- **Severity:** high

- **Business Impact:** Increased time to implement features, higher defect rates in business logic, difficulty in unit testing, and reduced code reusability across different interfaces (API, CLI, etc.)

### Item 2

- **Area:** Domain Model Layer

- **Observation:** Domain model layer is weak or not explicit, suggesting the codebase lacks a clear representation of core business entities and their relationships. Domain logic may be implicit or embedded in procedural code rather than encapsulated in domain objects.

- **Severity:** high

- **Business Impact:** Reduced ability to evolve business rules, increased risk of inconsistent business logic implementation, difficulty onboarding new developers to understand business domain, and higher maintenance costs

### Item 3

- **Area:** Routing and Navigation Structure

- **Observation:** Routing/navigation structure is not clearly detected, indicating unclear request handling flow, potential lack of centralized route definition, or inconsistent navigation patterns. This may result in scattered endpoint definitions or unclear request-to-handler mappings.

- **Severity:** medium

- **Business Impact:** Increased complexity in API maintenance, higher risk of routing conflicts or dead endpoints, difficulty in API documentation and discoverability, and potential performance issues from inefficient routing

### Item 4

- **Area:** Architectural Clarity and Documentation

- **Observation:** No clear architectural layers detected (unknown layer structure), no identified entities, and no detected patterns suggest either a very early-stage codebase or significant architectural drift. This indicates lack of explicit architectural decisions and documentation.

- **Severity:** high

- **Business Impact:** High onboarding friction for new team members, increased risk of architectural inconsistencies, difficulty in code reviews, and potential for poor scaling decisions as the codebase grows

## Decorator Patterns

_No entries found._
