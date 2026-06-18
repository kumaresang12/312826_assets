import type {
  ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationListResponse,
  MilestoneResponse, MilestoneCreate, MilestoneUpdate, MilestoneListResponse,
  TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamMemberListResponse,
  TestResultResponse, TestResultCreate, TestResultUpdate, TestResultListParams, TestResultListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: ApplicationCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(application_id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application(application_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_application_milestones(application_id: string): Promise<MilestoneListResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/milestones`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_milestone(application_id: string, data: MilestoneCreate): Promise<MilestoneResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/milestones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_milestone(milestone_id: string, data: MilestoneUpdate): Promise<MilestoneResponse> {
  const res = await fetch(`${BASE}/api/v1/milestones/${milestone_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_milestone(milestone_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/milestones/${milestone_id}`, { method: 'DELETE' });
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
export async function create_team_member(data: TeamMemberCreate): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_member(team_member_id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_team_member(team_member_id: string, data: TeamMemberUpdate): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_team_member(team_member_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${team_member_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_results(params: TestResultListParams = {}): Promise<TestResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_result(data: TestResultCreate): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_result(test_result_id: string): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_result(test_result_id: string, data: TestResultUpdate): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_result(test_result_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}