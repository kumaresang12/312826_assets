import type { Learner, LearnerCreate, LearnerUpdate, LearnerListResponse, LearnerListParams, Course, CourseCreate, CourseUpdate, CourseListResponse, CourseListParams, Assignment, AssignmentCreate, AssignmentUpdate, AssignmentComplete, AssignmentListResponse, AssignmentListParams, Exemption, ExemptionCreate, ExemptionUpdate, ExemptionListResponse, ExemptionListParams, Notification, NotificationCreate, NotificationListResponse, NotificationListParams, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_learners(params: LearnerListParams = {}): Promise<LearnerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/learners?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_learner(id: string): Promise<Learner> {
  const res = await fetch(`${API}/learners/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_learner(data: LearnerCreate): Promise<Learner> {
  const res = await fetch(`${API}/learners`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_learner(id: string, data: LearnerUpdate): Promise<Learner> {
  const res = await fetch(`${API}/learners/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_learner(id: string): Promise<void> {
  const res = await fetch(`${API}/learners/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(id: string): Promise<Course> {
  const res = await fetch(`${API}/courses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreate): Promise<Course> {
  const res = await fetch(`${API}/courses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(id: string, data: CourseUpdate): Promise<Course> {
  const res = await fetch(`${API}/courses/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(id: string): Promise<void> {
  const res = await fetch(`${API}/courses/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_assignments(params: AssignmentListParams = {}): Promise<AssignmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/assignments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_assignment(id: string): Promise<Assignment> {
  const res = await fetch(`${API}/assignments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_assignment(data: AssignmentCreate): Promise<Assignment> {
  const res = await fetch(`${API}/assignments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_assignment(id: string, data: AssignmentUpdate): Promise<Assignment> {
  const res = await fetch(`${API}/assignments/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_assignment(id: string): Promise<void> {
  const res = await fetch(`${API}/assignments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_assignment(id: string, data: AssignmentComplete): Promise<Assignment> {
  const res = await fetch(`${API}/assignments/${id}/complete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_exemptions(params: ExemptionListParams = {}): Promise<ExemptionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/exemptions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_exemption(id: string): Promise<Exemption> {
  const res = await fetch(`${API}/exemptions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_exemption(data: ExemptionCreate): Promise<Exemption> {
  const res = await fetch(`${API}/exemptions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_exemption(id: string, data: ExemptionUpdate): Promise<Exemption> {
  const res = await fetch(`${API}/exemptions/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_exemption(id: string): Promise<void> {
  const res = await fetch(`${API}/exemptions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notification(id: string): Promise<Notification> {
  const res = await fetch(`${API}/notifications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_notification(data: NotificationCreate): Promise<Notification> {
  const res = await fetch(`${API}/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}