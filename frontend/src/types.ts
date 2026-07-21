/**
 * TypeScript types for the Dashboard API
 */

export type Priority = "High" | "Medium" | "Low";

export interface Task {
  id: string;
  task_key: string;
  title: string;
  project: string;
  priority: Priority;
  due_date: string;
  owner_id: string;
}

export interface TaskCreate {
  title: string;
  project: string;
  priority: Priority;
  due_date: string;
  owner_id: string;
}

export interface TaskUpdate {
  title?: string;
  project?: string;
  priority?: Priority;
  due_date?: string;
  owner_id?: string;
}

export interface Project {
  id: string;
  name: string;
}

export interface Owner {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
}

export interface MetricCard {
  id: string;
  title: string;
  value: string;
  change: string;
}

export interface SourceSession {
  id: string;
  source: string;
  sessions: number;
  change: string;
}

export interface ChartDataPoint {
  label: string;
  value: number;
}

export interface BarChartData {
  title: string;
  data: ChartDataPoint[];
}

export interface LineChartData {
  title: string;
  data: ChartDataPoint[];
}

export interface DashboardData {
  metrics: MetricCard[];
  bar_chart: BarChartData;
  line_chart: LineChartData;
  sources: SourceSession[];
  people: Owner[];
}

export interface TaskFilters {
  search?: string;
  project?: string;
  priority?: Priority;
}
