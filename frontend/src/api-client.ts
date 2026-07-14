import type { VoterListParams, VoterListResponse, VoterResponse, CreateVoterInput, UpdateVoterInput, ElectionListParams, ElectionListResponse, ElectionResponse, CreateElectionInput, UpdateElectionInput, ElectionResults, BallotRequest, BallotResponse, AuditLogListParams, AuditLogListResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_voters(params: VoterListParams = {}): Promise<VoterListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/voters?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_voter(data: CreateVoterInput): Promise<VoterResponse> {
  const res = await fetch(`${BASE}/api/v1/voters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_voter(id: string): Promise<VoterResponse> {
  const res = await fetch(`${BASE}/api/v1/voters/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_voter(id: string, data: UpdateVoterInput): Promise<VoterResponse> {
  const res = await fetch(`${BASE}/api/v1/voters/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_voter(id: string): Promise<VoterResponse> {
  const res = await fetch(`${BASE}/api/v1/voters/${id}/verify`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_elections(params: ElectionListParams = {}): Promise<ElectionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/elections?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_election(data: CreateElectionInput): Promise<ElectionResponse> {
  const res = await fetch(`${BASE}/api/v1/elections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_election(id: string): Promise<ElectionResponse> {
  const res = await fetch(`${BASE}/api/v1/elections/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_election(id: string, data: UpdateElectionInput): Promise<ElectionResponse> {
  const res = await fetch(`${BASE}/api/v1/elections/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_election_results(id: string): Promise<ElectionResults> {
  const res = await fetch(`${BASE}/api/v1/elections/${id}/results`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cast_ballot(data: BallotRequest): Promise<BallotResponse> {
  const res = await fetch(`${BASE}/api/v1/ballots`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}