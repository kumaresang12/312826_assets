export const FLAG_STATUS_OPTIONS = ['enabled', 'disabled'] as const;
export type FlagStatus = typeof FLAG_STATUS_OPTIONS[number];
export const TARGET_FRAMEWORK_OPTIONS = ['react', 'angular', 'both'] as const;
export type TargetFramework = typeof TARGET_FRAMEWORK_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['page', 'component', 'service', 'utility'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const SHARED_CATEGORY_OPTIONS = ['api_client', 'utility', 'type_definition', 'business_logic'] as const;
export type SharedCategory = typeof SHARED_CATEGORY_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export interface FeatureFlag {
  id: string;
  name: string;
  key: string;
  description: string | null;
  status: FlagStatus;
  target_framework: TargetFramework;
  rollout_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface FeatureFlagCreate {
  name: string;
  key: string;
  description?: string | null;
  status?: FlagStatus;
  target_framework: TargetFramework;
  rollout_percentage?: number;
}

export interface FeatureFlagUpdate {
  name?: string;
  description?: string | null;
  status?: FlagStatus;
  target_framework?: TargetFramework;
  rollout_percentage?: number;
}

export interface FeatureFlagListParams {
  search?: string;
  status?: FlagStatus;
  framework?: TargetFramework;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface FeatureFlagListResponse {
  items: FeatureFlag[];
  total: number;
  page: number;
  page_size: number;
}

export interface MigrationTask {
  id: string;
  task_number: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  source_path: string | null;
  target_path: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  estimated_hours: number;
  actual_hours: number | null;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MigrationTaskCreate {
  name: string;
  description?: string | null;
  component_type: ComponentType;
  source_path?: string | null;
  target_path?: string | null;
  status?: TaskStatus;
  priority: TaskPriority;
  estimated_hours: number;
  due_date?: string | null;
  notes?: string | null;
}

export interface MigrationTaskUpdate {
  name?: string;
  description?: string | null;
  component_type?: ComponentType;
  source_path?: string | null;
  target_path?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  estimated_hours?: number;
  actual_hours?: number | null;
  due_date?: string | null;
  notes?: string | null;
}

export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  component_type?: ComponentType;
  sort_by?: 'name' | 'priority' | 'status' | 'created_at' | 'due_date';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface MigrationTaskListResponse {
  items: MigrationTask[];
  total: number;
  page: number;
  page_size: number;
}

export interface SharedComponent {
  id: string;
  name: string;
  description: string | null;
  category: SharedCategory;
  package_path: string | null;
  version: string;
  dependencies: string | null;
  usage_example: string | null;
  created_at: string;
  updated_at: string;
}

export interface SharedComponentCreate {
  name: string;
  description?: string | null;
  category: SharedCategory;
  package_path?: string | null;
  version: string;
  dependencies?: string | null;
  usage_example?: string | null;
}

export interface SharedComponentUpdate {
  name?: string;
  description?: string | null;
  category?: SharedCategory;
  package_path?: string | null;
  version?: string;
  dependencies?: string | null;
  usage_example?: string | null;
}

export interface SharedComponentListParams {
  search?: string;
  category?: SharedCategory;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface SharedComponentListResponse {
  items: SharedComponent[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_tasks: number;
  tasks_by_status: {
    pending: number;
    in_progress: number;
    completed: number;
    blocked: number;
  };
  tasks_by_priority: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  total_feature_flags: number;
  enabled_flags: number;
  total_shared_components: number;
  components_by_category: {
    api_client: number;
    utility: number;
    type_definition: number;
    business_logic: number;
  };
}