export const PRODUCT_CATEGORY_OPTIONS = ['enterprise_software', 'cloud_services', 'professional_services', 'support_maintenance'] as const;
export type ProductCategory = typeof PRODUCT_CATEGORY_OPTIONS[number];
export const LEAD_STATUS_OPTIONS = ['new', 'assigned', 'contacted', 'qualified', 'disqualified', 'converted'] as const;
export type LeadStatus = typeof LEAD_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const BUDGET_RANGE_OPTIONS = ['under_10k', '10k_50k', '50k_100k', '100k_500k', 'over_500k'] as const;
export type BudgetRange = typeof BUDGET_RANGE_OPTIONS[number];
export const PURCHASE_TIMELINE_OPTIONS = ['immediate', '1_3_months', '3_6_months', '6_12_months', 'exploring'] as const;
export type PurchaseTimeline = typeof PURCHASE_TIMELINE_OPTIONS[number];
export const SOURCE_OPTIONS = ['website', 'referral', 'trade_show', 'cold_outreach', 'partner', 'other'] as const;
export type Source = typeof SOURCE_OPTIONS[number];
export const TEAM_OPTIONS = ['enterprise_software', 'cloud_services', 'professional_services', 'support_maintenance', 'management'] as const;
export type Team = typeof TEAM_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['email', 'call', 'meeting', 'manual'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed', 'skipped', 'overdue'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface LeadResponse {
  id: string;
  lead_number: string;
  email: string;
  first_name: string;
  last_name: string;
  company_name: string | null;
  company_size: number | null;
  phone: string | null;
  product_category: ProductCategory;
  budget_range: BudgetRange | null;
  purchase_timeline: PurchaseTimeline | null;
  source: Source;
  status: LeadStatus;
  priority: Priority;
  marketing_consent: boolean;
  notes: string | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  assigned_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface LeadListResponse {
  items: LeadResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LeadCreateRequest {
  email: string;
  first_name: string;
  last_name: string;
  company_name?: string;
  company_size?: number;
  phone?: string;
  product_category: ProductCategory;
  budget_range?: BudgetRange;
  purchase_timeline?: PurchaseTimeline;
  source?: Source;
  marketing_consent?: boolean;
  notes?: string;
}
export interface LeadUpdateRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  company_name?: string;
  company_size?: number;
  phone?: string;
  product_category?: ProductCategory;
  budget_range?: BudgetRange;
  purchase_timeline?: PurchaseTimeline;
  status?: LeadStatus;
  priority?: Priority;
  marketing_consent?: boolean;
  notes?: string;
}
export interface LeadListParams {
  search?: string;
  product_category?: ProductCategory;
  status?: LeadStatus;
  priority?: Priority;
  assigned_to_id?: string;
  created_from?: string;
  created_to?: string;
  sort_by?: 'created_at' | 'company_name' | 'priority' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SalesRepResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  team: Team;
  max_active_leads: number;
  active_leads_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface SalesRepListResponse {
  items: SalesRepResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SalesRepCreateRequest {
  name: string;
  email: string;
  phone?: string;
  team: Team;
  max_active_leads?: number;
  is_active?: boolean;
}
export interface SalesRepUpdateRequest {
  name?: string;
  email?: string;
  phone?: string;
  team?: Team;
  max_active_leads?: number;
  is_active?: boolean;
}
export interface SalesRepListParams {
  search?: string;
  team?: Team;
  is_active?: boolean;
  sort_by?: 'name' | 'created_at' | 'active_leads_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface FollowUpTaskResponse {
  id: string;
  lead_id: string;
  lead_name: string;
  task_type: TaskType;
  title: string;
  description: string | null;
  due_date: string;
  status: TaskStatus;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  completion_notes: string | null;
  completed_at: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface FollowUpTaskListResponse {
  items: FollowUpTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface FollowUpTaskCreateRequest {
  lead_id: string;
  task_type: TaskType;
  title: string;
  description?: string;
  due_date: string;
  assigned_to_id?: string;
}
export interface FollowUpTaskUpdateRequest {
  task_type?: TaskType;
  title?: string;
  description?: string;
  due_date?: string;
  status?: TaskStatus;
  assigned_to_id?: string;
}
export interface FollowUpTaskListParams {
  lead_id?: string;
  assigned_to_id?: string;
  status?: TaskStatus;
  task_type?: TaskType;
  due_from?: string;
  due_to?: string;
  sort_by?: 'due_date' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardSummaryResponse {
  total_leads: number;
  leads_today: number;
  unassigned_leads: number;
  pending_tasks: number;
  overdue_tasks: number;
  leads_by_status: Record<string, number>;
  leads_by_product_category: Record<string, number>;
  top_reps: { id: string; name: string; active_leads: number }[];
}