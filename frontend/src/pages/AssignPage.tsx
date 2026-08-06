import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_leads, assign_lead, list_team_members } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { LeadResponse, LeadListParams, LeadAssignment, TeamMemberResponse, AssignmentReason } from '../types';
import { LEAD_SOURCE_OPTIONS, PRODUCT_INTEREST_OPTIONS, ASSIGNMENT_REASON_OPTIONS } from '../types';
const getScoreClass = (score: number): string => {
  if (score >= 70) return 'score-high';
  if (score >= 50) return 'score-medium';
  return 'score-low';
};
export default function AssignPage() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<LeadListParams>({
    status: 'pending_review',
    search: '',
    lead_source: '',
    product_interest: '',
    min_quality_score: undefined,
    date_from: '',
    date_to: '',
    page: 1,
    page_size: 20,
  });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<LeadResponse | null>(null);
  const [assignment, setAssignment] = useState<LeadAssignment>({
    assigned_to_id: '',
    assignment_reason: '' as AssignmentReason,
    assignment_notes: '',
  });
  const [assigning, setAssigning] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadLeads = async (params: LeadListParams) => {
    setLoading(true);
    try {
      const data = await list_leads(params);
      setLeads(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTeamMembers = async () => {
    try {
      const data = await list_team_members({ role: 'sales_rep', is_active: true });
      setTeamMembers(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadLeads(filters); loadTeamMembers(); }, []);
  useEffect(() => { loadLeads(filters); }, [filters]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300));
  };
  const handleFilterChange = (key: keyof LeadListParams, value: string | number | undefined) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const openAssignModal = (lead: LeadResponse) => {
    setSelectedLead(lead);
    setAssignment({ assigned_to_id: '', assignment_reason: '' as AssignmentReason, assignment_notes: '' });
    setModalOpen(true);
  };
  const handleAssign = async () => {
    if (!selectedLead || !assignment.assigned_to_id || !assignment.assignment_reason) return;
    setAssigning(true);
    try {
      await assign_lead(selectedLead.id, assignment);
      setToast({ message: 'Lead assigned successfully', type: 'success' });
      setModalOpen(false);
      loadLeads(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setAssigning(false);
    }
  };
  const selectedMember = teamMembers.find((m) => m.id === assignment.assigned_to_id);
  const columns: Column<LeadResponse>[] = [
    { key: 'quality_score', header: 'Score', render: (v) => <span className={`score-badge ${getScoreClass(v as number)}`}>{v}</span> },
    { key: 'company_name', header: 'Company Name' },
    { key: 'product_interest', header: 'Product Interest', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'budget_range', header: 'Budget Range', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'timeline', header: 'Timeline', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'submitted_by_name', header: 'Submitted By', render: (v) => v || '—' },
    { key: 'submitted_at', header: 'Submitted At', render: (v) => v ? new Date(v as string).toLocaleDateString() : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-primary btn-sm" onClick={() => openAssignModal(row)}>Assign</button>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/leads/${row.id}`)}>View</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Manager Review ({total})</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search leads..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Lead Source</label>
          <select className="filter-select" value={filters.lead_source || ''} onChange={(e) => handleFilterChange('lead_source', e.target.value)}>
            <option value="">All</option>
            {LEAD_SOURCE_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Product Interest</label>
          <select className="filter-select" value={filters.product_interest || ''} onChange={(e) => handleFilterChange('product_interest', e.target.value)}>
            <option value="">All</option>
            {PRODUCT_INTEREST_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Quality Score</label>
          <input type="number" className="filter-input" min={0} max={100} value={filters.min_quality_score || ''} onChange={(e) => handleFilterChange('min_quality_score', e.target.value ? Number(e.target.value) : undefined)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={(e) => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={(e) => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      {loading ? (
        <div className="card">Loading leads...</div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : (
        <>
          <DataTable data={leads} columns={columns} keyField="id" onRowClick={(row) => navigate(`/leads/${row.id}`)} />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>← Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next →</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Assign Lead</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Assigning: <strong>{selectedLead?.company_name}</strong></p>
              <div className="form-group">
                <label className="form-label required">Assign To</label>
                <select className="form-select" value={assignment.assigned_to_id} onChange={(e) => setAssignment((prev) => ({ ...prev, assigned_to_id: e.target.value }))}>
                  <option value="">Select team member</option>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name} ({m.active_leads_count} active leads)
                    </option>
                  ))}
                </select>
                {selectedMember?.has_high_workload && (
                  <div className="workload-warning">⚠️ This team member has a high workload ({selectedMember.active_leads_count} active leads)</div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label required">Assignment Reason</label>
                <select className="form-select" value={assignment.assignment_reason} onChange={(e) => setAssignment((prev) => ({ ...prev, assignment_reason: e.target.value as AssignmentReason }))}>
                  <option value="">Select reason</option>
                  {ASSIGNMENT_REASON_OPTIONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignment Notes</label>
                <textarea className="form-textarea" value={assignment.assignment_notes || ''} onChange={(e) => setAssignment((prev) => ({ ...prev, assignment_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={!assignment.assigned_to_id || !assignment.assignment_reason || assigning}>
                {assigning ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}