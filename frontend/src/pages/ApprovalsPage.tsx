import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_approvals } from '../api-client';
import type { ApprovalResponse, ApprovalListParams } from '../types';
import { APPROVAL_STATUS_OPTIONS, RISK_TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getApprovalStatusClass(status: string): string {
  switch (status) {
    case 'PENDING': return 'pill-yellow';
    case 'APPROVED': return 'pill-green';
    case 'REJECTED': return 'pill-red';
    case 'ESCALATED': return 'pill-orange';
    default: return 'pill-gray';
  }
}
function getRiskClass(tier: string): string {
  switch (tier) {
    case 'LOW': return 'pill-green';
    case 'MEDIUM': return 'pill-yellow';
    case 'HIGH': return 'pill-orange';
    case 'CRITICAL': return 'pill-red';
    default: return 'pill-gray';
  }
}
export default function ApprovalsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApprovalListParams>({
    status: (searchParams.get('status') as ApprovalListParams['status']) || undefined,
    risk_tier: undefined,
    assigned_to: '',
  });
  const loadApprovals = async (params: ApprovalListParams) => {
    setLoading(true);
    try {
      const res = await list_approvals(params);
      setApprovals(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadApprovals(filters);
  }, [filters]);
  const columns: Column<ApprovalResponse>[] = [
    { key: 'vendor_name', header: 'Vendor' },
    { key: 'risk_tier', header: 'Risk Tier', render: (val) => <span className={`pill ${getRiskClass(val as string)}`}>{val as string}</span> },
    { key: 'risk_score', header: 'Risk Score' },
    { key: 'status', header: 'Status', render: (val) => <span className={`pill ${getApprovalStatusClass(val as string)}`}>{val as string}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (val) => (val as string) || '-' },
    { key: 'due_date', header: 'Due Date', render: (val) => new Date(val as string).toLocaleDateString() },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approvals</h1>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApprovalListParams['status'] || undefined }))}
        >
          <option value="">All Status</option>
          {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.risk_tier || ''}
          onChange={e => setFilters(f => ({ ...f, risk_tier: e.target.value as ApprovalListParams['risk_tier'] || undefined }))}
        >
          <option value="">All Risk Tiers</option>
          {RISK_TIER_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Assigned to..."
          value={filters.assigned_to || ''}
          onChange={e => setFilters(f => ({ ...f, assigned_to: e.target.value || undefined }))}
        />
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading approvals...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : (
          <DataTable<ApprovalResponse>
            data={approvals}
            columns={columns}
            actions={(row) => (
              <button className="btn-icon" onClick={() => navigate(`/approvals/${row.id}`)} title="View">👁️</button>
            )}
          />
        )}
      </div>
    </div>
  );
}