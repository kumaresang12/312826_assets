export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface Restaurant {
  id: string;
  name: string;
  phone: string;
  address: string;
  city: 'indore' | 'pune' | 'jaipur' | 'lucknow' | 'chandigarh';
  cuisine_type: 'indian' | 'chinese' | 'italian' | 'fast_food' | 'south_indian' | 'north_indian';
  tier: 'anchor' | 'core' | 'tail';
  commission_rate: number;
  is_verified: boolean;
  hygiene_rating: number;
  created_at: string;
  updated_at: string;
}

export interface RestaurantCreate {
  name: string;
  phone: string;
  address: string;
  city: 'indore' | 'pune' | 'jaipur' | 'lucknow' | 'chandigarh';
  cuisine_type: 'indian' | 'chinese' | 'italian' | 'fast_food' | 'south_indian' | 'north_indian';
  tier: 'anchor' | 'core' | 'tail';
  commission_rate: number;
  hygiene_rating?: number;
}

export interface RestaurantUpdate {
  name?: string;
  phone?: string;
  address?: string;
  commission_rate?: number;
  is_verified?: boolean;
  hygiene_rating?: number;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  name: string;
  description: string;
  price: number;
  category: 'appetizers' | 'mains' | 'desserts' | 'beverages' | 'combos';
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuItemCreate {
  restaurant_id: string;
  name: string;
  description: string;
  price: number;
  category: 'appetizers' | 'mains' | 'desserts' | 'beverages' | 'combos';
  is_available?: boolean;
}

export interface MenuItemUpdate {
  name?: string;
  description?: string;
  price?: number;
  category?: 'appetizers' | 'mains' | 'desserts' | 'beverages' | 'combos';
  is_available?: boolean;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  restaurant_id: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'picked_up' | 'delivered' | 'cancelled';
  total_amount: number;
  delivery_fee: number;
  customer_segment: 'student' | 'young_professional' | 'family';
  order_type: 'immediate' | 'scheduled';
  scheduled_time: string | null;
  delivery_address: string;
  phone: string;
  eta_minutes: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderCreate {
  user_id: string;
  restaurant_id: string;
  total_amount: number;
  delivery_fee: number;
  customer_segment: 'student' | 'young_professional' | 'family';
  order_type: 'immediate' | 'scheduled';
  scheduled_time?: string | null;
  delivery_address: string;
  phone: string;
  notes?: string | null;
}

export interface OrderUpdate {
  status?: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'picked_up' | 'delivered' | 'cancelled';
  eta_minutes?: number;
  notes?: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  customer_segment: 'student' | 'young_professional' | 'family';
  city: 'indore' | 'pune' | 'jaipur' | 'lucknow' | 'chandigarh';
  default_address: string | null;
  total_orders: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  name: string;
  email: string;
  phone: string;
  customer_segment: 'student' | 'young_professional' | 'family';
  city: 'indore' | 'pune' | 'jaipur' | 'lucknow' | 'chandigarh';
  default_address?: string | null;
}

export interface UserUpdate {
  name?: string;
  phone?: string;
  customer_segment?: 'student' | 'young_professional' | 'family';
  city?: 'indore' | 'pune' | 'jaipur' | 'lucknow' | 'chandigarh';
  default_address?: string | null;
  is_active?: boolean;
}

export interface RestaurantListParams {
  search?: string;
  cuisine_type?: 'indian' | 'chinese' | 'italian' | 'fast_food' | 'south_indian' | 'north_indian';
  tier?: 'anchor' | 'core' | 'tail';
  is_verified?: boolean;
  city?: string[];
  page?: number;
  page_size?: number;
}

export interface RestaurantListResponse {
  items: Restaurant[];
  total: number;
  page: number;
  page_size: number;
}

export interface MenuItemListParams {
  restaurant_id?: string;
  category?: 'appetizers' | 'mains' | 'desserts' | 'beverages' | 'combos';
  is_available?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface MenuItemListResponse {
  items: MenuItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface OrderListParams {
  user_id?: string;
  restaurant_id?: string;
  status?: string[];
  customer_segment?: 'student' | 'young_professional' | 'family';
  order_type?: 'immediate' | 'scheduled';
  page?: number;
  page_size?: number;
}

export interface OrderListResponse {
  items: Order[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserListParams {
  search?: string;
  customer_segment?: 'student' | 'young_professional' | 'family';
  city?: 'indore' | 'pune' | 'jaipur' | 'lucknow' | 'chandigarh';
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  page_size: number;
}

export const CUISINE_TYPE_OPTIONS = ['indian', 'chinese', 'italian', 'fast_food', 'south_indian', 'north_indian'] as const;
export type CuisineType = typeof CUISINE_TYPE_OPTIONS[number];

export const TIER_OPTIONS = ['anchor', 'core', 'tail'] as const;
export type Tier = typeof TIER_OPTIONS[number];

export const CITY_OPTIONS = ['indore', 'pune', 'jaipur', 'lucknow', 'chandigarh'] as const;
export type City = typeof CITY_OPTIONS[number];

export const CATEGORY_OPTIONS = ['appetizers', 'mains', 'desserts', 'beverages', 'combos'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivered', 'cancelled'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const CUSTOMER_SEGMENT_OPTIONS = ['student', 'young_professional', 'family'] as const;
export type CustomerSegment = typeof CUSTOMER_SEGMENT_OPTIONS[number];

export const ORDER_TYPE_OPTIONS = ['immediate', 'scheduled'] as const;
export type OrderType = typeof ORDER_TYPE_OPTIONS[number];