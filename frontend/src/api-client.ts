import type { TestCase, TestCaseCreate, TestCaseUpdate, TestCaseListResponse, TestCaseListParams, PageObject, PageObjectCreate, PageObjectUpdate, PageObjectListResponse, PageObjectListParams, Locator, LocatorCreate, LocatorUpdate, LocatorListResponse, LocatorListParams, TestExecution, TestExecutionCreate, TestExecutionListResponse, TestExecutionListParams, ParityValidation, ParityValidationCreate, ParityValidationListResponse, ParityValidationListParams, Defect, DefectCreate, DefectUpdate, DefectListResponse, DefectListParams, Milestone, MilestoneCreate, MilestoneUpdate, MilestoneListResponse, MilestoneListParams, TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListResponse, TeamMemberListParams, MigrationStats, ParitySummary, DefectSummary, ParityReport, ExecutionPerformanceReport, ReportExportRequest, ReportExportResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_test_cases(params: TestCaseListParams = {}): Promise<TestCaseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-cases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_case(data: TestCaseCreate): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_case(id: string): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_case(id: string, data: TestCaseUpdate): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_case(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_page_objects(params: PageObjectListParams = {}): Promise<PageObjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/page-objects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_page_object(data: PageObjectCreate): Promise<PageObject> {
  const res = await fetch(`${BASE}/api/v1/page-objects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_page_object(id: string): Promise<PageObject> {
  const res = await fetch(`${BASE}/api/v1/page-objects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_page_object(id: string, data: PageObjectUpdate): Promise<PageObject> {
  const res = await fetch(`${BASE}/api/v1/page-objects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_page_object(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/page-objects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_locators(params: LocatorListParams = {}): Promise<LocatorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/locators?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_locator(data: LocatorCreate): Promise<Locator> {
  const res = await fetch(`${BASE}/api/v1/locators`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_locator(id: string): Promise<Locator> {
  const res = await fetch(`${BASE}/api/v1/locators/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_locator(id: string, data: LocatorUpdate): Promise<Locator> {
  const res = await fetch(`${BASE}/api/v1/locators/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_locator(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/locators/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_executions(params: TestExecutionListParams = {}): Promise<TestExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_execution(data: TestExecutionCreate): Promise<TestExecution> {
  const res = await fetch(`${BASE}/api/v1/test-executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_execution(id: string): Promise<TestExecution> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_execution(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_parity_validations(params: ParityValidationListParams = {}): Promise<ParityValidationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/parity-validations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_parity_validation(data: ParityValidationCreate): Promise<ParityValidation> {
  const res = await fetch(`${BASE}/api/v1/parity-validations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_parity_validation(id: string): Promise<ParityValidation> {
  const res = await fetch(`${BASE}/api/v1/parity-validations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_parity_validation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/parity-validations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/defects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_defect(data: DefectCreate): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect(id: string): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_defect(id: string, data: DefectUpdate): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_defect(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_milestones(params: MilestoneListParams = {}): Promise<MilestoneListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/milestones?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_milestone(data: MilestoneCreate): Promise<Milestone> {
  const res = await fetch(`${BASE}/api/v1/milestones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_milestone(id: string): Promise<Milestone> {
  const res = await fetch(`${BASE}/api/v1/milestones/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_milestone(id: string, data: MilestoneUpdate): Promise<Milestone> {
  const res = await fetch(`${BASE}/api/v1/milestones/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_milestone(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/milestones/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_team_member(data: TeamMemberCreate): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_member(id: string): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_team_member(id: string, data: TeamMemberUpdate): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_team_member(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_migration_stats(): Promise<MigrationStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/migration-stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_parity_summary(): Promise<ParitySummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/parity-summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect_summary(): Promise<DefectSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/defect-summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_parity_report(params: { from_date?: string; to_date?: string; category?: string } = {}): Promise<ParityReport> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/parity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_execution_performance_report(params: { from_date?: string; to_date?: string } = {}): Promise<ExecutionPerformanceReport> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/execution-performance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_report(data: ReportExportRequest): Promise<ReportExportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}