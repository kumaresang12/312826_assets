import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_patients, create_patient, update_patient, delete_patient, verify_patient_eligibility } from '../api-client';
import type { Patient, PatientCreate, PatientUpdate, PatientListParams, InsuranceStatus } from '../types';
import { GENDER_OPTIONS, INSURANCE_STATUS_OPTIONS } from '../types';

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [sortBy, setSortBy] = useState<string>('last_name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male' });
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: PatientListParams = filters) => {
    setLoading(true);
    try {
      const res = await list_patients({ ...params, sort_by: sortBy as PatientListParams['sort_by'], order: sortOrder });
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters, sortBy, sortOrder]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const openCreateModal = () => {
    setEditPatient(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male' });
    setShowModal(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditPatient(patient);
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      ssn_last_four: patient.ssn_last_four,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      insurance_payer_id: patient.insurance_payer_id,
      insurance_payer_name: patient.insurance_payer_name,
      insurance_member_id: patient.insurance_member_id,
      insurance_group_number: patient.insurance_group_number,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editPatient) {
        const updateData: PatientUpdate = {
          first_name: form.first_name,
          last_name: form.last_name,
          phone: form.phone,
          email: form.email,
          address: form.address,
          insurance_payer_id: form.insurance_payer_id,
          insurance_payer_name: form.insurance_payer_name,
          insurance_member_id: form.insurance_member_id,
          insurance_group_number: form.insurance_group_number,
        };
        await update_patient(editPatient.id, updateData);
        showToast('Patient updated successfully', 'success');
      } else {
        await create_patient(form);
        showToast('Patient created successfully', 'success');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (patient: Patient) => {
    if (!window.confirm(`Delete patient ${patient.first_name} ${patient.last_name}?`)) return;
    try {
      await delete_patient(patient.id);
      showToast('Patient deleted successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleVerify = async (patient: Patient) => {
    setVerifying(patient.id);
    try {
      const result = await verify_patient_eligibility(patient.id);
      showToast(`Eligibility verified: ${result.coverage_active ? 'Active' : 'Inactive'}`, 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setVerifying(null);
    }
  };

  const getStatusPill = (status?: InsuranceStatus) => {
    const colors: Record<InsuranceStatus, string> = {
      verified: 'green',
      pending: 'yellow',
      expired: 'red',
      uninsured: 'gray',
    };
    return <span className={`pill ${colors[status || 'uninsured']}`}>{status || 'uninsured'}</span>;
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
  };

  const columns: Column<Patient>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB', render: (v) => formatDate(v as string) },
    { key: 'gender', header: 'Gender', render: (v) => String(v).charAt(0).toUpperCase() + String(v).slice(1) },
    { key: 'insurance_payer_name', header: 'Insurance Payer', render: (v) => v || '—' },
    { key: 'insurance_status', header: 'Insurance Status', render: (v) => getStatusPill(v as InsuranceStatus) },
    {
      key: 'id',
      header: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => navigate(`/patients/${row.id}`)} title="View">👁️</button>
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button
            className="action-btn success"
            onClick={() => handleVerify(row)}
            disabled={verifying === row.id}
            title="Verify Eligibility"
          >
            {verifying === row.id ? '⏳' : '✓'}
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="page-subtitle">Manage patient records and insurance information</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Patient</button>
      </div>

      <div className="filters-bar">
        <div className="search-input">
          <input
            type="text"
            placeholder="Search by name or MRN..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <select
          className="filter-select"
          value={filters.insurance_status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, insurance_status: e.target.value as InsuranceStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {INSURANCE_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={patients}
        columns={columns}
        keyField="id"
        loading={loading}
        emptyMessage="No patients found"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
      />

      <div className="pagination">
        <div className="pagination-info">
          Showing {patients.length} of {total} patients
        </div>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const p = Math.max(1, page - 2) + i;
            if (p > totalPages) return null;
            return (
              <button
                key={p}
                className={`pagination-btn ${p === page ? 'active' : ''}`}
                onClick={() => setFilters((f) => ({ ...f, page: p }))}
              >
                {p}
              </button>
            );
          })}
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.first_name}
                      onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.last_name}
                      onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.date_of_birth}
                      onChange={(e) => setForm((f) => ({ ...f, date_of_birth: e.target.value }))}
                      required
                      disabled={!!editPatient}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender <span className="required">*</span></label>
                    <select
                      className="form-input"
                      value={form.gender}
                      onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as PatientCreate['gender'] }))}
                      required
                      disabled={!!editPatient}
                    >
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">SSN (Last 4)</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={4}
                      value={form.ssn_last_four || ''}
                      onChange={(e) => setForm((f) => ({ ...f, ssn_last_four: e.target.value }))}
                      disabled={!!editPatient}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.phone || ''}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={form.email || ''}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Address</label>
                    <textarea
                      className="form-input"
                      value={form.address || ''}
                      onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Payer ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_payer_id || ''}
                      onChange={(e) => setForm((f) => ({ ...f, insurance_payer_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Payer Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_payer_name || ''}
                      onChange={(e) => setForm((f) => ({ ...f, insurance_payer_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Member ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_member_id || ''}
                      onChange={(e) => setForm((f) => ({ ...f, insurance_member_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Group Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_group_number || ''}
                      onChange={(e) => setForm((f) => ({ ...f, insurance_group_number: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editPatient ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="toast-message">{toast.message}</span>
          <button className="toast-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}