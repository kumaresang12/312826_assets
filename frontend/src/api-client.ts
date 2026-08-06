/**
 * API client for Loan Management Platform
 */

import type {
  Application,
  ApplicationCreate,
  ApplicationDetail,
  ApplicationListItem,
  ApplicationStatus,
  ApplicationUpdate,
  ApprovalRequest,
  CreditCheck,
  Customer,
  CustomerCreate,
  CustomerDashboard,
  CustomerUpdate,
  Document,
  DocumentCreate,
  DocumentRequest,
  DocumentRequestCreate,
  DocumentUpdate,
  EMIScheduleItem,
  EscalationRequest,
  Loan,
  LoanAcceptRequest,
  LoanCalculatorInput,
  LoanCalculatorResult,
  LoanOfficer,
  LoanType,
  LoanTypeConfig,
  Note,
  NoteCreate,
  OfficerDashboard,
  RejectionRequest,
  SelectOption,
  StatusLog,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// ============== Health Check ==============

export async function healthCheck(): Promise<{ status: string; version: string }> {
  return request('/api/health');
}

// ============== Customer API ==============

export async function createCustomer(data: CustomerCreate): Promise<Customer> {
  return request('/api/customers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getCustomer(customerId: string): Promise<Customer> {
  return request(`/api/customers/${customerId}`);
}

export async function updateCustomer(
  customerId: string,
  data: CustomerUpdate
): Promise<Customer> {
  return request(`/api/customers/${customerId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getCustomerDashboard(customerId: string): Promise<CustomerDashboard> {
  return request(`/api/customers/${customerId}/dashboard`);
}

export async function getCustomerLoans(customerId: string): Promise<Loan[]> {
  return request(`/api/customers/${customerId}/loans`);
}

// ============== Loan Officer API ==============

export async function getOfficers(): Promise<LoanOfficer[]> {
  return request('/api/officers');
}

export async function getOfficer(officerId: string): Promise<LoanOfficer> {
  return request(`/api/officers/${officerId}`);
}

export async function getOfficerDashboard(officerId: string): Promise<OfficerDashboard> {
  return request(`/api/officers/${officerId}/dashboard`);
}

// ============== Application API ==============

export async function createApplication(data: ApplicationCreate): Promise<Application> {
  return request('/api/applications', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export interface ListApplicationsFilters {
  customer_id?: string;
  officer_id?: string;
  status?: ApplicationStatus;
  loan_type?: LoanType;
  search?: string;
}

export async function listApplications(
  filters?: ListApplicationsFilters
): Promise<ApplicationListItem[]> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.append(key, value);
      }
    });
  }
  const query = params.toString();
  return request(`/api/applications${query ? `?${query}` : ''}`);
}

export async function getApplication(appId: string): Promise<ApplicationDetail> {
  return request(`/api/applications/${appId}`);
}

export async function updateApplication(
  appId: string,
  data: ApplicationUpdate
): Promise<Application> {
  return request(`/api/applications/${appId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function submitApplication(appId: string): Promise<Application> {
  return request(`/api/applications/${appId}/submit`, {
    method: 'POST',
  });
}

export async function startReview(appId: string, officerId: string): Promise<Application> {
  return request(`/api/applications/${appId}/start-review?officer_id=${officerId}`, {
    method: 'POST',
  });
}

// ============== Document API ==============

export async function uploadDocument(
  appId: string,
  data: Omit<DocumentCreate, 'application_id'>
): Promise<Document> {
  return request(`/api/applications/${appId}/documents`, {
    method: 'POST',
    body: JSON.stringify({ ...data, application_id: appId }),
  });
}

export async function getApplicationDocuments(appId: string): Promise<Document[]> {
  return request(`/api/applications/${appId}/documents`);
}

export async function getDocument(docId: string): Promise<Document> {
  return request(`/api/documents/${docId}`);
}

export async function updateDocumentStatus(
  docId: string,
  data: DocumentUpdate
): Promise<Document> {
  return request(`/api/documents/${docId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function requestDocuments(
  appId: string,
  officerId: string,
  data: DocumentRequestCreate
): Promise<DocumentRequest> {
  return request(`/api/applications/${appId}/request-documents?officer_id=${officerId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getDocumentRequests(appId: string): Promise<DocumentRequest[]> {
  return request(`/api/applications/${appId}/document-requests`);
}

// ============== Credit Check API ==============

export async function initiateCreditCheck(
  appId: string,
  officerId: string
): Promise<CreditCheck> {
  return request(`/api/applications/${appId}/credit-check?officer_id=${officerId}`, {
    method: 'POST',
  });
}

export async function getCreditCheck(appId: string): Promise<CreditCheck> {
  return request(`/api/applications/${appId}/credit-check`);
}

// ============== Decision API ==============

export async function approveApplication(
  appId: string,
  data: ApprovalRequest
): Promise<Application> {
  return request(`/api/applications/${appId}/approve`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function rejectApplication(
  appId: string,
  data: RejectionRequest
): Promise<Application> {
  return request(`/api/applications/${appId}/reject`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function escalateApplication(
  appId: string,
  data: EscalationRequest
): Promise<Application> {
  return request(`/api/applications/${appId}/escalate`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ============== Loan API ==============

export async function getLoan(appId: string): Promise<Loan> {
  return request(`/api/applications/${appId}/loan`);
}

export async function acceptLoan(appId: string, data: LoanAcceptRequest): Promise<Loan> {
  return request(`/api/applications/${appId}/accept-loan`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getEMISchedule(loanId: string): Promise<EMIScheduleItem[]> {
  return request(`/api/loans/${loanId}/emi-schedule`);
}

// ============== Note API ==============

export async function createNote(
  appId: string,
  data: Omit<NoteCreate, 'application_id'>
): Promise<Note> {
  return request(`/api/applications/${appId}/notes`, {
    method: 'POST',
    body: JSON.stringify({ ...data, application_id: appId }),
  });
}

export async function getNotes(appId: string): Promise<Note[]> {
  return request(`/api/applications/${appId}/notes`);
}

// ============== Status Log API ==============

export async function getStatusLogs(appId: string): Promise<StatusLog[]> {
  return request(`/api/applications/${appId}/status-logs`);
}

// ============== Loan Calculator ==============

export async function calculateLoan(data: LoanCalculatorInput): Promise<LoanCalculatorResult> {
  return request('/api/loan-calculator', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ============== Lookup API ==============

export async function getLoanTypes(): Promise<LoanTypeConfig[]> {
  return request('/api/loan-types');
}

export async function getDocumentCategories(): Promise<SelectOption[]> {
  return request('/api/document-categories');
}

export async function getApplicationStatuses(): Promise<SelectOption[]> {
  return request('/api/application-statuses');
}
