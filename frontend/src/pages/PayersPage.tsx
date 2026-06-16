import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_insurance_payers, create_insurance_payer, update_insurance_payer, delete_insurance_payer } from '../api-client';
import { PAYER_TYPE_OPTIONS } from '../types';
import type { InsurancePayerResponse, InsurancePayerCreate, InsurancePayerUpdate, InsurancePayerListParams } from '../types';
const PayersPage: React.FC = () => {
  const [payers, setPayers] = useState<InsurancePayerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<InsurancePayerListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPayer, setEditingPayer] = useState<InsurancePayerResponse | null>(null);
  const [form, setForm] = useState<InsurancePayerCreate>({ name: '', payer_id_code: '', payer_type: 'commercial', is_active: true });
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: InsurancePayerListParams) => {
    setLoading(true);
    try {
      const res = await list_insurance_payers(params);
      setPayers(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounceTimer(timer);
  };
  const openCreateModal = () => {
    setEditingPayer(null);
    setForm({ name: '', payer_id_code: '', payer_type: 'commercial', is_active: true });
    setModalOpen(true);
  };
  const openEditModal = (payer: InsurancePayerResponse) => {
    setEditingPayer(payer);
    setForm({
      name: payer.name,
      payer_id_code: payer.payer_id_code,
      payer_type: payer.payer_type,
      address: payer.address || undefined,
      phone: payer.phone || undefined,
      claims_submission_address: payer.claims_submission_address || undefined,
      electronic_payer_id: payer.electronic_payer_id || undefined,
      is_active: payer.is_active
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingPayer) {
        const updateData: InsurancePayerUpdate = {
          name: form.name,
          payer_type: form.payer_type,
          address: form.address,
          phone: form.phone,
          claims_submission_address: form.claims_submission_address,
          electronic_payer_id: form.electronic_payer_id,
          is_active: form.is_active
        };
        await update_insurance_payer(editingPayer.id, updateData);
        setToast({ type: 'success', message: 'Payer updated successfully' });
      } else {
        await create_insurance_payer(form);
        setToast({ type: 'success', message: 'Payer created successfully' });
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (payer: InsurancePayerResponse) => {
    if (!window.confirm(`Delete payer ${payer.name}?`)) return;
    try {
      await delete_insurance_payer(payer.id);
      setToast({ type: 'success', message: 'Payer deleted' });
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const handleToggleActive = async (payer: InsurancePayerResponse) => {
    try {
      await update_insurance_payer(payer.id, { is_active: !payer.is_active });
      setToast({ type: 'success', message: `Payer ${payer.is_active ? 'deactivated' : 'activated'}` });
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const columns: Column<InsurancePayerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'payer_id_code', header: 'Payer ID' },
    { key: 'payer_type', header: 'Type', render: v => <span className={`pill ${v}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'phone', header: 'Phone', render: v => v || '—' },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <span className={`pill ${v ? 'active' : 'inactive'}`} style={{ cursor: 'pointer' }} onClick={() => handleToggleActive(row)}>
        {v ? 'Active' : 'Inactive'}
      </span>
    )},
    {
      key: 'id' as keyof InsurancePayerResponse,
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Insurance Payers</h1>
          <p className="page-subtitle">Manage insurance company information</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          New Payer
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search payers..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Payer Type</label>
          <select className="select" value={filters.payer_type || ''} onChange={e => setFilters(f => ({ ...f, payer_type: e.target.value as InsurancePayerListParams['payer_type'] || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {PAYER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="checkbox-group">
          <input type="checkbox" className="checkbox" id="activeOnly" checked={filters.is_active === true} onChange={e => setFilters(f => ({ ...f, is_active: e.target.checked ? true : undefined, page: 1 }))} />
          <label htmlFor="activeOnly" className="filter-label" style={{ paddingTop: 0 }}>Active Only</label>
        </div>
      </div>
      {loading ? (
        <div className="loading-spinner"><div className="spinner"></div></div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : (
        <>
          <DataTable data={payers} columns={columns} keyExtractor={row => row.id} />
          <div className="pagination">
            <span className="pagination-info">Showing {payers.length} of {total} payers</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={payers.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPayer ? 'Edit Payer' : 'New Payer'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full">
                    <label className="form-label">Name<span className="required">*</span></label>
                    <input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payer ID Code<span className="required">*</span></label>
                    <input type="text" className="form-input" value={form.payer_id_code} onChange={e => setForm(f => ({ ...f, payer_id_code: e.target.value }))} required disabled={!!editingPayer} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payer Type<span className="required">*</span></label>
                    <select className="form-select" value={form.payer_type} onChange={e => setForm(f => ({ ...f, payer_type: e.target.value as InsurancePayerCreate['payer_type'] }))} required>
                      {PAYER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="tel" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Electronic Payer ID</label>
                    <input type="text" className="form-input" value={form.electronic_payer_id || ''} onChange={e => setForm(f => ({ ...f, electronic_payer_id: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Claims Submission Address</label>
                    <textarea className="form-textarea" value={form.claims_submission_address || ''} onChange={e => setForm(f => ({ ...f, claims_submission_address: e.target.value }))} />
                  </div>
                  <div className="form-checkbox-wrap">
                    <input type="checkbox" className="checkbox" id="isActive" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                    <label htmlFor="isActive" className="form-label" style={{ marginBottom: 0 }}>Active</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Payer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default PayersPage;