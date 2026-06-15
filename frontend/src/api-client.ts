import type {
  CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams,
  KycResponse, KycCreate, KycUpdate, KycVerify,
  LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams,
  DocumentResponse, DocumentCreate,
  RiskAssessmentResponse, RiskAssessmentCreate, RiskAssessmentListParams,
  ApprovalResponse, ApprovalDecision, EscalateApproval, AssignApproval, ApprovalListParams,
  DisbursementResponse, DisbursementCreate, ReverseDisbursement, AccountVerificationResponse, DisbursementListParams,
  EmiScheduleResponse, EmiScheduleCreate, EmiScheduleListParams,
  EmiInstallmentResponse, InstallmentListParams,
  EmiCalculateRequest, EmiCalculateResponse,
  PaymentResponse, PaymentCreate, PaymentListParams,
  PaymentReceiptResponse,
  LoanResponse, LoanListParams, LoanStatementResponse, ForeclosureQuoteResponse,
  AuditLogResponse, AuditLogListParams,
  DashboardStats, ApplicationsTrendData, RiskDistributionData,
  NotificationResponse, NotificationCreate, NotificationListParams,
  UserResponse, UserCreate, UserUpdate, UserListParams,
  DisbursementSummaryReport, CollectionSummaryReport, DelinquencyReport, PortfolioSummaryReport,
  PaginatedResponse, Period, DelinquencyBucket
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q.toString();
}
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  return handleResponse(res);
}
export async function list_customers(params: CustomerListParams = {}): Promise<PaginatedResponse<CustomerResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  return handleResponse(res);
}
export async function create_customer(data: CustomerCreate): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`);
  return handleResponse(res);
}
export async function update_customer(customer_id: string, data: CustomerUpdate): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function get_customer_kyc(customer_id: string): Promise<KycResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}/kyc`);
  return handleResponse(res);
}
export async function submit_customer_kyc(customer_id: string, data: KycCreate): Promise<KycResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}/kyc`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function update_customer_kyc(customer_id: string, data: KycUpdate): Promise<KycResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}/kyc`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function verify_customer_kyc(customer_id: string, data: KycVerify): Promise<KycResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}/kyc/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function list_loan_applications(params: LoanApplicationListParams = {}): Promise<PaginatedResponse<LoanApplicationResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/loan-applications?${q}`);
  return handleResponse(res);
}
export async function create_loan_application(data: LoanApplicationCreate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`);
  return handleResponse(res);
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function delete_loan_application(application_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function submit_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/submit`, { method: 'POST' });
  return handleResponse(res);
}
export async function list_application_documents(application_id: string): Promise<{ items: DocumentResponse[] }> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/documents`);
  return handleResponse(res);
}
export async function upload_application_document(application_id: string, data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_application_document(application_id: string, document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/documents/${document_id}`);
  return handleResponse(res);
}
export async function delete_application_document(application_id: string, document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/documents/${document_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_risk_assessments(params: RiskAssessmentListParams = {}): Promise<PaginatedResponse<RiskAssessmentResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/risk-assessments?${q}`);
  return handleResponse(res);
}
export async function create_risk_assessment(data: RiskAssessmentCreate): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/risk-assessments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_risk_assessment(assessment_id: string): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/risk-assessments/${assessment_id}`);
  return handleResponse(res);
}
export async function run_credit_check(assessment_id: string): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/risk-assessments/${assessment_id}/credit-check`, { method: 'POST' });
  return handleResponse(res);
}
export async function run_fraud_check(assessment_id: string): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/risk-assessments/${assessment_id}/fraud-check`, { method: 'POST' });
  return handleResponse(res);
}
export async function list_approvals(params: ApprovalListParams = {}): Promise<PaginatedResponse<ApprovalResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/approvals?${q}`);
  return handleResponse(res);
}
export async function get_approval(approval_id: string): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${approval_id}`);
  return handleResponse(res);
}
export async function submit_approval_decision(approval_id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${approval_id}/decide`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function escalate_approval(approval_id: string, data: EscalateApproval): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${approval_id}/escalate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function assign_approval(approval_id: string, data: AssignApproval): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${approval_id}/assign`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function list_disbursements(params: DisbursementListParams = {}): Promise<PaginatedResponse<DisbursementResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/disbursements?${q}`);
  return handleResponse(res);
}
export async function create_disbursement(data: DisbursementCreate): Promise<DisbursementResponse> {
  const res = await fetch(`${BASE}/api/v1/disbursements`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_disbursement(disbursement_id: string): Promise<DisbursementResponse> {
  const res = await fetch(`${BASE}/api/v1/disbursements/${disbursement_id}`);
  return handleResponse(res);
}
export async function process_disbursement(disbursement_id: string): Promise<DisbursementResponse> {
  const res = await fetch(`${BASE}/api/v1/disbursements/${disbursement_id}/process`, { method: 'POST' });
  return handleResponse(res);
}
export async function reverse_disbursement(disbursement_id: string, data: ReverseDisbursement): Promise<DisbursementResponse> {
  const res = await fetch(`${BASE}/api/v1/disbursements/${disbursement_id}/reverse`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function verify_beneficiary_account(disbursement_id: string): Promise<AccountVerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/disbursements/${disbursement_id}/verify-account`, { method: 'POST' });
  return handleResponse(res);
}
export async function list_emi_schedules(params: EmiScheduleListParams = {}): Promise<PaginatedResponse<EmiScheduleResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/emi-schedules?${q}`);
  return handleResponse(res);
}
export async function create_emi_schedule(data: EmiScheduleCreate): Promise<EmiScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/emi-schedules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_emi_schedule(schedule_id: string): Promise<EmiScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/emi-schedules/${schedule_id}`);
  return handleResponse(res);
}
export async function list_emi_installments(schedule_id: string, params: InstallmentListParams = {}): Promise<{ items: EmiInstallmentResponse[] }> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/emi-schedules/${schedule_id}/installments?${q}`);
  return handleResponse(res);
}
export async function calculate_emi(schedule_id: string, data: EmiCalculateRequest): Promise<EmiCalculateResponse> {
  const res = await fetch(`${BASE}/api/v1/emi-schedules/${schedule_id}/calculate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function list_payments(params: PaymentListParams = {}): Promise<PaginatedResponse<PaymentResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  return handleResponse(res);
}
export async function record_payment(data: PaymentCreate): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}`);
  return handleResponse(res);
}
export async function get_payment_receipt(payment_id: string): Promise<PaymentReceiptResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}/receipt`);
  return handleResponse(res);
}
export async function list_loans(params: LoanListParams = {}): Promise<PaginatedResponse<LoanResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/loans?${q}`);
  return handleResponse(res);
}
export async function get_loan(loan_id: string): Promise<LoanResponse> {
  const res = await fetch(`${BASE}/api/v1/loans/${loan_id}`);
  return handleResponse(res);
}
export async function get_loan_statement(loan_id: string, params: { from_date?: string; to_date?: string } = {}): Promise<LoanStatementResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/loans/${loan_id}/statement?${q}`);
  return handleResponse(res);
}
export async function get_foreclosure_quote(loan_id: string, as_of_date?: string): Promise<ForeclosureQuoteResponse> {
  const q = as_of_date ? `?as_of_date=${as_of_date}` : '';
  const res = await fetch(`${BASE}/api/v1/loans/${loan_id}/foreclosure-quote${q}`);
  return handleResponse(res);
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<PaginatedResponse<AuditLogResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  return handleResponse(res);
}
export async function get_audit_log(log_id: string): Promise<AuditLogResponse> {
  const res = await fetch(`${BASE}/api/v1/audit-logs/${log_id}`);
  return handleResponse(res);
}
export async function get_dashboard_stats(params: { from_date?: string; to_date?: string } = {}): Promise<DashboardStats> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  return handleResponse(res);
}
export async function get_applications_trend(period: Period, params: { from_date?: string; to_date?: string } = {}): Promise<{ data: ApplicationsTrendData[] }> {
  const q = buildParams({ period, ...params } as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/dashboard/applications-trend?${q}`);
  return handleResponse(res);
}
export async function get_risk_distribution(params: { from_date?: string; to_date?: string } = {}): Promise<{ distribution: RiskDistributionData[] }> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/dashboard/risk-distribution?${q}`);
  return handleResponse(res);
}
export async function list_notifications(params: NotificationListParams = {}): Promise<PaginatedResponse<NotificationResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  return handleResponse(res);
}
export async function create_notification(data: NotificationCreate): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_notification(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}`);
  return handleResponse(res);
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}/mark-read`, { method: 'POST' });
  return handleResponse(res);
}
export async function list_users(params: UserListParams = {}): Promise<PaginatedResponse<UserResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  return handleResponse(res);
}
export async function create_user(data: UserCreate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
  return handleResponse(res);
}
export async function update_user(user_id: string, data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return handleResponse(res);
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function get_disbursement_summary_report(from_date: string, to_date: string, group_by?: Period): Promise<DisbursementSummaryReport> {
  const q = buildParams({ from_date, to_date, group_by } as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/reports/disbursement-summary?${q}`);
  return handleResponse(res);
}
export async function get_collection_summary_report(from_date: string, to_date: string, group_by?: Period): Promise<CollectionSummaryReport> {
  const q = buildParams({ from_date, to_date, group_by } as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/reports/collection-summary?${q}`);
  return handleResponse(res);
}
export async function get_delinquency_report(as_of_date?: string, bucket?: DelinquencyBucket): Promise<DelinquencyReport> {
  const q = buildParams({ as_of_date, bucket } as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/reports/delinquency?${q}`);
  return handleResponse(res);
}
export async function get_portfolio_summary_report(as_of_date?: string): Promise<PortfolioSummaryReport> {
  const q = as_of_date ? `?as_of_date=${as_of_date}` : '';
  const res = await fetch(`${BASE}/api/v1/reports/portfolio-summary${q}`);
  return handleResponse(res);
}