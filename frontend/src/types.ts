// ==================== Enums ====================

export type SplitType = 'none' | 'equal' | 'exact' | 'percentage';
export type GroupRole = 'admin' | 'member';

// ==================== User Types ====================

export interface UserPublic {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  email_verified: boolean;
  created_at: string;
}

// Alias for UserPublic
export type User = UserPublic;

export interface UserUpdate {
  name?: string;
  avatar_url?: string;
}

// ==================== Auth Types ====================

export interface UserRegister {
  email: string;
  password: string;
  name: string;
}

export interface UserLogin {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  access_token: string;
  refresh_token: string;
  user: UserPublic;
}

export interface TokenResponse {
  success: boolean;
  access_token: string;
}

export interface MessageResponse {
  success: boolean;
  message: string;
}

// ==================== Category Types ====================

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  user_id: string | null;
  is_default: boolean;
  created_at: string;
}

export interface CategoryCreate {
  name: string;
  icon?: string;
  color?: string;
}

export interface CategoryUpdate {
  name?: string;
  icon?: string;
  color?: string;
}

export interface CategoryListResponse {
  success: boolean;
  data: Category[];
}

export interface CategoryResponse {
  success: boolean;
  data: Category;
}

// ==================== Expense Split Types ====================

export interface ExpenseSplitCreate {
  user_id: string;
  amount?: number;
  percentage?: number;
}

export interface ExpenseSplit {
  id: string;
  expense_id: string;
  user_id: string;
  amount: number;
  percentage: number | null;
  is_settled: boolean;
  created_at: string;
}

// ==================== Expense Types ====================

export interface ExpenseCreate {
  amount: number;
  description?: string;
  expense_date: string;
  category_id: string;
  group_id?: string;
  split_type?: SplitType;
  splits?: ExpenseSplitCreate[];
}

export interface ExpenseUpdate {
  amount?: number;
  description?: string;
  expense_date?: string;
  category_id?: string;
}

export interface Expense {
  id: string;
  user_id: string;
  category_id: string | null;
  group_id: string | null;
  amount: number;
  description: string | null;
  expense_date: string;
  split_type: SplitType;
  receipt_url: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  splits: ExpenseSplit[];
  category: Category | null;
  payer: UserPublic | null;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  next_cursor: string | null;
}

export interface ExpenseListResponse {
  success: boolean;
  data: Expense[];
  meta: PaginationMeta;
}

export interface ExpenseResponse {
  success: boolean;
  data: Expense;
}

export interface ExpenseFilters {
  group_id?: string;
  category_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

// ==================== Group Types ====================

export interface GroupCreate {
  name: string;
  description?: string;
}

export interface GroupUpdate {
  name?: string;
  description?: string;
}

export interface GroupMember {
  user_id: string;
  role: GroupRole;
  joined_at: string;
  user: UserPublic | null;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  members: GroupMember[];
}

export interface GroupJoin {
  invite_code: string;
}

export interface GroupInvite {
  email: string;
}

export interface GroupListResponse {
  success: boolean;
  data: Group[];
}

export interface GroupResponse {
  success: boolean;
  data: Group;
}

// ==================== Settlement Types ====================

export interface SettlementCreate {
  to_user_id: string;
  amount: number;
  note?: string;
}

export interface Settlement {
  id: string;
  group_id: string;
  from_user_id: string;
  to_user_id: string;
  amount: number;
  note: string | null;
  created_at: string;
  from_user: UserPublic | null;
  to_user: UserPublic | null;
}

export interface SettlementResponse {
  success: boolean;
  data: Settlement;
}

export interface SettlementListResponse {
  success: boolean;
  data: Settlement[];
}

// ==================== Balance Types ====================

export interface Balance {
  from_user_id: string;
  to_user_id: string;
  amount: number;
  from_user: UserPublic | null;
  to_user: UserPublic | null;
}

export interface BalancesResponse {
  success: boolean;
  data: Balance[];
}

// ==================== Error Types ====================

export interface ErrorDetail {
  field?: string;
  message: string;
}

export interface ErrorResponse {
  success: boolean;
  error: {
    code: string;
    message: string;
    details?: ErrorDetail[];
  };
}

// ==================== User Response ====================

export interface UserResponse {
  success: boolean;
  data: UserPublic;
}
