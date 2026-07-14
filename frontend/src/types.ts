export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface VoterRequest {
  geid: string;
  pin: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
}

export interface VoterResponse {
  id: string;
  geid: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  status: VoterStatus;
  registration_date: string;
  verification_date: string | null;
  created_at: string;
  updated_at: string;
}

export const VOTER_STATUS_OPTIONS = ['pending', 'verified', 'active', 'suspended'] as const;
export type VoterStatus = typeof VOTER_STATUS_OPTIONS[number];

export interface ElectionRequest {
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  candidates: Array<{
    name: string;
    party: string;
    bio: string;
  }>;
}

export interface ElectionResponse {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  status: ElectionStatus;
  candidates: Array<{
    name: string;
    party: string;
    bio: string;
  }>;
  total_registered_voters: number;
  created_at: string;
  updated_at: string;
}

export const ELECTION_STATUS_OPTIONS = ['draft', 'scheduled', 'active', 'completed', 'cancelled'] as const;
export type ElectionStatus = typeof ELECTION_STATUS_OPTIONS[number];

export interface BallotRequest {
  election_id: string;
  voter_geid: string;
  encrypted_vote: string;
  receipt_code: string;
}

export interface BallotResponse {
  id: string;
  election_id: string;
  receipt_code: string;
  timestamp: string;
  verification_hash: string;
}

export interface AuditLogResponse {
  id: string;
  event_type: AuditEventType;
  entity_id: string;
  entity_type: AuditEntityType;
  timestamp: string;
  details: Record<string, unknown>;
  ip_address: string | null;
  user_agent: string | null;
}

export const AUDIT_EVENT_TYPE_OPTIONS = ['voter_registration', 'voter_verification', 'ballot_cast', 'election_created', 'election_updated', 'results_calculated'] as const;
export type AuditEventType = typeof AUDIT_EVENT_TYPE_OPTIONS[number];

export const AUDIT_ENTITY_TYPE_OPTIONS = ['voter', 'election', 'ballot'] as const;
export type AuditEntityType = typeof AUDIT_ENTITY_TYPE_OPTIONS[number];

export interface VoterListParams {
  search?: string;
  status?: VoterStatus;
  page?: number;
  page_size?: number;
}

export interface VoterListResponse {
  voters: VoterResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ElectionListParams {
  status?: ElectionStatus;
  page?: number;
  page_size?: number;
}

export interface ElectionListResponse {
  elections: ElectionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AuditLogListParams {
  event_type?: AuditEventType;
  entity_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  logs: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ElectionResults {
  election_id: string;
  total_votes: number;
  total_eligible: number;
  turnout_percentage: number;
  candidates: Array<{
    candidate_name: string;
    vote_count: number;
    percentage: number;
  }>;
}

export type CreateVoterInput = VoterRequest;
export type UpdateVoterInput = VoterRequest;
export type CreateElectionInput = ElectionRequest;
export type UpdateElectionInput = ElectionRequest;