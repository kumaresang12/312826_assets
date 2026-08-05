export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface Calculation {
  id: string;
  expression: string;
  result: string;
  calculation_type: 'basic' | 'trigonometric' | 'logarithmic' | 'exponential' | 'factorial' | 'combination' | 'permutation';
  angle_mode: 'degrees' | 'radians' | null;
  error_message: string | null;
  created_at: string;
}

export interface CalculationCreate {
  expression: string;
  result: string;
  calculation_type: 'basic' | 'trigonometric' | 'logarithmic' | 'exponential' | 'factorial' | 'combination' | 'permutation';
  angle_mode: 'degrees' | 'radians' | null;
  error_message: string | null;
}

export interface Constant {
  id: string;
  name: string;
  symbol: string;
  value: number;
  description: string;
  category: 'mathematical' | 'physical' | 'chemical' | 'custom';
  is_custom: boolean;
  created_at: string;
  updated_at: string;
}

export interface ConstantCreate {
  name: string;
  symbol: string;
  value: number;
  description: string;
  category: 'mathematical' | 'physical' | 'chemical' | 'custom';
}

export interface ConstantUpdate {
  name?: string;
  symbol?: string;
  value?: number;
  description?: string;
  category?: 'mathematical' | 'physical' | 'chemical' | 'custom';
}

export interface Settings {
  id: string;
  theme: 'light' | 'dark' | 'system';
  angle_mode: 'degrees' | 'radians';
  decimal_places: number;
  scientific_notation?: boolean;
  haptic_feedback: boolean;
  sound_enabled: boolean;
  history_limit?: number;
  created_at: string;
  updated_at: string;
}

export interface SettingsUpdate {
  theme?: 'light' | 'dark' | 'system';
  angle_mode?: 'degrees' | 'radians';
  decimal_places?: number;
  scientific_notation?: boolean;
  haptic_feedback?: boolean;
  sound_enabled?: boolean;
  history_limit?: number;
}

export interface CalculationListParams {
  search?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface CalculationListResponse {
  calculations: Calculation[];
  total: number;
  page: number;
  page_size: number;
}

export const CALCULATION_TYPE_OPTIONS = ['basic', 'trigonometric', 'logarithmic', 'exponential', 'factorial', 'combination', 'permutation'] as const;
export type CalculationType = typeof CALCULATION_TYPE_OPTIONS[number];

export const ANGLE_MODE_OPTIONS = ['degrees', 'radians'] as const;
export type AngleMode = typeof ANGLE_MODE_OPTIONS[number];

export const CATEGORY_OPTIONS = ['mathematical', 'physical', 'chemical', 'custom'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const THEME_OPTIONS = ['light', 'dark', 'system'] as const;
export type Theme = typeof THEME_OPTIONS[number];