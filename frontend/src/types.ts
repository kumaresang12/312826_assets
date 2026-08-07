export const LEAD_STATUS_OPTIONS = ['new', 'contacted', 'engaged', 'qualified', 'converted', 'nurture', 'disqualified'] as const;
export type LeadStatus = typeof LEAD_STATUS_OPTIONS[number];
export const PRODUCT_CATEGORY_OPTIONS = ['enterprise_software', 'cloud_services', 'professional_services', 'support_maintenance', 'multiple_unclear'] as const;
export type ProductCategory = typeof PRODUCT_CATEGORY_OPTIONS[number];
export const PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const LEAD_SOURCE_OPTIONS = ['website', 'referral', 'cold_outreach', 'event', 'partner', 'other'] as const;
export type LeadSource = typeof LEAD_SOURCE_OPTIONS[number];
export const BUDGET_RANGE_OPTIONS = ['under_10k', '10k_50k', '50k_100k', '100k_500k', 'over_500k', 'unknown'] as const;
export type BudgetRange = typeof BUDGET_RANGE_OPTIONS[number];
export const PURCHASE_TIMELINE_OPTIONS = ['immediate', '1_3_months', '3_6_months', '6_12_months', 'exploring'] as const;
export type PurchaseTimeline = typeof PURCHASE_TIMELINE_OPTIONS[number];
export const TEAM_OPTIONS = ['enterprise', 'cloud', 'services', 'customer_success'] as const;
export type Team = typeof TEAM_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['email', 'call', 'meeting', 'demo'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed', 'skipped', 'overdue'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface LeadResponse {
  id: string;
  lead_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  company_name: string;
  company_size: number;
  job_title: string;
  product_category: ProductCategory;
  lead_source: LeadSource;
  status: LeadStatus;
  priority: Priority;
  budget_range: BudgetRange;
  purchase_timeline: PurchaseTimeline;
  notes: string;
  marketing_consent: boolean;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  sla_deadline: string | null;
  is_sla_breached: boolean;
  created_at: string;
  updated_at: string;
}
export interface LeadCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  company_name?: string;
  company_size?: number;
  job_title?: string;
  product_category: ProductCategory;
  lead_source?: LeadSource;
  budget_range?: BudgetRange;
  purchase_timeline?: PurchaseTimeline;
  notes?: string;
  marketing_consent?: boolean;
}
export interface LeadUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  company_name?: string;
  company_size?: number;
  job_title?: string;
  product_category?: ProductCategory;
  status?: LeadStatus;
  budget_range?: BudgetRange;
  purchase_timeline?: PurchaseTimeline;
  notes?: string;
  marketing_consent?: boolean;
}
export interface LeadListParams {
  search?: string;
  status?: LeadStatus;
  product_category?: ProductCategory;
  priority?: Priority;
  assigned_to_id?: string;
  sort_by?: 'created_at' | 'priority' | 'company_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LeadListResponse {
  items: LeadResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SalesRepResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  team: Team;
  max_capacity: number;
  active_leads_count: number;
  capacity_percentage: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface SalesRepCreate {
  name: string;
  email: string;
  phone?: string;
  team: Team;
  max_capacity?: number;
  is_active?: boolean;
}
export interface SalesRepUpdate {
  name?: string;
  phone?: string;
  team?: Team;
  max_capacity?: number;
  is_active?: boolean;
}
export interface SalesRepListParams {
  search?: string;
  team?: Team;
  is_active?: boolean;
  sort_by?: 'name' | 'active_leads_count' | 'team';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SalesRepListResponse {
  items: SalesRepResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface FollowUpTaskResponse {
  id: string;
  lead_id: string;
  lead_name: string;
  lead_company: string;
  task_type: TaskType;
  description: string;
  status: TaskStatus;
  due_date: string;
  completed_at: string | null;
  completion_notes: string | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  sequence_step: number | null;
  is_automated: boolean;
  created_at: string;
  updated_at: string;
}
export interface FollowUpTaskCreate {
  lead_id: string;
  task_type: TaskType;
  description: string;
  due_date: string;
  assigned_to_id?: string;
}
export interface FollowUpTaskUpdate {
  task_type?: TaskType;
  description?: string;
  due_date?: string;
  assigned_to_id?: string;
  status?: TaskStatus;
}
export interface FollowUpTaskListParams {
  lead_id?: string;
  assigned_to_id?: string;
  status?: TaskStatus;
  task_type?: TaskType;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: 'due_date' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface FollowUpTaskListResponse {
  items: FollowUpTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamCapacity {
  team: string;
  total_reps: number;
  active_reps: number;
  total_leads: number;
  avg_capacity_percentage: number;
}
export interface DashboardSummary {
  total_leads: number;
  new_leads_today: number;
  leads_by_status: Record<string, number>;
  leads_by_product: Record<string, number>;
  pending_tasks: number;
  overdue_tasks: number;
  sla_breached_leads: number;
  team_capacity: TeamCapacity[];
}
export interface ReassignRequest {
  sales_rep_id: string;
  reason?: string;
}
export interface CompleteTaskRequest {
  notes?: string;
}