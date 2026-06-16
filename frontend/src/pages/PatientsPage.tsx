import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, InsuranceStatus, Gender, InsurancePlanType } from '../types';
import { INSURANCE_STATUS_OPTIONS, GENDER_OPTIONS, INSURANCE_PLAN_TYPE_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = useCallback(async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300));
  };
  const handleStatusFilter = (value: string) => {
    setFilters(f => ({ ...f, insurance_status: value as InsuranceStatus || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setEditPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male' });
    setModalOpen(true);
  };
  const openEditModal = (p: PatientResponse) => {
    setEditPatient(p);
    setForm({
      first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth, gender: p.gender,
      middle_name: p.middle_name, ssn_last_four: p.ssn_last_four, phone: p.phone, email: p.email,
      address_line1: p.address_line1, address_line2: p.address_line2, city: p.city, state: p.state,
      zip_code: p.zip_code, insurance_payer_name: p.insurance_payer_name, insurance_payer_id: p.insurance_payer_id,
      insurance_member_id: p.insurance_member_id, insurance_group_number: p.insurance_group_number,
      insurance_plan_type: p.insurance_plan_type
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editPatient) {
        const updated = await update_patient(editPatient.id, form as PatientUpdate);
        setPatients(ps => ps.map(p => p.id === updated.id ? updated : p));
        setToast({ type: 'success', message: 'Patient updated successfully' });
      } else {
        await create_patient(form);
        loadData(filters);
        setToast({ type: 'success', message: 'Patient created successfully' });
      }
      setModalOpen(false);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_patient(id);
      setPatients(ps => ps.filter(p => p.id !== id));
      setToast({ type: 'success', message: 'Patient deleted successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const getStatusPill = (status?: InsuranceStatus) => {
    const map: Record<string, string> = { verified: 'pill-success', pending: 'pill-warning', expired: 'pill-danger', uninsured: 'pill-gray' };
    return status ? <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span> : <span className="pill pill-gray">N/A</span>;
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'last_name', header: 'Name', render: (_, r) => `${r.last_name}, ${r.first_name}` },
    { key: 'date_of_birth', header: 'DOB', render: v => formatDate(v as string) },
    { key: 'gender', header: 'Gender', render: v => (v as string).charAt(0).toUpperCase() + (v as string).slice(1) },
    { key: 'insurance_payer_name', header: 'Insurance Payer', render: v => v || '—' },
    { key: 'insurance_member_id', header: 'Member ID', render: v => v || '—' },
    { key: 'insurance_status', header: 'Status', render: v => getStatusPill(v as InsuranceStatus) },
    { key: 'last_eligibility_check', header: 'Last Verified', render: v => v ? formatDate(v as string) : '—' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/patients/${r.id}`)}>View</button>
        <button className="btn btn-sm btn-icon" onClick={() => openEditModal(r)}>✏️</button>
        <button className="btn btn-sm btn-icon" onClick={() => handleDelete(r.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      {toast && <div className="toast-container"><div className={`toast toast-${toast.type}`}>{toast.message}</div></div>}
      <div className="page-header">
        <h2 className="page-title">Patients</h2>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Patient</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input input-search" placeholder="Name, MRN, SSN last 4..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Insurance Status</label>
          <select className="select" value={filters.insurance_status || ''} onChange={e => handleStatusFilter(e.target.value)}>
            <option value="">All</option>
            {INSURANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={patients} columns={columns} loading={loading} emptyMessage="No patients found" />
        {!loading && totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {patients.length} of {total} patients</div>
            <div className="pagination-controls">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editPatient ? 'Edit Patient' : 'Add New Patient'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Middle Name</label>
                    <input type="text" className="form-input" value={form.middle_name || ''} onChange={e => setForm({ ...form, middle_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Gender <span className="required">*</span></label>
                    <select className="form-select" required value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as Gender })}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">SSN Last 4</label>
                    <input type="text" className="form-input" maxLength={4} value={form.ssn_last_four || ''} onChange={e => setForm({ ...form, ssn_last_four: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="tel" className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1</label>
                  <input type="text" className="form-input" value={form.address_line1 || ''} onChange={e => setForm({ ...form, address_line1: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input type="text" className="form-input" value={form.address_line2 || ''} onChange={e => setForm({ ...form, address_line2: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input type="text" className="form-input" value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input type="text" className="form-input" maxLength={2} value={form.state || ''} onChange={e => setForm({ ...form, state: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input type="text" className="form-input" maxLength={10} value={form.zip_code || ''} onChange={e => setForm({ ...form, zip_code: e.target.value })} />
                </div>
                <div style={{ borderTop: '1px solid var(--color-border)', margin: '20px 0', paddingTop: '20px' }}>
                  <h4 style={{ marginBottom: '16px', color: 'var(--color-text-secondary)' }}>Insurance Information</h4>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Payer Name</label>
                    <input type="text" className="form-input" value={form.insurance_payer_name || ''} onChange={e => setForm({ ...form, insurance_payer_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payer ID</label>
                    <input type="text" className="form-input" value={form.insurance_payer_id || ''} onChange={e => setForm({ ...form, insurance_payer_id: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Member ID</label>
                    <input type="text" className="form-input" value={form.insurance_member_id || ''} onChange={e => setForm({ ...form, insurance_member_id: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Group Number</label>
                    <input type="text" className="form-input" value={form.insurance_group_number || ''} onChange={e => setForm({ ...form, insurance_group_number: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Plan Type</label>
                  <select className="form-select" value={form.insurance_plan_type || ''} onChange={e => setForm({ ...form, insurance_plan_type: e.target.value as InsurancePlanType || undefined })}>
                    <option value="">Select...</option>
                    {INSURANCE_PLAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner" /> : editPatient ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}