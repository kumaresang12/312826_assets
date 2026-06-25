import type { ProfileCreateRequest, ProfileUpdateRequest, ProfileResponse, ProfileListParams, ProfileListResponse, BeneficiaryCreateRequest, BeneficiaryUpdateRequest, BeneficiaryResponse, BeneficiaryListParams, BeneficiaryListResponse, WorkflowSubmissionCreateRequest, WorkflowSubmissionResponse, WorkflowSubmissionListParams, WorkflowSubmissionListResponse, ValidationResponse, SubmissionStatus } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_profiles(params: ProfileListParams = {}): Promise<ProfileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/profiles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_profile(data: ProfileCreateRequest): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/profiles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_profile(profile_id: string): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_profile(profile_id: string, data: ProfileUpdateRequest): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_profile(profile_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function validate_profile_email(profile_id: string, email: string): Promise<ValidationResponse> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}/validate-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function validate_profile_phone(profile_id: string, phone: string): Promise<ValidationResponse> {
  const res = await fetch(`${API_BASE}/profiles/${profile_id}/validate-phone`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_beneficiaries(params: BeneficiaryListParams = {}): Promise<BeneficiaryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/beneficiaries?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_beneficiary(data: BeneficiaryCreateRequest): Promise<BeneficiaryResponse> {
  const res = await fetch(`${API_BASE}/beneficiaries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_beneficiary(beneficiary_id: string): Promise<BeneficiaryResponse> {
  const res = await fetch(`${API_BASE}/beneficiaries/${beneficiary_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_beneficiary(beneficiary_id: string, data: BeneficiaryUpdateRequest): Promise<BeneficiaryResponse> {
  const res = await fetch(`${API_BASE}/beneficiaries/${beneficiary_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_beneficiary(beneficiary_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/beneficiaries/${beneficiary_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_workflow_submissions(params: WorkflowSubmissionListParams = {}): Promise<WorkflowSubmissionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/workflow-submissions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_workflow_submission(data: WorkflowSubmissionCreateRequest): Promise<WorkflowSubmissionResponse> {
  const res = await fetch(`${API_BASE}/workflow-submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_workflow_submission(submission_id: string): Promise<WorkflowSubmissionResponse> {
  const res = await fetch(`${API_BASE}/workflow-submissions/${submission_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_workflow_submission_status(submission_id: string, status: SubmissionStatus, error_message?: string | null): Promise<WorkflowSubmissionResponse> {
  const res = await fetch(`${API_BASE}/workflow-submissions/${submission_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, error_message }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}