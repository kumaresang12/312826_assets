import type {
  DashboardStatsResponse,
  TestCase, TestCaseCreate, TestCaseUpdate, TestCaseListResponse, TestCaseListParams,
  PageObject, PageObjectCreate, PageObjectUpdate, PageObjectListResponse, PageObjectListParams,
  TestExecution, TestExecutionCreate, TestExecutionListResponse, TestExecutionListParams,
  Defect, DefectCreate, DefectUpdate, DefectListResponse, DefectListParams,
  ParityValidation, ParityValidationCreate, ParityValidationListResponse, ParityValidationListParams, ParitySummaryResponse,
  TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListResponse, TeamMemberListParams,
  TrainingSession, TrainingSessionCreate, TrainingSessionUpdate, TrainingSessionListResponse, TrainingSessionListParams,
  Documentation, DocumentationCreate, DocumentationUpdate, DocumentationListResponse, DocumentationListParams,
  Meeting, MeetingCreate, MeetingUpdate, MeetingListResponse, MeetingListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams<T extends object>(params: T): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_cases(params: TestCaseListParams = {}): Promise<TestCaseListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/test-cases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_case(id: string): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_case(data: TestCaseCreate): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_case(id: string, data: TestCaseUpdate): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_case(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_page_objects(params: PageObjectListParams = {}): Promise<PageObjectListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/page-objects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_page_object(id: string): Promise<PageObject> {
  const res = await fetch(`${BASE}/api/v1/page-objects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_page_object(data: PageObjectCreate): Promise<PageObject> {
  const res = await fetch(`${BASE}/api/v1/page-objects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_page_object(id: string, data: PageObjectUpdate): Promise<PageObject> {
  const res = await fetch(`${BASE}/api/v1/page-objects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_page_object(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/page-objects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_test_executions(params: TestExecutionListParams = {}): Promise<TestExecutionListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/test-executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_execution(id: string): Promise<TestExecution> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_execution(data: TestExecutionCreate): Promise<TestExecution> {
  const res = await fetch(`${BASE}/api/v1/test-executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_execution(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/defects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect(id: string): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_defect(data: DefectCreate): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_defect(id: string, data: DefectUpdate): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_defect(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_parity_validations(params: ParityValidationListParams = {}): Promise<ParityValidationListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/parity-validations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_parity_validation(id: string): Promise<ParityValidation> {
  const res = await fetch(`${BASE}/api/v1/parity-validations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_parity_validation(data: ParityValidationCreate): Promise<ParityValidation> {
  const res = await fetch(`${BASE}/api/v1/parity-validations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_parity_validation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/parity-validations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_parity_summary(): Promise<ParitySummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/parity-validations/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_member(id: string): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_team_member(data: TeamMemberCreate): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_team_member(id: string, data: TeamMemberUpdate): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_team_member(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_training_sessions(params: TrainingSessionListParams = {}): Promise<TrainingSessionListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/training-sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_training_session(id: string): Promise<TrainingSession> {
  const res = await fetch(`${BASE}/api/v1/training-sessions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_training_session(data: TrainingSessionCreate): Promise<TrainingSession> {
  const res = await fetch(`${BASE}/api/v1/training-sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_training_session(id: string, data: TrainingSessionUpdate): Promise<TrainingSession> {
  const res = await fetch(`${BASE}/api/v1/training-sessions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_training_session(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/training-sessions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_documentation(params: DocumentationListParams = {}): Promise<DocumentationListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/documentation?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_documentation_item(id: string): Promise<Documentation> {
  const res = await fetch(`${BASE}/api/v1/documentation/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_documentation(data: DocumentationCreate): Promise<Documentation> {
  const res = await fetch(`${BASE}/api/v1/documentation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_documentation(id: string, data: DocumentationUpdate): Promise<Documentation> {
  const res = await fetch(`${BASE}/api/v1/documentation/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_documentation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documentation/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_meetings(params: MeetingListParams = {}): Promise<MeetingListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/meetings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_meeting(id: string): Promise<Meeting> {
  const res = await fetch(`${BASE}/api/v1/meetings/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_meeting(data: MeetingCreate): Promise<Meeting> {
  const res = await fetch(`${BASE}/api/v1/meetings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_meeting(id: string, data: MeetingUpdate): Promise<Meeting> {
  const res = await fetch(`${BASE}/api/v1/meetings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_meeting(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/meetings/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}