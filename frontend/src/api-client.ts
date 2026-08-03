import type { PhaseResponse, PhaseCreate, PhaseUpdate, PhaseListParams, MilestoneResponse, MilestoneCreate, MilestoneUpdate, MilestoneListResponse, MilestoneListParams, TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListResponse, TeamMemberListParams, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_phases(params: PhaseListParams = {}): Promise<PhaseResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/phases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_phase(data: PhaseCreate): Promise<PhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/phases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_phase(phase_id: string): Promise<PhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/phases/${phase_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_phase(phase_id: string, data: PhaseUpdate): Promise<PhaseResponse> {
  const res = await fetch(`${BASE}/api/v1/phases/${phase_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_phase(phase_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/phases/${phase_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_milestones(params: MilestoneListParams = {}): Promise<MilestoneListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/milestones?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_milestone(data: MilestoneCreate): Promise<MilestoneResponse> {
  const res = await fetch(`${BASE}/api/v1/milestones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_milestone(milestone_id: string): Promise<MilestoneResponse> {
  const res = await fetch(`${BASE}/api/v1/milestones/${milestone_id}`);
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
    if (v !== undefined && v !== '' && v !== null) q.set(k, String(v));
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
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}