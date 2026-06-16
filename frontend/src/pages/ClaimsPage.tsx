import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_claims, create_claim, update_claim, delete_claim, list_patients, list_insurance_payers } from '../api-client';
import { CLAIM_STATUS_OPTIONS } from '../types';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, PatientResponse, InsurancePayerResponse } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const ClaimsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [payers, setPayers] = useState<InsurancePayerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const initialStatus = searchParams.get('status') as ClaimListParams['status'] | null;
  const [filters, setFilters] = useState<ClaimListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClaim, setEditingClaim] = useState<ClaimResponse | null>(null);
  const [form, setForm] = useState<ClaimCreate>({ patient_id: '', payer_id: '', service_date: '', diagnosis_codes: [] });
  const [diagnosisInput, setDiagnosisInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ClaimListParams) => {
    setLoading(true);
    try {
      const [claimsRes, patientsRes, payersRes] = await Promise.all([
        list_claims(params),
        list_patients({ page_size: 100 }),
        list_insurance_payers({ page_size: 100 })
      ]);
      setClaims(claimsRes.items);
      setTotal(claimsRes.total);
      setPatients(patientsRes.items);
      setPayers(payersRes.items);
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
    setEditingClaim(null);
    setForm({ patient_id: '', payer_id: '', service_date: '', diagnosis_codes: [] });
    setDiagnosisInput('');
    setModalOpen(true);
  };
  const openEditModal = (claim: ClaimResponse) => {
    if (claim.status !== 'draft') {
      setToast({ type: 'error', message: 'Only draft claims can be edited' });
      return;
    }
    setEditingClaim(claim);
    setForm({
      patient_id: claim.patient_id,
      payer_id: claim.payer_id,
      service_date: claim.service_date,
      service_end_date: claim.service_end_date || undefined,
      place_of_service: claim.place_of_service,
      diagnosis_codes: claim.diagnosis_codes,
      referring_provider_npi: claim.referring_provider_npi || undefined,
      rendering_provider_npi: claim.rendering_provider_npi || undefined,
      notes: claim.notes || undefined
    });
    setDiagnosisInput(claim.diagnosis_codes.join(', '));
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const codes = diagnosisInput.split(',').map(c => c.trim()).filter(c => c);
    try {
      if (editingClaim) {
        const updateData: ClaimUpdate = {
          service_date: form.service_date,
          service_end_date: form.service_end_date,
          place_of_service: form.place_of_service,
          diagnosis_codes: codes,
          referring_provider_npi: form.referring_provider_npi,
          rendering_provider_npi: form.rendering_provider_npi,
          notes: form.notes
        };
        await update_claim(editingClaim.id, updateData);
        setToast({ type: 'success', message: 'Claim updated successfully' });
      } else {
        await create_claim({ ...form, diagnosis_codes: codes });
        setToast({ type: 'success', message: 'Claim created successfully' });
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (claim: ClaimResponse) => {
    if (claim.status !== 'draft') {
      setToast({ type: 'error', message: 'Only draft claims can be deleted' });
      return;
    }
    if (!window.confirm(`Delete claim ${claim.claim_number}?`)) return;
    try {
      await delete_claim(claim.id);
      setToast({ type: 'success', message: 'Claim deleted' });
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'payer_name', header: 'Payer' },
    { key: 'service_date', header: 'Service Date', render: v => formatDate(v as string) },
    { key: 'billed_amount', header: 'Billed', render: v => <span className="currency">{formatCurrency(v as number)}</span> },
    { key: 'paid_amount', header: 'Paid', render: v => <span className="currency">{formatCurrency(v as number)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v}`}>{v as string}</span> },
    {
      key: 'id' as keyof ClaimResponse,
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit" disabled={row.status !== 'draft'}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete" disabled={row.status !== 'draft'}>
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
          <h1 className="page-title">Claims</h1>
          <p className="page-subtitle">Manage insurance claims and submissions</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          New Claim
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search claims..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Payer</label>
          <select className="select" value={filters.payer_id || ''} onChange={e => setFilters(f => ({ ...f, payer_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Payers</option>
            {payers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? (
        <div className="loading-spinner"><div className="spinner"></div></div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : (
        <>
          <DataTable data={claims} columns={columns} onRowClick={row => navigate(`/claims/${row.id}`)} keyExtractor={row => row.id} />
          <div className="pagination">
            <span className="pagination-info">Showing {claims.length} of {total} claims</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={claims.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingClaim ? 'Edit Claim' : 'New Claim'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient<span className="required">*</span></label>
                    <select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} required disabled={!!editingClaim}>
                      <option value="">Select Patient</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payer<span className="required">*</span></label>
                    <select className="form-select" value={form.payer_id} onChange={e => setForm(f => ({ ...f, payer_id: e.target.value }))} required disabled={!!editingClaim}>
                      <option value="">Select Payer</option>
                      {payers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service Date<span className="required">*</span></label>
                    <input type="date" className="form-input" value={form.service_date} onChange={e => setForm(f => ({ ...f, service_date: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service End Date</label>
                    <input type="date" className="form-input" value={form.service_end_date || ''} onChange={e => setForm(f => ({ ...f, service_end_date: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Place of Service</label>
                    <input type="text" className="form-input" value={form.place_of_service || '11'} onChange={e => setForm(f => ({ ...f, place_of_service: e.target.value }))} maxLength={2} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Referring Provider NPI</label>
                    <input type="text" className="form-input" value={form.referring_provider_npi || ''} onChange={e => setForm(f => ({ ...f, referring_provider_npi: e.target.value }))} maxLength={10} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Diagnosis Codes<span className="required">*</span></label>
                    <input type="text" className="form-input" value={diagnosisInput} onChange={e => setDiagnosisInput(e.target.value)} placeholder="Enter comma-separated codes (e.g., J06.9, R05)" required />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Rendering Provider NPI</label>
                    <input type="text" className="form-input" value={form.rendering_provider_npi || ''} onChange={e => setForm(f => ({ ...f, rendering_provider_npi: e.target.value }))} maxLength={10} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Claim'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default ClaimsPage;