export const WORKFLOW_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type WorkflowStatus = typeof WORKFLOW_STATUS_OPTIONS[number];
export const WORKFLOW_TIER_OPTIONS = ['tier_1', 'tier_2', 'tier_3'] as const;
export type WorkflowTier = typeof WORKFLOW_TIER_OPTIONS[number];
export const WORKFLOW_CATEGORY_OPTIONS = ['authentication', 'dashboard', 'transactions', 'search', 'reporting'] as const;
export type WorkflowCategory = typeof WORKFLOW_CATEGORY_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['atom', 'molecule', 'organism', 'template'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['draft', 'development', 'review', 'published', 'deprecated'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'verified', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface WorkflowResponse {
  id: string;
  name: string;
  description: string | null;
  tier: WorkflowTier;
  category: WorkflowCategory;
  status: WorkflowStatus;
  priority: number;
  progress: number;
  angular_screens: number;
  react_screens: number;
  assignee: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorkflowCreate {
  name: string;
  description?: string;
  tier: WorkflowTier;
  category: WorkflowCategory;
  priority?: number;
  angular_screens?: number;
  assignee?: string;
}
export interface WorkflowUpdate {
  name?: string;
  description?: string;
  tier?: WorkflowTier;
  category?: WorkflowCategory;
  status?: WorkflowStatus;
  priority?: number;
  progress?: number;
  angular_screens?: number;
  react_screens?: number;
  assignee?: string;
}
export interface WorkflowListParams {
  search?: string;
  status?: WorkflowStatus;
  tier?: WorkflowTier;
  category?: WorkflowCategory;
  sort_by?: 'name' | 'priority' | 'progress' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WorkflowListResponse {
  items: WorkflowResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  type: ComponentType;
  status: ComponentStatus;
  props_schema: string | null;
  usage_example: string | null;
  figma_link: string | null;
  usage_count: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  type: ComponentType;
  props_schema?: string;
  usage_example?: string;
  figma_link?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  type?: ComponentType;
  status?: ComponentStatus;
  props_schema?: string;
  usage_example?: string;
  figma_link?: string;
  usage_count?: number;
}
export interface ComponentListParams {
  search?: string;
  type?: ComponentType;
  status?: ComponentStatus;
  sort_by?: 'name' | 'type' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  severity: DefectSeverity;
  status: DefectStatus;
  workflow_id: string | null;
  workflow_name: string | null;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
  resolution: string | null;
  assignee: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  severity: DefectSeverity;
  workflow_id?: string;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
  assignee?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  workflow_id?: string;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
  resolution?: string;
  assignee?: string;
}
export interface DefectListParams {
  search?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  workflow_id?: string;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_workflows: number;
  completed_workflows: number;
  in_progress_workflows: number;
  blocked_workflows: number;
  overall_progress: number;
  total_components: number;
  published_components: number;
  open_defects: number;
  critical_defects: number;
  tier1_progress: number;
  tier2_progress: number;
  tier3_progress: number;
}