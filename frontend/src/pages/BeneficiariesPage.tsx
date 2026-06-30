import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_beneficiaries, create_beneficiary, update_beneficiary, delete_beneficiary } from '../api-client';
import type { Beneficiary, BeneficiaryCreate, BeneficiaryUpdate, BeneficiaryListParams, BeneficiaryStatus } from '../types';
import { BENEFICIARY_STATUS_OPTIONS } from '../types';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: BeneficiaryStatus) {
  const colors: Record<BeneficiaryStatus, string> = { active: 'pill-green', pending: 'pill-yellow', inactive: 'pill-gray' };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
}

export default function BeneficiariesPage() {
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BeneficiaryListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editBeneficiary, setEditBeneficiary] = useState<Beneficiary | null>(null);
  const [form, setForm] = useState<BeneficiaryCreate>({ beneficiary_name: '', bank_name: '', account_number: '', routing_number: '', nickname: '' });
  const [editForm, setEditForm] = useState<BeneficiaryUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadBeneficiaries = async (params: BeneficiaryListParams) => {
    setLoading(true);
    try {
      const res = await list_beneficiaries(params);
      setBeneficiaries(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadBeneficiaries(filters); }, [filters]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_beneficiary(form);
      showToast('Beneficiary added', 'success');
      setShowModal(false);
      setForm({ beneficiary_name: '', bank_name: '', account_number: '', routing_number: '', nickname: '' });
      loadBeneficiaries(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editBeneficiary) return;
    setSaving(true);
    try {
      await update_beneficiary(editBeneficiary.id, editForm);
      showToast('Beneficiary updated', 'success');
      setEditBeneficiary(null);
      loadBeneficiaries(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (beneficiary: Beneficiary) => {
    if (!window.confirm('Remove this beneficiary?')) return;
    try {
      await delete_beneficiary(beneficiary.id);
      showToast('Beneficiary removed', 'success');
      loadBeneficiaries(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEdit = (beneficiary: Beneficiary) => {
    setEditBeneficiary(beneficiary);
    setEditForm({ beneficiary_name: beneficiary.beneficiary_name, bank_name: beneficiary.bank_name, status: beneficiary.status, nickname: beneficiary.nickname || '' });
  };

  const columns: Column<Beneficiary>[] = [
    { key: 'beneficiary_name', header: 'Name' },
    { key: 'bank_name', header: 'Bank' },
    { key: 'account_number', header: 'Account #' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as BeneficiaryStatus) },
    { key: 'nickname', header: 'Nickname', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Beneficiaries</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Beneficiary</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search beneficiaries..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as BeneficiaryStatus | undefined, page: 1 }))}>
          <option value="">All Status</option>
          {BENEFICIARY_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<Beneficiary> data={beneficiaries} columns={columns} loading={loading} emptyMessage="No beneficiaries found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Beneficiary</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Beneficiary Name <span className="required">*</span></label>
                <input className="form-input" value={form.beneficiary_name} onChange={(e) => setForm({ ...form, beneficiary_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bank Name <span className="required">*</span></label>
                <input className="form-input" value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Account Number <span className="required">*</span></label>
                <input className="form-input" value={form.account_number} onChange={(e) => setForm({ ...form, account_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Routing Number <span className="required">*</span></label>
                <input className="form-input" value={form.routing_number} onChange={(e) => setForm({ ...form, routing_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Nickname</label>
                <input className="form-input" value={form.nickname || ''} onChange={(e) => setForm({ ...form, nickname: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editBeneficiary && (
        <div className="modal-overlay" onClick={() => setEditBeneficiary(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Beneficiary</h2>
              <button className="modal-close" onClick={() => setEditBeneficiary(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Beneficiary Name</label>
                <input className="form-input" value={editForm.beneficiary_name || ''} onChange={(e) => setEditForm({ ...editForm, beneficiary_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bank Name</label>
                <input className="form-input" value={editForm.bank_name || ''} onChange={(e) => setEditForm({ ...editForm, bank_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as BeneficiaryStatus })}>
                  {BENEFICIARY_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Nickname</label>
                <input className="form-input" value={editForm.nickname || ''} onChange={(e) => setEditForm({ ...editForm, nickname: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditBeneficiary(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}