export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface HealthResponse {
  status: string;
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url?: string;
}
export interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}
export interface NotificationCount {
  count: number;
}
export interface ChatSession {
  id: string;
  title: string;
  agent_name?: string;
  message_count: number;
  updated_at: string;
  is_archived: boolean;
}
export interface ChatSessionListResponse {
  items: ChatSession[];
  total: number;
}
export interface DashboardStats {
  total_agents: number;
  published_agents: number;
  total_projects: number;
  total_chats: number;
}
export interface RecentActivity {
  id: string;
  type: string;
  description: string;
  created_at: string;
}
export interface RecentActivityResponse {
  items: RecentActivity[];
}