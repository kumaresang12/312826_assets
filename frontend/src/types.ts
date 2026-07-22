export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  timezone?: string;
  currency?: string;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  timezone: string | null;
  currency: string;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export const PAYMENT_METHOD_OPTIONS = ['cash', 'credit_card', 'debit_card', 'bank_transfer', 'digital_wallet'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export interface CreateExpenseRequest {
  amount: number;
  description: string;
  category_id: string;
  group_id?: string | null;
  expense_date: string;
  merchant?: string | null;
  payment_method: PaymentMethod;
  tags?: string[];
  notes?: string | null;
}

export interface UpdateExpenseRequest {
  amount?: number;
  description?: string;
  category_id?: string;
  expense_date?: string;
  merchant?: string | null;
  payment_method?: PaymentMethod;
  tags?: string[];
  notes?: string | null;
}

export interface ExpenseResponse {
  id: string;
  amount: number;
  description: string;
  category: CategoryResponse;
  group: GroupResponse | null;
  expense_date: string;
  merchant: string | null;
  payment_method: PaymentMethod;
  tags: string[];
  notes: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseListResponse {
  data: ExpenseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const SORT_BY_OPTIONS = ['date', 'amount', 'description'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface ExpenseListParams {
  category_id?: string;
  group_id?: string;
  date_from?: string;
  date_to?: string;
  min_amount?: number;
  max_amount?: number;
  search?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface CreateCategoryRequest {
  name: string;
  description?: string | null;
  parent_id?: string | null;
  color?: string | null;
}

export interface UpdateCategoryRequest {
  name?: string;
  description?: string | null;
  color?: string | null;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  color: string | null;
  is_custom: boolean;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_SPLIT_TYPE_OPTIONS = ['equal', 'percentage', 'custom'] as const;
export type DefaultSplitType = typeof DEFAULT_SPLIT_TYPE_OPTIONS[number];

export interface CreateGroupRequest {
  name: string;
  description?: string | null;
  default_split_type: DefaultSplitType;
}

export interface UpdateGroupRequest {
  name?: string;
  description?: string | null;
  default_split_type?: DefaultSplitType;
}

export interface GroupResponse {
  id: string;
  name: string;
  description: string | null;
  default_split_type: DefaultSplitType;
  member_count: number;
  created_at: string;
  updated_at: string;
}

export const ROLE_OPTIONS = ['admin', 'contributor', 'viewer'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export interface AddGroupMemberRequest {
  user_email: string;
  role: Role;
}

export interface GroupMemberResponse {
  id: string;
  user: UserResponse;
  role: Role;
  joined_at: string;
}

export interface CreateSettlementRequest {
  payer_id: string;
  payee_id: string;
  amount: number;
  group_id: string;
  description?: string | null;
}

export const STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface SettlementResponse {
  id: string;
  payer: UserResponse;
  payee: UserResponse;
  amount: number;
  status: Status;
  group: GroupResponse;
  description: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SettlementListParams {
  group_id?: string;
  status?: Status;
}