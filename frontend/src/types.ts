export const ROLE_OPTIONS = ['REQUESTER', 'APPROVER_L1', 'APPROVER_L2', 'AUDITOR', 'ADMIN'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const STATUS_OPTIONS = ['SUBMITTED', 'PENDING_L1', 'PENDING_L2', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const CATEGORY_OPTIONS = ['PRODUCTIVITY', 'DEVELOPMENT', 'SECURITY', 'DESIGN', 'COMMUNICATION', 'OTHER'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const URGENCY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type Urgency = typeof URGENCY_OPTIONS[number];
export const APPROVAL_LEVEL_OPTIONS = ['L1', 'L2'] as const;
export type ApprovalLevel = typeof APPROVAL_LEVEL_OPTIONS[number];
export const DECISION_OPTIONS = ['APPROVED', 'REJECTED'] as const;
export type Decision = typeof DECISION_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  full_name: string | null;
  roles: Role[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserResponse;
}

export interface CreateUserRequest {
  username: string;
  email: string;
  password: string;
  full_name?: string;
  roles: Role[];
  active?: boolean;
}

export interface UpdateUserRequest {
  email?: string;
  full_name?: string;
  roles?: Role[];
  active?: boolean;
}

export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface UserListParams {
  search?: string;
  role?: Role;
  active?: boolean;
  page?: number;
  page_size?: number;
}

export interface RequestResponse {
  id: string;
  request_number: string;
  software_name: string;
  category: Category;
  business_justification: string;
  estimated_cost: number;
  urgency: Urgency;
  status: Status;
  jsm_ticket_key: string | null;
  cancellation_reason: string | null;
  requester_id: string;
  requester_name: string;
  created_at: string;
  updated_at: string;
}

export interface RequestListResponse {
  items: RequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface RequestListParams {
  status?: Status;
  category?: Category;
  urgency?: Urgency;
  date_from?: string;
  date_to?: string;
  search?: string;
  sort_by?: 'created_at' | 'estimated_cost' | 'urgency' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CreateRequestRequest {
  software_name: string;
  category: Category;
  business_justification: string;
  estimated_cost: number;
  urgency: Urgency;
}

export interface CancelRequestRequest {
  cancellation_reason: string;
}

export interface ApprovalHistoryItem {
  id: string;
  approver_level: ApprovalLevel;
  approver_id: string;
  approver_name: string;
  decision: Decision;
  comments: string | null;
  decision_date: string;
}

export interface RequestDetailResponse {
  id: string;
  request_number: string;
  software_name: string;
  category: Category;
  business_justification: string;
  estimated_cost: number;
  urgency: Urgency;
  status: Status;
  jsm_ticket_key: string | null;
  cancellation_reason: string | null;
  requester_id: string;
  requester_name: string;
  requester_email: string;
  required_approval_levels: ApprovalLevel[];
  approval_history: ApprovalHistoryItem[];
  created_at: string;
  updated_at: string;
}

export interface PendingApprovalsParams {
  category?: Category;
  urgency?: Urgency;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'estimated_cost' | 'urgency';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ApprovalDecisionRequest {
  comments?: string | null;
}

export interface AuditRequestListParams {
  status?: Status;
  category?: Category;
  urgency?: Urgency;
  requester_id?: string;
  approver_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  sort_by?: 'created_at' | 'estimated_cost' | 'urgency' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AuditRequestListResponse {
  items: RequestDetailResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApprovalRuleResponse {
  id: string;
  category: Category;
  cost_threshold: number;
  required_levels: ApprovalLevel[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApprovalRuleListResponse {
  items: ApprovalRuleResponse[];
  total: number;
}

export interface ApprovalRuleListParams {
  category?: Category;
  active?: boolean;
}

export interface CreateApprovalRuleRequest {
  category: Category;
  cost_threshold: number;
  required_levels: ApprovalLevel[];
  active?: boolean;
}

export interface UpdateApprovalRuleRequest {
  cost_threshold?: number;
  required_levels?: ApprovalLevel[];
  active?: boolean;
}