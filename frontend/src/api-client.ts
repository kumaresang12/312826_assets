import type {
  BorrowerResponse,
  BorrowersListParams,
  BorrowersListResponse,
  CreateBorrowerInput,
  UpdateBorrowerInput,
  ApplicationResponse,
  ApplicationsListParams,
  ApplicationsListResponse,
  CreateApplicationInput,
  UpdateApplicationInput,
  StatusUpdateInput,
  DocumentResponse,
  DocumentsListParams,
  DocumentsListResponse,
  UploadDocumentInput,
  VerificationUpdateInput,
  LoanOfficerResponse,
  LoanOfficersListParams,
  LoanOfficersListResponse,
  CreateLoanOfficerInput,
  UpdateLoanOfficerInput
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_borrowers(params: BorrowersListParams = {}): Promise<BorrowersListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/borrowers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_borrower(data: CreateBorrowerInput): Promise<BorrowerResponse> {
  const res = await fetch(`${BASE}/api/v1/borrowers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_borrower(id: string): Promise<BorrowerResponse> {
  const res = await fetch(`${BASE}/api/v1/borrowers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_borrower(id: string, data: UpdateBorrowerInput): Promise<BorrowerResponse> {
  const res = await fetch(`${BASE}/api/v1/borrowers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_applications(params: ApplicationsListParams = {}): Promise<ApplicationsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_application(data: CreateApplicationInput): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_application(id: string, data: UpdateApplicationInput): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_application_status(id: string, data: StatusUpdateInput): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_documents(params: DocumentsListParams = {}): Promise<DocumentsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(data: UploadDocumentInput): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('file', data.file);
  formData.append('application_id', data.application_id);
  formData.append('document_type', data.document_type);
  if (data.description) formData.append('description', data.description);

  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function verify_document(id: string, data: VerificationUpdateInput): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}/verify`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_officers(params: LoanOfficersListParams = {}): Promise<LoanOfficersListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/loan-officers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_loan_officer(data: CreateLoanOfficerInput): Promise<LoanOfficerResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-officers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_officer(id: string): Promise<LoanOfficerResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-officers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_loan_officer(id: string, data: UpdateLoanOfficerInput): Promise<LoanOfficerResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-officers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}