import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_patients, create_patient, update_patient, delete_patient, list_insurance_payers } from '../api-client';
import { GENDER_OPTIONS, INSURANCE_STATUS_OPTIONS } from '../types';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, InsurancePayerResponse } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const PatientsPage: React.FC = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [payers, setPayers] = useState<InsurancePayerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male' });
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const [patientsRes, payersRes] = await Promise.all([
        list_patients(params),
        list_insurance_payers({ page_size: 100 })
      ]);
      setPatients(patientsRes.items);
      setTotal(patientsRes.total);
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
    setEditingPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male' });
    setModalOpen(true);
  };
  const openEditModal = (patient: PatientResponse) => {
    setEditingPatient(patient);
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      ssn_last_four: patient.ssn_last_four || undefined,
      phone: patient.phone || undefined,
      email: patient.email || undefined,
      address: patient.address || undefined,
      insurance_payer_id: patient.insurance_payer_id || undefined,
      insurance_member_id: patient.insurance_member_id || undefined,
      insurance_group_number: patient.insurance_group_number || undefined
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingPatient) {
        await update_patient(editingPatient.id, form as PatientUpdate);
        setToast({ type: 'success', message: 'Patient updated successfully' });
      } else {
        await create_patient(form);
        setToast({ type: 'success', message: 'Patient created successfully' });
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (patient: PatientResponse) => {
    if (!window.confirm(`Delete patient ${patient.first_name} ${patient.last_name}?`)) return;
    try {
      await delete_patient(patient.id);
      setToast({ type: 'success', message: 'Patient deleted' });
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB', render: v => formatDate(v as string) },
    { key: 'insurance_payer_name', header: 'Insurance', render: v => v || '—' },
    { key: 'insurance_status', header: 'Status', render: v => <span className={`pill ${v}`}>{v as string}</span> },
    {
      key: 'id' as keyof PatientResponse,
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
          <h1 className="page-title">Patients</h1>
          <p className="page-subtitle">Manage patient records and insurance information</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          New Patient
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search by name or MRN..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Insurance Status</label>
          <select className="select" value={filters.insurance_status || ''} onChange={e => setFilters(f => ({ ...f, insurance_status: e.target.value as PatientListParams['insurance_status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {INSURANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading-spinner"><div className="spinner"></div></div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : (
        <>
          <DataTable data={patients} columns={columns} onRowClick={row => navigate(`/patients/${row.id}`)} keyExtractor={row => row.id} />
          <div className="pagination">
            <span className="pagination-info">Showing {patients.length} of {total} patients</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={patients.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPatient ? 'Edit Patient' : 'New Patient'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name<span className="required">*</span></label>
                    <input type="text" className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name<span className="required">*</span></label>
                    <input type="text" className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth<span className="required">*</span></label>
                    <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender<span className="required">*</span></label>
                    <select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientCreate['gender'] }))} required>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">SSN (last 4)</label>
                    <input type="text" className="form-input" value={form.ssn_last_four || ''} onChange={e => setForm(f => ({ ...f, ssn_last_four: e.target.value }))} maxLength={4} pattern="\d{4}" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="tel" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Insurance Payer</label>
                    <select className="form-select" value={form.insurance_payer_id || ''} onChange={e => setForm(f => ({ ...f, insurance_payer_id: e.target.value || undefined }))}>
                      <option value="">Select Payer</option>
                      {payers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Member ID</label>
                    <input type="text" className="form-input" value={form.insurance_member_id || ''} onChange={e => setForm(f => ({ ...f, insurance_member_id: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Group Number</label>
                    <input type="text" className="form-input" value={form.insurance_group_number || ''} onChange={e => setForm(f => ({ ...f, insurance_group_number: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Patient'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default PatientsPage;