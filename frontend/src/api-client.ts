import type {
  LoanApplicationCreate,
  LoanApplicationUpdate,
  LoanApplicationResponse,
  LoanApplicationListResponse,
  LoanApplicationListParams,
  DocumentCreate,
  DocumentResponse,
  DocumentListResponse,
  RiskAssessmentCreate,
  ManualReviewCreate,
  RiskAssessmentResponse,
  RiskAssessmentListResponse,
  RiskAssessmentListParams,
  ApprovalDecision,
  EscalationRequest,
  AppealRequest,
  ApprovalResponse,
  ApprovalListResponse,
  ApprovalListParams,
  DisbursementCreate,
  ReversalRequest,
  DisbursementResponse,
  DisbursementListResponse,
  DisbursementListParams,
  LoanResponse,
  LoanListResponse,
  LoanListParams,
  EMIScheduleResponse,
  PaymentCreate,
  PrepaymentRequest,
  PaymentResponse,
  PaymentListResponse,
  PaymentListParams,
  ReminderCreate,
  ReminderResponse,
  ReminderListResponse,
  ReminderListParams,
  AuditLogListResponse,
  AuditLogListParams,
  UserCreate,
  UserUpdate,
  UserResponse,
  UserListResponse,
  UserListParams,
  DashboardStatsResponse,
  PipelineStatsResponse,
  DisbursementReportResponse,
  CollectionReportResponse,
  RiskAnalysisReportResponse,
  NotificationResponse,
  NotificationListResponse,
  NotificationListParams,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: LoanApplicationCreate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(application_id: string, data: LoanApplicationUpdate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application(application_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_application_documents(application_id: string): Promise<DocumentListResponse> {
  const res = await fetch(`${API_BASE}/applications/${application_id}/documents`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_document(application_id: string, data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/applications/${application_id}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_risk_assessments(params: RiskAssessmentListParams = {}): Promise<RiskAssessmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/risk-assessments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_risk_assessment(data: RiskAssessmentCreate): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${API_BASE}/risk-assessments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_risk_assessment(assessment_id: string): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${API_BASE}/risk-assessments/${assessment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_manual_review(assessment_id: string, data: ManualReviewCreate): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${API_BASE}/risk-assessments/${assessment_id}/manual-review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval(approval_id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${approval_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function make_approval_decision(approval_id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${approval_id}/decide`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function escalate_approval(approval_id: string, data: EscalationRequest): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${approval_id}/escalate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_appeal(approval_id: string, data: AppealRequest): Promise<ApprovalResponse> {
  const res = await fetch(`${API_BASE}/approvals/${approval_id}/appeal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_disbursements(params: DisbursementListParams = {}): Promise<DisbursementListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/disbursements?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_disbursement(data: DisbursementCreate): Promise<DisbursementResponse> {
  const res = await fetch(`${API_BASE}/disbursements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_disbursement(disbursement_id: string): Promise<DisbursementResponse> {
  const res = await fetch(`${API_BASE}/disbursements/${disbursement_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function process_disbursement(disbursement_id: string): Promise<DisbursementResponse> {
  const res = await fetch(`${API_BASE}/disbursements/${disbursement_id}/process`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reverse_disbursement(disbursement_id: string, data: ReversalRequest): Promise<DisbursementResponse> {
  const res = await fetch(`${API_BASE}/disbursements/${disbursement_id}/reverse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_loans(params: LoanListParams = {}): Promise<LoanListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/loans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan(loan_id: string): Promise<LoanResponse> {
  const res = await fetch(`${API_BASE}/loans/${loan_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_emi_schedule(loan_id: string): Promise<EMIScheduleResponse> {
  const res = await fetch(`${API_BASE}/loans/${loan_id}/emi-schedule`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_loan_payments(loan_id: string, params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/loans/${loan_id}/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function record_payment(loan_id: string, data: PaymentCreate): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/loans/${loan_id}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function prepay_loan(loan_id: string, data: PrepaymentRequest): Promise<LoanResponse> {
  const res = await fetch(`${API_BASE}/loans/${loan_id}/prepay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_reminders(params: ReminderListParams = {}): Promise<ReminderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/reminders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_reminder(data: ReminderCreate): Promise<ReminderResponse> {
  const res = await fetch(`${API_BASE}/reminders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_reminder(reminder_id: string): Promise<ReminderResponse> {
  const res = await fetch(`${API_BASE}/reminders/${reminder_id}/send`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreate): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pipeline_stats(): Promise<PipelineStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/pipeline`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_disbursement_report(date_from: string, date_to: string, channel?: string): Promise<DisbursementReportResponse> {
  const q = new URLSearchParams({ date_from, date_to });
  if (channel) q.set('channel', channel);
  const res = await fetch(`${API_BASE}/reports/disbursement-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_collection_report(date_from: string, date_to: string): Promise<CollectionReportResponse> {
  const q = new URLSearchParams({ date_from, date_to });
  const res = await fetch(`${API_BASE}/reports/collection-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_risk_analysis_report(date_from: string, date_to: string): Promise<RiskAnalysisReportResponse> {
  const q = new URLSearchParams({ date_from, date_to });
  const res = await fetch(`${API_BASE}/reports/risk-analysis?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}