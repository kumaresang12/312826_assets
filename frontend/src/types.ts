export const CLAIM_TYPE_OPTIONS = ['health', 'auto', 'property', 'life'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];

export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'paid'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];

export const POLICYHOLDER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type PolicyholderStatus = typeof POLICYHOLDER_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['receipt', 'medical_report', 'photo', 'invoice', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const APPROVER_LEVEL_OPTIONS = ['junior', 'senior', 'manager'] as const;
export type ApproverLevel = typeof APPROVER_LEVEL_OPTIONS[number];

export interface ClaimResponse {
  id: string;
  claim_number: string;
  policyholder_id: string;
  policyholder_name: string;
  claim_type: ClaimType;
  status: ClaimStatus;
  incident_date: string;
  description: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface ClaimCreate {
  policyholder_id: string;
  claim_type: ClaimType;
  incident_date: string;
  description: string;
  amount: number;
}

export interface ClaimUpdate {
  claim_type?: ClaimType;
  incident_date?: string;
  description?: string;
  amount?: number;
}

export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  policyholder_id?: string;
  sort_by?: 'created_at' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PolicyholderResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  policy_number: string;
  address: string | null;
  status: PolicyholderStatus;
  created_at: string;
  updated_at: string;
}

export interface PolicyholderCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  policy_number: string;
  address?: string;
}

export interface PolicyholderUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  status?: PolicyholderStatus;
}

export interface PolicyholderListParams {
  search?: string;
  status?: PolicyholderStatus;
  sort_by?: 'created_at' | 'name' | 'email';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PolicyholderListResponse {
  items: PolicyholderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentResponse {
  id: string;
  claim_id: string;
  file_name: string;
  file_url: string;
  document_type: DocumentType;
  description: string | null;
  file_size_bytes: number;
  created_at: string;
}

export interface DocumentCreate {
  claim_id: string;
  file_name: string;
  file_url: string;
  document_type: DocumentType;
  description?: string;
}

export interface DocumentListParams {
  claim_id?: string;
  document_type?: DocumentType;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApprovalResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  approver_name: string;
  approver_level: ApproverLevel;
  status: ApprovalStatus;
  comments: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApprovalCreate {
  claim_id: string;
  approver_name: string;
  approver_level: ApproverLevel;
}

export interface ApprovalUpdate {
  status: ApprovalStatus;
  comments?: string;
}

export interface ApprovalListParams {
  claim_id?: string;
  status?: ApprovalStatus;
  approver_level?: ApproverLevel;
  page?: number;
  page_size?: number;
}

export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_claims: number;
  pending_claims: number;
  approved_claims: number;
  rejected_claims: number;
  total_policyholders: number;
  total_amount_claimed: number;
  total_amount_approved: number;
  pending_approvals: number;
}