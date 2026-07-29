/**
 * API client for Loan Management Platform
 * Uses fetch() for all requests
 */

import type {
  User,
  UserCreate,
  LoginRequest,
  LoginResponse,
  Customer,
  CustomerCreate,
  CustomerListResponse,
  KYCDocument,
  KYCDocumentCreate,
  KYCStatusResponse,
  KYCStatus,
  LoanProduct,
  LoanApplication,
  LoanApplicationCreate,
  LoanApplicationUpdate,
  ApplicationListResponse,
  ApplicationStatus,
  ApplicationNote,
  ApplicationNoteCreate,
  LoanType,
  RiskAssessment,
  RiskOverrideRequest,
  RiskRule,
  RiskRuleCreate,
  ApprovalRequest,
  ApprovalRecord,
  PendingApproval,
  Loan,
  LoanListResponse,
  LoanStatus,
  EMIScheduleEntry,
  Payment,
  PaymentCreate,
  PaymentListResponse,
  PaymentStatus,
  DashboardMetrics,
  LoanOfficerStats,
  CollectionReport,
  NPAReport,
  EMICalculationResult,
  AuditLog,
} from "./types";

// Base URL from Vite env, strip trailing slash
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// =============================================================================
// Helper Functions
// =============================================================================

async function fetchJSON<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// =============================================================================
// Auth API
// =============================================================================

export async function registerUser(data: UserCreate): Promise<User> {
  return fetchJSON<User>(`${BASE}/api/auth/register`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function login(data: LoginRequest): Promise<LoginResponse> {
  return fetchJSON<LoginResponse>(`${BASE}/api/auth/login`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getUsers(role?: string): Promise<User[]> {
  const params = role ? `?role=${role}` : "";
  return fetchJSON<User[]>(`${BASE}/api/users${params}`);
}

export async function getUserById(userId: string): Promise<User> {
  return fetchJSON<User>(`${BASE}/api/users/${userId}`);
}

// =============================================================================
// Customer API
// =============================================================================

export async function getCustomers(params?: {
  kyc_status?: KYCStatus;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<CustomerListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.kyc_status) searchParams.set("kyc_status", params.kyc_status);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());
  
  const query = searchParams.toString();
  return fetchJSON<CustomerListResponse>(`${BASE}/api/customers${query ? `?${query}` : ""}`);
}

export async function getCustomerById(customerId: string): Promise<Customer> {
  return fetchJSON<Customer>(`${BASE}/api/customers/${customerId}`);
}

export async function updateCustomer(customerId: string, data: CustomerCreate): Promise<Customer> {
  return fetchJSON<Customer>(`${BASE}/api/customers/${customerId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getCustomerKYCStatus(customerId: string): Promise<KYCStatusResponse> {
  return fetchJSON<KYCStatusResponse>(`${BASE}/api/customers/${customerId}/kyc/status`);
}

export async function uploadKYCDocument(
  customerId: string,
  data: KYCDocumentCreate
): Promise<KYCDocument> {
  return fetchJSON<KYCDocument>(`${BASE}/api/customers/${customerId}/kyc/documents`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function verifyKYCDocument(
  documentId: string,
  action: string,
  reason?: string
): Promise<KYCDocument> {
  return fetchJSON<KYCDocument>(`${BASE}/api/kyc/documents/${documentId}/verify`, {
    method: "POST",
    body: JSON.stringify({ document_id: documentId, action, reason }),
  });
}

// =============================================================================
// Loan Products API
// =============================================================================

export async function getLoanProducts(): Promise<LoanProduct[]> {
  return fetchJSON<LoanProduct[]>(`${BASE}/api/products`);
}

export async function getLoanProductById(productId: string): Promise<LoanProduct> {
  return fetchJSON<LoanProduct>(`${BASE}/api/products/${productId}`);
}

// =============================================================================
// Loan Applications API
// =============================================================================

export async function createApplication(data: LoanApplicationCreate): Promise<LoanApplication> {
  return fetchJSON<LoanApplication>(`${BASE}/api/applications`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getApplications(params?: {
  customer_id?: string;
  status?: ApplicationStatus;
  loan_type?: LoanType;
  assigned_officer_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<ApplicationListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.customer_id) searchParams.set("customer_id", params.customer_id);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.loan_type) searchParams.set("loan_type", params.loan_type);
  if (params?.assigned_officer_id) searchParams.set("assigned_officer_id", params.assigned_officer_id);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());
  
  const query = searchParams.toString();
  return fetchJSON<ApplicationListResponse>(`${BASE}/api/applications${query ? `?${query}` : ""}`);
}

export async function getApplicationById(applicationId: string): Promise<LoanApplication> {
  return fetchJSON<LoanApplication>(`${BASE}/api/applications/${applicationId}`);
}

export async function updateApplication(
  applicationId: string,
  data: LoanApplicationUpdate
): Promise<LoanApplication> {
  return fetchJSON<LoanApplication>(`${BASE}/api/applications/${applicationId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getApplicationStatus(applicationId: string): Promise<{
  application_id: string;
  application_number: string;
  status: ApplicationStatus;
  customer_name: string;
  loan_type: LoanType;
  requested_amount: number;
  timeline: Array<{ stage: string; timestamp: string; status: string }>;
  current_stage: string;
}> {
  return fetchJSON(`${BASE}/api/applications/${applicationId}/status`);
}

export async function submitApplication(applicationId: string): Promise<LoanApplication> {
  return fetchJSON<LoanApplication>(`${BASE}/api/applications/${applicationId}/submit`, {
    method: "POST",
  });
}

export async function assignApplication(
  applicationId: string,
  officerId: string
): Promise<{ message: string; officer_id: string }> {
  return fetchJSON(`${BASE}/api/applications/${applicationId}/assign?officer_id=${officerId}`, {
    method: "POST",
  });
}

export async function getApplicationNotes(applicationId: string): Promise<ApplicationNote[]> {
  return fetchJSON<ApplicationNote[]>(`${BASE}/api/applications/${applicationId}/notes`);
}

export async function addApplicationNote(
  applicationId: string,
  data: ApplicationNoteCreate
): Promise<ApplicationNote> {
  return fetchJSON<ApplicationNote>(`${BASE}/api/applications/${applicationId}/notes`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// =============================================================================
// Risk Assessment API
// =============================================================================

export async function initiateCreditCheck(applicationId: string): Promise<{
  application_id: string;
  credit_score: number;
  score_band: string;
  status: string;
}> {
  return fetchJSON(`${BASE}/api/applications/${applicationId}/credit-check`, {
    method: "POST",
  });
}

export async function getRiskScore(applicationId: string): Promise<RiskAssessment> {
  return fetchJSON<RiskAssessment>(`${BASE}/api/applications/${applicationId}/risk-score`);
}

export async function runRiskAssessment(applicationId: string): Promise<RiskAssessment> {
  return fetchJSON<RiskAssessment>(`${BASE}/api/applications/${applicationId}/risk-assessment`, {
    method: "POST",
  });
}

export async function overrideRiskAssessment(
  applicationId: string,
  data: RiskOverrideRequest
): Promise<RiskAssessment> {
  return fetchJSON<RiskAssessment>(`${BASE}/api/applications/${applicationId}/risk-override`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getRiskRules(): Promise<RiskRule[]> {
  return fetchJSON<RiskRule[]>(`${BASE}/api/risk/rules`);
}

export async function createRiskRule(data: RiskRuleCreate): Promise<RiskRule> {
  return fetchJSON<RiskRule>(`${BASE}/api/risk/rules`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateRiskRule(ruleId: string, data: RiskRuleCreate): Promise<RiskRule> {
  return fetchJSON<RiskRule>(`${BASE}/api/risk/rules/${ruleId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// =============================================================================
// Approval API
// =============================================================================

export async function getPendingApprovals(): Promise<PendingApproval[]> {
  return fetchJSON<PendingApproval[]>(`${BASE}/api/approvals/pending`);
}

export async function approveApplication(
  applicationId: string,
  data: ApprovalRequest
): Promise<ApprovalRecord> {
  return fetchJSON<ApprovalRecord>(`${BASE}/api/applications/${applicationId}/approve`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function rejectApplication(
  applicationId: string,
  data: ApprovalRequest
): Promise<ApprovalRecord> {
  return fetchJSON<ApprovalRecord>(`${BASE}/api/applications/${applicationId}/reject`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function referApplication(
  applicationId: string,
  data: ApprovalRequest
): Promise<ApprovalRecord> {
  return fetchJSON<ApprovalRecord>(`${BASE}/api/applications/${applicationId}/refer`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getApprovalHistory(applicationId: string): Promise<ApprovalRecord[]> {
  return fetchJSON<ApprovalRecord[]>(`${BASE}/api/approvals/history/${applicationId}`);
}

// =============================================================================
// Loans API
// =============================================================================

export async function getLoans(params?: {
  customer_id?: string;
  status?: LoanStatus;
  loan_type?: LoanType;
  page?: number;
  page_size?: number;
}): Promise<LoanListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.customer_id) searchParams.set("customer_id", params.customer_id);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.loan_type) searchParams.set("loan_type", params.loan_type);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());
  
  const query = searchParams.toString();
  return fetchJSON<LoanListResponse>(`${BASE}/api/loans${query ? `?${query}` : ""}`);
}

export async function getLoanById(loanId: string): Promise<Loan> {
  return fetchJSON<Loan>(`${BASE}/api/loans/${loanId}`);
}

export async function getLoanSchedule(loanId: string): Promise<EMIScheduleEntry[]> {
  return fetchJSON<EMIScheduleEntry[]>(`${BASE}/api/loans/${loanId}/schedule`);
}

export async function getLoanPayments(loanId: string): Promise<Payment[]> {
  return fetchJSON<Payment[]>(`${BASE}/api/loans/${loanId}/payments`);
}

export async function makePrepayment(
  loanId: string,
  data: { amount: number; payment_method: string }
): Promise<{
  payment_id: string;
  amount: number;
  new_outstanding_principal: number;
  message: string;
}> {
  return fetchJSON(`${BASE}/api/loans/${loanId}/prepayment`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getLoanStatement(loanId: string): Promise<{
  loan: Loan;
  customer_name: string;
  payments: Payment[];
  schedule: EMIScheduleEntry[];
  generated_at: string;
}> {
  return fetchJSON(`${BASE}/api/loans/${loanId}/statement`);
}

export async function restructureLoan(
  loanId: string,
  data: { new_tenure_months: number; new_interest_rate?: number; reason: string }
): Promise<{
  loan_id: string;
  original_emi: number;
  new_emi: number;
  new_tenure_months: number;
  new_interest_rate: number;
  message: string;
}> {
  return fetchJSON(`${BASE}/api/loans/${loanId}/restructure`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// =============================================================================
// Payments API
// =============================================================================

export async function createPayment(data: PaymentCreate): Promise<Payment> {
  return fetchJSON<Payment>(`${BASE}/api/payments`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getPaymentById(paymentId: string): Promise<Payment> {
  return fetchJSON<Payment>(`${BASE}/api/payments/${paymentId}`);
}

export async function getPayments(params?: {
  loan_id?: string;
  status?: PaymentStatus;
  page?: number;
  page_size?: number;
}): Promise<PaymentListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.loan_id) searchParams.set("loan_id", params.loan_id);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());
  
  const query = searchParams.toString();
  return fetchJSON<PaymentListResponse>(`${BASE}/api/payments${query ? `?${query}` : ""}`);
}

export async function reconcilePayments(): Promise<{
  date: string;
  total_payments: number;
  matched: number;
  unmatched: number;
  status: string;
}> {
  return fetchJSON(`${BASE}/api/payments/reconcile`, {
    method: "POST",
  });
}

// =============================================================================
// Dashboard & Reports API
// =============================================================================

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  return fetchJSON<DashboardMetrics>(`${BASE}/api/dashboard/metrics`);
}

export async function getLoanOfficerStats(): Promise<LoanOfficerStats[]> {
  return fetchJSON<LoanOfficerStats[]>(`${BASE}/api/reports/loan-officers`);
}

export async function getCollectionReport(): Promise<CollectionReport> {
  return fetchJSON<CollectionReport>(`${BASE}/api/reports/collections`);
}

export async function getNPAReport(): Promise<NPAReport> {
  return fetchJSON<NPAReport>(`${BASE}/api/reports/npa`);
}

export async function getDisbursementReport(): Promise<{
  total_disbursed: number;
  total_amount: number;
  by_loan_type: Record<string, number>;
  generated_at: string;
}> {
  return fetchJSON(`${BASE}/api/reports/disbursements`);
}

// =============================================================================
// EMI Calculator API
// =============================================================================

export async function calculateEMI(
  principal: number,
  annualRate: number,
  tenureMonths: number
): Promise<EMICalculationResult> {
  return fetchJSON<EMICalculationResult>(
    `${BASE}/api/calculator/emi?principal=${principal}&annual_rate=${annualRate}&tenure_months=${tenureMonths}`
  );
}

// =============================================================================
// Audit Logs API
// =============================================================================

export async function getAuditLogs(params?: {
  user_id?: string;
  resource_type?: string;
  limit?: number;
}): Promise<AuditLog[]> {
  const searchParams = new URLSearchParams();
  if (params?.user_id) searchParams.set("user_id", params.user_id);
  if (params?.resource_type) searchParams.set("resource_type", params.resource_type);
  if (params?.limit) searchParams.set("limit", params.limit.toString());
  
  const query = searchParams.toString();
  return fetchJSON<AuditLog[]>(`${BASE}/api/audit-logs${query ? `?${query}` : ""}`);
}
