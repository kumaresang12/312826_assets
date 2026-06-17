import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_claims, create_claim, update_claim, delete_claim, list_policyholders } from '../api-client';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, PolicyholderResponse } from '../types';
import { CLAIM_STATUS_OPTIONS, WORKFLOW_STAGE_OPTIONS, CLAIM_PRIORITY_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<ClaimResponse[]>([]);
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClaimListParams>(() => {
    const status = searchParams.get('status');
    return status ? { status: status as ClaimListParams['status'] } : {};
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<ClaimResponse | null>(null);
  const [form, setForm] = useState<ClaimCreate>({
    policyholder_id: '', service_date: '', claim_type: 'outpatient',
    diagnosis_code: '', procedure_code: '', claim_amount: 0, provider_name: '',
  });
  const [editForm, setEditForm] = useState<ClaimUpdate>({});
  const loadData = async (params: ClaimListParams) => {
    setLoading(true);
    try {
      const res = await list_claims({ ...params, page, page_size: 20 });
      setData(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_policyholders({ page_size: 100 });
        setPolicyholders(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300));
  };
  const handleCreate = async () => {
    try {
      await create_claim({ ...form, claim_amount: Number(form.claim_amount) });
      setShowCreate(false);
      setForm({ policyholder_id: '', service_date: '', claim_type: 'outpatient', diagnosis_code: '', procedure_code: '', claim_amount: 0, provider_name: '' });
      setToast('Claim submitted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_claim(editItem.id, editForm);
      setShowEdit(false);
      setEditItem(null);
      setToast('Claim updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this claim?')) return;
    try {
      await delete_claim(id);
      setToast('Claim deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ClaimResponse) => {
    setEditItem(item);
    setEditForm({
      diagnosis_code: item.diagnosis_code,
      diagnosis_description: item.diagnosis_description || '',
      procedure_code: item.procedure_code,
      procedure_description: item.procedure_description || '',
      claim_amount: item.claim_amount,
      provider_name: item.provider_name,
      notes: item.notes || '',
    });
    setShowEdit(true);
  };
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      submitted: 'pill-blue', in_review: 'pill-yellow', pending_approval: 'pill-orange',
      approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple', appealed: 'pill-cyan',
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getStagePill = (stage: string) => {
    const colors: Record<string, string> = {
      intake: 'pill-blue', eligibility: 'pill-yellow', medical_review: 'pill-orange',
      approval: 'pill-purple', payment: 'pill-green', closed: 'pill-gray',
    };
    return <span className={`pill ${colors[stage] || 'pill-gray'}`}>{stage.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: string) => {
    const colors: Record<string, string> = { standard: 'pill-gray', complex: 'pill-yellow', high_risk: 'pill-red' };
    return <span className={`pill ${colors[priority] || 'pill-gray'}`}>{priority.replace('_', ' ')}</span>;
  };
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'service_date', header: 'Service Date' },
    { key: 'claim_type', header: 'Type' },
    { key: 'diagnosis_code', header: 'Diagnosis' },
    { key: 'claim_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'workflow_stage', header: 'Stage', render: (v) => getStagePill(v as string) },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(v as string) },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Submit Claim</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search claims..."
            onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, status: e.target.value as ClaimListParams['status'] || undefined })); }}>
            <option value="">All Status</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.workflow_stage || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, workflow_stage: e.target.value as ClaimListParams['workflow_stage'] || undefined })); }}>
            <option value="">All Stages</option>
            {WORKFLOW_STAGE_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.priority || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, priority: e.target.value as ClaimListParams['priority'] || undefined })); }}>
            <option value="">All Priority</option>
            {CLAIM_PRIORITY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <input type="date" className="filter-input" placeholder="From" value={filters.date_from || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, date_from: e.target.value || undefined })); }} />
          <input type="date" className="filter-input" placeholder="To" value={filters.date_to || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, date_to: e.target.value || undefined })); }} />
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? (
          <div className="loading">Loading...</div>
        ) : data.length === 0 ? (
          <div className="empty-state">No claims found</div>
        ) : (
          <>
            <DataTable
              data={data}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="icon-btn" title="View" onClick={() => navigate(`/claims/${row.id}`)}>👁️</button>
                  <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                  <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
                </div>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {data.length} of {total} claims</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Submit Claim</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Policyholder</label>
                <select className="form-select" value={form.policyholder_id}
                  onChange={e => setForm({ ...form, policyholder_id: e.target.value })}>
                  <option value="">Select policyholder...</option>
                  {policyholders.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.member_id})</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Service Date</label>
                  <input type="date" className="form-input" value={form.service_date}
                    onChange={e => setForm({ ...form, service_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Claim Type</label>
                  <select className="form-select" value={form.claim_type}
                    onChange={e => setForm({ ...form, claim_type: e.target.value as ClaimCreate['claim_type'] })}>
                    {CLAIM_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Diagnosis Code</label>
                  <input type="text" className="form-input" value={form.diagnosis_code}
                    onChange={e => setForm({ ...form, diagnosis_code: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Procedure Code</label>
                  <input type="text" className="form-input" value={form.procedure_code}
                    onChange={e => setForm({ ...form, procedure_code: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Diagnosis Description</label>
                <input type="text" className="form-input" value={form.diagnosis_description || ''}
                  onChange={e => setForm({ ...form, diagnosis_description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Claim Amount</label>
                  <input type="number" className="form-input" step="0.01" value={form.claim_amount}
                    onChange={e => setForm({ ...form, claim_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Provider Name</label>
                  <input type="text" className="form-input" value={form.provider_name}
                    onChange={e => setForm({ ...form, provider_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Provider NPI</label>
                <input type="text" className="form-input" value={form.provider_npi || ''}
                  onChange={e => setForm({ ...form, provider_npi: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''}
                  onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Submit</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && editItem && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Diagnosis Code</label>
                  <input type="text" className="form-input" value={editForm.diagnosis_code || ''}
                    onChange={e => setEditForm({ ...editForm, diagnosis_code: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Procedure Code</label>
                  <input type="text" className="form-input" value={editForm.procedure_code || ''}
                    onChange={e => setEditForm({ ...editForm, procedure_code: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Claim Amount</label>
                  <input type="number" className="form-input" step="0.01" value={editForm.claim_amount || ''}
                    onChange={e => setEditForm({ ...editForm, claim_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Provider Name</label>
                  <input type="text" className="form-input" value={editForm.provider_name || ''}
                    onChange={e => setEditForm({ ...editForm, provider_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''}
                  onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}