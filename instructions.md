I want to test whether we can configure a Journey on the demo system that performs a documentation quality assessment — scoring the readiness and completeness of knowledge inputs per application, producing a per-app classification (high / medium / low readiness) with a rationale.
Here is the Journey structure I want to create. Can you help me set this up, or tell me what is and isn't possible today?
Journey name: Documentation Readiness Assessment
Phase 1: Data Intake
Activity 1.1 — Ingest application inventory (a CSV or table with one row per application, columns: app name, app ID, technology, application type, documentation status, document links, GxP flag, support type).
Activity 1.2 — Ingest available documentation per application (runbooks, SOPs, KB articles — either as uploaded documents or as links/references the platform can assess for presence and freshness).
Phase 2: Assessment
Activity 2.1 — Documentation completeness check. Per application: is documentation present or absent? Are document links live or dead? Is there a runbook, an SOP, and at least one KB article? Output: a completeness flag per app (complete / partial / missing) with a list of what is present and what is absent.
Activity 2.2 — Documentation quality check. For applications where documentation exists: is it structured (step-by-step with decision points) or unstructured (narrative prose)? Is it current (modified within 12 months) or stale? Output: a quality flag per app (high / medium / low) with rationale.
Activity 2.3 — Technology and complexity signal. Per application: is the technology known or unknown? Is the application type modern/cloud, COTS, or legacy/custom? Output: a complexity flag (low / medium / high) that modifies the overall readiness score.
Phase 3: Classification
Activity 3.1 — Produce a per-app readiness score combining the three assessment outputs. Map each application to a KT Bucket: Bucket 1 (high readiness — light KT, 4-6 weeks), Bucket 2 (medium — guided KT, 6-8 weeks), Bucket 3 (low — full SME-led KT, 8-12 weeks). Output: a table with one row per application showing the classification, the contributing scores, and the rationale.
Activity 3.2 — Produce a summary report: total apps per bucket, highest-risk applications (Bucket 3 with high ticket volume), and a list of applications where the assessment confidence is low (data gaps that need manual verification).
What I need to know:
Can this Journey structure (3 phases, 7 activities) be created in the demo system today?
For each activity — can an agent be mapped to it, or do any of these need to be manual steps? Which of the existing agents in the demo could perform which activity?
How do I get data in — can I upload a CSV for Activity 1.1, or does it need to come through a connector?
How do I get the output — will the classification table and summary be available as a deliverable within the Journey, or do I need to extract it separately?
If the full Journey cannot be built, which activities can be configured today as a proof of concept?
 
 