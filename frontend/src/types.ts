/**
 * TypeScript types for AIRE Worklist API.
 */

export type WorkItemStatus =
  | "Review"
  | "Approval"
  | "Completed"
  | "Input Required"
  | "Mark as Completed"
  | "Feedback Phase"
  | "Implementation Review"
  | "Performance Testing"
  | "Security Patching";

export interface WorkItem {
  id: string;
  client: string;
  project: string;
  step: string;
  task: string;
  status: string;
  assigned_to: string;
  created_at: string;
  updated_at: string;
}

export interface ClientInfo {
  id: string;
  name: string;
}

export interface ProjectInfo {
  id: string;
  name: string;
  phase: string | null;
}

export interface StatusHistoryEntry {
  status: string;
  changedBy: string;
  changedAt: string;
}

export interface WorkItemDetail {
  id: string;
  client: ClientInfo;
  project: ProjectInfo;
  step: string;
  task: string;
  status: string;
  statusHistory: StatusHistoryEntry[];
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalResults: number;
  resultsPerPage: number;
}

export interface WorklistData {
  items: WorkItem[];
  pagination: PaginationInfo;
}

export interface ApiMeta {
  requestId?: string;
  timestamp: string;
}

export interface WorklistResponse {
  data: WorklistData;
  meta: ApiMeta;
}

export interface WorkItemDetailResponse {
  data: WorkItemDetail;
  meta: ApiMeta;
}

export interface StatusUpdateRequest {
  status: string;
  notes?: string;
}

export interface StatusUpdateResult {
  id: string;
  status: string;
  updatedAt: string;
  updatedBy: string;
}

export interface StatusUpdateResponse {
  data: StatusUpdateResult;
  meta: ApiMeta;
}

export interface UserInfo {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface UserResponse {
  data: UserInfo;
  meta: ApiMeta;
}

export interface WorklistFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
