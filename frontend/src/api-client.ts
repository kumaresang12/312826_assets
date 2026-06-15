import type {
  CustomerListResponse, CustomerListParams, CustomerResponse, CustomerCreateRequest, CustomerUpdateRequest,
  CustomerAddressResponse, CustomerAddressCreateRequest,
  CustomerEmploymentResponse, CustomerEmploymentCreateRequest, CustomerEmploymentUpdateRequest,
  CustomerFinancialDetailsResponse, CustomerFinancialDetailsCreateRequest, CustomerFinancialDetailsUpdateRequest,
  LoanApplicationListResponse, LoanApplicationListParams, LoanApplicationResponse, LoanApplicationCreateRequest, LoanApplicationUpdateRequest, LoanApplicationDetailResponse,
  LoanApplicationDocumentResponse, LoanApplicationDocumentCreateRequest,
  RiskAssessmentListResponse, RiskAssessmentListParams, RiskAssessmentResponse, RiskAssessmentCreateRequest, RiskAssessmentDetailResponse,
  CreditScoreListResponse, CreditScoreListParams, CreditScoreResponse, CreditScoreFetchRequest,
  ApprovalWorkflowListResponse, ApprovalWorkflowListParams, ApprovalWorkflowResponse, ApprovalWorkflowCreateRequest, ApprovalWorkflowDetailResponse,
  ApprovalDecisionRequest, RejectionRequest, EscalationRequest,
  ApprovalRuleListResponse, ApprovalRuleListParams, ApprovalRuleResponse, ApprovalRuleCreateRequest, ApprovalRuleUpdateRequest,
  DisbursementListResponse, DisbursementListParams, DisbursementResponse, DisbursementCreateRequest, DisbursementDetailResponse,
  BeneficiaryListResponse, BeneficiaryListParams, BeneficiaryResponse, BeneficiaryCreateRequest, BeneficiaryUpdateRequest,
  EMIScheduleListResponse, EMIScheduleListParams, EMIScheduleResponse, EMIScheduleGenerateRequest,
  EMIPaymentListResponse, EMIPaymentListParams, EMIPaymentResponse, EMIPaymentCreateRequest,
  LoanListResponse, LoanListParams, LoanDetailResponse, PrepaymentRequest, PrepaymentResponse, LoanStatusHistoryResponse,
  NotificationListResponse, NotificationListParams, NotificationResponse, NotificationCreateRequest,
  DashboardSummaryResponse, ApplicationTrendsResponse, DisbursementStatsResponse, CollectionPerformanceResponse,
  LoanPortfolioReportResponse, DelinquencyReportResponse, DisbursementReportResponse,
  AuditLogListResponse, AuditLogListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function buildParams(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q.toString();
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer(data: CustomerCreateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer(customer_id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_customer_addresses(customer_id: string): Promise<CustomerAddressResponse[]> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/addresses`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer_address(customer_id: string, data: CustomerAddressCreateRequest): Promise<CustomerAddressResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/addresses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer_employment(customer_id: string): Promise<CustomerEmploymentResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/employment`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer_employment(customer_id: string, data: CustomerEmploymentCreateRequest): Promise<CustomerEmploymentResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/employment`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer_employment(customer_id: string, data: CustomerEmploymentUpdateRequest): Promise<CustomerEmploymentResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/employment`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer_financial_details(customer_id: string): Promise<CustomerFinancialDetailsResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/financial-details`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer_financial_details(customer_id: string, data: CustomerFinancialDetailsCreateRequest): Promise<CustomerFinancialDetailsResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/financial-details`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer_financial_details(customer_id: string, data: CustomerFinancialDetailsUpdateRequest): Promise<CustomerFinancialDetailsResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/financial-details`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/loan-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_loan_application(data: LoanApplicationCreateRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_application(application_id: string): Promise<LoanApplicationDetailResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdateRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_loan_application(application_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_application_documents(application_id: string): Promise<LoanApplicationDocumentResponse[]> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/documents`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_application_document(application_id: string, data: LoanApplicationDocumentCreateRequest): Promise<LoanApplicationDocumentResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application_document(application_id: string, document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_risk_assessments(params: RiskAssessmentListParams = {}): Promise<RiskAssessmentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/risk-assessments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_risk_assessment(data: RiskAssessmentCreateRequest): Promise<RiskAssessmentResponse> {
  const res = await fetch(`${API_BASE}/risk-assessments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_risk_assessment(assessment_id: string): Promise<RiskAssessmentDetailResponse> {
  const res = await fetch(`${API_BASE}/risk-assessments/${assessment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_credit_scores(params: CreditScoreListParams = {}): Promise<CreditScoreListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/credit-scores?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function fetch_credit_score(data: CreditScoreFetchRequest): Promise<CreditScoreResponse> {
  const res = await fetch(`${API_BASE}/credit-scores`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_credit_score(score_id: string): Promise<CreditScoreResponse> {
  const res = await fetch(`${API_BASE}/credit-scores/${score_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_approval_workflows(params: ApprovalWorkflowListParams = {}): Promise<ApprovalWorkflowListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/approval-workflows?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_approval_workflow(data: ApprovalWorkflowCreateRequest): Promise<ApprovalWorkflowResponse> {
  const res = await fetch(`${API_BASE}/approval-workflows`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval_workflow(workflow_id: string): Promise<ApprovalWorkflowDetailResponse> {
  const res = await fetch(`${API_BASE}/approval-workflows/${workflow_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_workflow_step(workflow_id: string, data: ApprovalDecisionRequest): Promise<ApprovalWorkflowResponse> {
  const res = await fetch(`${API_BASE}/approval-workflows/${workflow_id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_workflow_step(workflow_id: string, data: RejectionRequest): Promise<ApprovalWorkflowResponse> {
  const res = await fetch(`${API_BASE}/approval-workflows/${workflow_id}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function escalate_workflow(workflow_id: string, data: EscalationRequest): Promise<ApprovalWorkflowResponse> {
  const res = await fetch(`${API_BASE}/approval-workflows/${workflow_id}/escalate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_approval_rules(params: ApprovalRuleListParams = {}): Promise<ApprovalRuleListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/approval-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_approval_rule(data: ApprovalRuleCreateRequest): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${API_BASE}/approval-rules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval_rule(rule_id: string): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${API_BASE}/approval-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_approval_rule(rule_id: string, data: ApprovalRuleUpdateRequest): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${API_BASE}/approval-rules/${rule_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_approval_rule(rule_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/approval-rules/${rule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_disbursements(params: DisbursementListParams = {}): Promise<DisbursementListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/disbursements?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_disbursement(data: DisbursementCreateRequest): Promise<DisbursementResponse> {
  const res = await fetch(`${API_BASE}/disbursements`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_disbursement(disbursement_id: string): Promise<DisbursementDetailResponse> {
  const res = await fetch(`${API_BASE}/disbursements/${disbursement_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function retry_disbursement(disbursement_id: string): Promise<DisbursementResponse> {
  const res = await fetch(`${API_BASE}/disbursements/${disbursement_id}/retry`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_beneficiaries(params: BeneficiaryListParams = {}): Promise<BeneficiaryListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/beneficiaries?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_beneficiary(data: BeneficiaryCreateRequest): Promise<BeneficiaryResponse> {
  const res = await fetch(`${API_BASE}/beneficiaries`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_beneficiary(beneficiary_id: string): Promise<BeneficiaryResponse> {
  const res = await fetch(`${API_BASE}/beneficiaries/${beneficiary_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_beneficiary(beneficiary_id: string, data: BeneficiaryUpdateRequest): Promise<BeneficiaryResponse> {
  const res = await fetch(`${API_BASE}/beneficiaries/${beneficiary_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_beneficiary(beneficiary_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/beneficiaries/${beneficiary_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_beneficiary(beneficiary_id: string): Promise<BeneficiaryResponse> {
  const res = await fetch(`${API_BASE}/beneficiaries/${beneficiary_id}/verify`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_emi_schedules(params: EMIScheduleListParams = {}): Promise<EMIScheduleListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/emi-schedules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function generate_emi_schedule(data: EMIScheduleGenerateRequest): Promise<EMIScheduleResponse[]> {
  const res = await fetch(`${API_BASE}/emi-schedules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_emi_schedule(schedule_id: string): Promise<EMIScheduleResponse> {
  const res = await fetch(`${API_BASE}/emi-schedules/${schedule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_emi_payments(params: EMIPaymentListParams = {}): Promise<EMIPaymentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/emi-payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function record_emi_payment(data: EMIPaymentCreateRequest): Promise<EMIPaymentResponse> {
  const res = await fetch(`${API_BASE}/emi-payments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_emi_payment(payment_id: string): Promise<EMIPaymentResponse> {
  const res = await fetch(`${API_BASE}/emi-payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_loans(params: LoanListParams = {}): Promise<LoanListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/loans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan(loan_id: string): Promise<LoanDetailResponse> {
  const res = await fetch(`${API_BASE}/loans/${loan_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function prepay_loan(loan_id: string, data: PrepaymentRequest): Promise<PrepaymentResponse> {
  const res = await fetch(`${API_BASE}/loans/${loan_id}/prepay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_status_history(loan_id: string): Promise<LoanStatusHistoryResponse[]> {
  const res = await fetch(`${API_BASE}/loans/${loan_id}/status-history`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_notification(data: NotificationCreateRequest): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notification(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/mark-read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${API_BASE}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application_trends(period?: string): Promise<ApplicationTrendsResponse> {
  const q = period ? `?period=${period}` : '';
  const res = await fetch(`${API_BASE}/dashboard/application-trends${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_disbursement_stats(period?: string): Promise<DisbursementStatsResponse> {
  const q = period ? `?period=${period}` : '';
  const res = await fetch(`${API_BASE}/dashboard/disbursement-stats${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_collection_performance(period?: string): Promise<CollectionPerformanceResponse> {
  const q = period ? `?period=${period}` : '';
  const res = await fetch(`${API_BASE}/dashboard/collection-performance${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_portfolio_report(as_of_date?: string): Promise<LoanPortfolioReportResponse> {
  const q = as_of_date ? `?as_of_date=${as_of_date}` : '';
  const res = await fetch(`${API_BASE}/reports/loan-portfolio${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_delinquency_report(as_of_date?: string): Promise<DelinquencyReportResponse> {
  const q = as_of_date ? `?as_of_date=${as_of_date}` : '';
  const res = await fetch(`${API_BASE}/reports/delinquency${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_disbursement_report(from_date: string, to_date: string): Promise<DisbursementReportResponse> {
  const res = await fetch(`${API_BASE}/reports/disbursement?from_date=${from_date}&to_date=${to_date}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}