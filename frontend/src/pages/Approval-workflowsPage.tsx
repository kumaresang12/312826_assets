import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_approval_workflows, create_approval_workflow } from '../api-client';
import type { ApprovalWorkflowResponse, ApprovalWorkflowListParams } from '../types';
import { WORKFLOW_STATUS_OPTIONS, APPROVAL_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApprovalWorkflowsPage() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<ApprovalWorkflowResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApprovalWorkflowListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [appId, setAppId] = useState('');
  const load = async () => {
    setLoading(true);
    try {
      const res = await list_approval_workflows(filters);
      setWorkflows(res.items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_approval_workflow({ application_id: appId });
      setShowModal(false);
      setAppId('');
      setToast('Workflow initiated');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
  const getStatusBadge = (s: string) => {
    const map: Record<string, string> = { PENDING: 'badge-warning', IN_PROGRESS: 'badge-info', APPROVED: 'badge-success', REJECTED: 'badge-danger', ESCALATED: 'badge-purple', CANCELLED: 'badge-default' };
    return map[s] || 'badge-default';
  };
  const columns: Column<ApprovalWorkflowResponse>[] = [
    { key: 'application_number', header: 'Application' },
    { key: 'requested_amount', header: 'Amount', render: v => <span className="amount">{formatCurrency(Number(v))}</span> },
    { key: 'current_level', header: 'Current Level' },
    { key: 'required_level', header: 'Required Level' },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${getStatusBadge(String(v))}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => <button className="action-btn" onClick={() => navigate(`/approval-workflows/${row.id}`)}>👁️</button> }
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Approval Workflows</h1><p className="page-subtitle">Loan approval processing</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Workflow</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label>Status</label><select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApprovalWorkflowListParams['status'] || undefined, page: 1 })}><option value="">All</option>{WORKFLOW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label>Level</label><select className="filter-select" value={filters.current_level || ''} onChange={e => setFilters({ ...filters, current_level: e.target.value as ApprovalWorkflowListParams['current_level'] || undefined, page: 1 })}><option value="">All</option>{APPROVAL_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : <DataTable data={workflows} columns={columns} />}
        <div className="pagination">
          <div className="pagination-info">Page {filters.page} of {totalPages}</div>
          <div className="pagination-buttons">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">New Approval Workflow</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Application ID</label><input className="form-input" value={appId} onChange={e => setAppId(e.target.value)} placeholder="UUID" /></div>
              <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Initiate</button></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}