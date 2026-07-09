export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface CandidateCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  position: string;
  department?: string;
  start_date?: string;
  manager_email?: string;
}

export interface CandidateUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  position?: string;
  department?: string;
  start_date?: string;
  manager_email?: string;
  status?: CandidateStatus;
}

export interface CandidateResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  position: string;
  department: string;
  start_date: string | null;
  manager_email: string | null;
  status: CandidateStatus;
  created_at: string;
  updated_at: string;
}

export const CANDIDATE_STATUS_OPTIONS = ['registered', 'document_review', 'background_check', 'hr_approval', 'asset_allocation', 'completed'] as const;
export type CandidateStatus = typeof CANDIDATE_STATUS_OPTIONS[number];

export interface DocumentResponse {
  id: string;
  candidate_id: string;
  document_type: DocumentType;
  filename: string;
  file_size: number;
  validation_status: ValidationStatus;
  confidence_score: number | null;
  validation_notes: string | null;
  created_at: string;
  updated_at: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['id_document', 'resume', 'diploma', 'certificate'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const VALIDATION_STATUS_OPTIONS = ['pending', 'valid', 'invalid', 'manual_review'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];

export interface ApprovalResponse {
  id: string;
  candidate_id: string;
  workflow_type: WorkflowType;
  status: ApprovalStatus;
  assigned_to: string | null;
  priority: Priority;
  due_date: string | null;
  comments: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export const WORKFLOW_TYPE_OPTIONS = ['hr_screening', 'background_check', 'final_approval'] as const;
export type WorkflowType = typeof WORKFLOW_TYPE_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface AssetCreate {
  name: string;
  asset_type: AssetType;
  serial_number: string;
  model?: string;
  manufacturer?: string;
  purchase_date?: string;
  purchase_cost?: number;
  location?: string;
}

export interface AssetUpdate {
  name?: string;
  model?: string;
  manufacturer?: string;
  purchase_date?: string;
  purchase_cost?: number;
  location?: string;
  status?: AssetStatus;
}

export interface AssetResponse {
  id: string;
  name: string;
  asset_type: AssetType;
  serial_number: string;
  model: string | null;
  manufacturer: string | null;
  purchase_date: string | null;
  purchase_cost: number | null;
  location: string | null;
  status: AssetStatus;
  assigned_to: string | null;
  allocation_date: string | null;
  allocation_notes: string | null;
  created_at: string;
  updated_at: string;
}

export const ASSET_TYPE_OPTIONS = ['hardware', 'software', 'physical'] as const;
export type AssetType = typeof ASSET_TYPE_OPTIONS[number];

export const ASSET_STATUS_OPTIONS = ['available', 'allocated', 'maintenance', 'decommissioned'] as const;
export type AssetStatus = typeof ASSET_STATUS_OPTIONS[number];

export interface CandidateListParams {
  search?: string;
  status?: CandidateStatus;
  page?: number;
  page_size?: number;
}

export interface CandidateListResponse {
  items: CandidateResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentListParams {
  candidate_id?: string;
  validation_status?: ValidationStatus;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApprovalListParams {
  candidate_id?: string;
  status?: ApprovalStatus;
  assigned_to?: string;
  page?: number;
  page_size?: number;
}

export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AssetListParams {
  asset_type?: AssetType;
  status?: AssetStatus;
  assigned_to?: string;
  page?: number;
  page_size?: number;
}

export interface AssetListResponse {
  items: AssetResponse[];
  total: number;
  page: number;
  page_size: number;
}