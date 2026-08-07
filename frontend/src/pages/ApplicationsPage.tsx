import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, list_programs, create_application, update_application, delete_application } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ApplicationListResponse, ApplicationListParams, ProgramResponse, ApplicationCreateRequest, ApplicationUpdateRequest, ApplicationStatus, Gender, Qualification, GuardianRelationship, PaymentMethod } from '../types';
import { APPLICATION_STATUS_OPTIONS, GENDER_OPTIONS, QUALIFICATION_OPTIONS, GUARDIAN_RELATIONSHIP_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = {
    DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', VALIDATING: 'pill-blue',
    PENDING_REVIEW: 'pill-yellow', IN_REVIEW: 'pill-orange',
    APPROVED: 'pill-green', REJECTED: 'pill-red', COMPLETED: 'pill-purple'
  };
  return map[status] || 'pill-gray';
}
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationListResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as ApplicationStatus | null;
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: initialStatus || undefined,
    program_id: undefined,
    intake_term: undefined,
    search: undefined,
    page: 1,
    page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationListResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreateRequest>({
    first_name: '', last_name: '', email: '', phone: '',
    date_of_birth: '', gender: 'MALE', nationality: '',
    program_id: '', intake_term: '', is_transfer_student: false
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const loadPrograms = async () => {
      try {
        const res = await list_programs({ page_size: 100 });
        setPrograms(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadPrograms();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_applications(filters);
      setApplications(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({
      first_name: '', last_name: '', email: '', phone: '',
      date_of_birth: '', gender: 'MALE', nationality: '',
      program_id: programs[0]?.id || '', intake_term: '', is_transfer_student: false
    });
    setShowModal(true);
  };
  const openEdit = (item: ApplicationListResponse) => {
    setEditItem(item);
    setForm({
      first_name: item.first_name, last_name: item.last_name, email: item.email,
      phone: '', date_of_birth: '', gender: 'MALE', nationality: '',
      program_id: '', intake_term: item.intake_term, is_transfer_student: false
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: ApplicationUpdateRequest = {
          first_name: form.first_name,
          last_name: form.last_name,
          phone: form.phone,
          intake_term: form.intake_term,
          program_id: form.program_id || undefined,
          is_transfer_student: form.is_transfer_student,
          previous_institution: form.previous_institution,
          highest_qualification: form.highest_qualification,
          guardian_name: form.guardian_name,
          guardian_relationship: form.guardian_relationship,
          guardian_phone: form.guardian_phone,
          guardian_email: form.guardian_email,
          payment_method: form.payment_method,
          sponsor_name: form.sponsor_name
        };
        await update_application(editItem.id, updateData);
        showToast('Application updated', 'success');
      } else {
        await create_application(form);
        showToast('Application created', 'success');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      showToast('Application deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ApplicationListResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'first_name', header: 'Applicant', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'program_name', header: 'Program' },
    { key: 'intake_term', header: 'Intake' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as ApplicationStatus)}`}>{v}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Application</button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search..."
            onChange={e => handleSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApplicationStatus || undefined, page: 1 }))}
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            className="filter-select"
            value={filters.program_id || ''}
            onChange={e => setFilters(f => ({ ...f, program_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Programs</option>
            {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input
            type="text"
            className="filter-input"
            placeholder="Intake term..."
            value={filters.intake_term || ''}
            onChange={e => setFilters(f => ({ ...f, intake_term: e.target.value || undefined, page: 1 }))}
          />
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        ) : (
          <>
            <DataTable
              data={applications}
              columns={columns}
              onRowClick={row => navigate(`/applications/${row.id}`)}
              actions={row => (
                <div className="actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/applications/${row.id}`)}>View</button>
                  {row.status === 'DRAFT' && (
                    <>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(row)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row.id)}>Delete</button>
                    </>
                  )}
                </div>
              )}
            />
            <div className="pagination">
              <div className="pagination-info">
                Showing {applications.length} of {total} applications
              </div>
              <div className="pagination-btns">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}
                >Prev</button>
                <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}
                >Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'New Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input className="form-input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Middle Name</label>
                    <input className="form-input" value={form.middle_name || ''} onChange={e => setForm({ ...form, middle_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input className="form-input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Email</label>
                    <input className="form-input" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={!!editItem} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Phone</label>
                    <input className="form-input" required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Alternate Phone</label>
                    <input className="form-input" value={form.alternate_phone || ''} onChange={e => setForm({ ...form, alternate_phone: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input className="form-input" type="date" required value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} disabled={!!editItem} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Gender</label>
                    <select className="form-select" required value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as Gender })} disabled={!!editItem}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Nationality</label>
                    <input className="form-input" required value={form.nationality} onChange={e => setForm({ ...form, nationality: e.target.value })} disabled={!!editItem} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">National ID</label>
                    <input className="form-input" value={form.national_id || ''} onChange={e => setForm({ ...form, national_id: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Program</label>
                    <select className="form-select" required value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}>
                      <option value="">Select program...</option>
                      {programs.filter(p => p.is_active).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Intake Term</label>
                    <input className="form-input" required value={form.intake_term} onChange={e => setForm({ ...form, intake_term: e.target.value })} placeholder="e.g. Fall 2025" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Highest Qualification</label>
                  <select className="form-select" value={form.highest_qualification || ''} onChange={e => setForm({ ...form, highest_qualification: e.target.value as Qualification || undefined })}>
                    <option value="">Select...</option>
                    {QUALIFICATION_OPTIONS.map(q => <option key={q} value={q}>{q.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.is_transfer_student || false} onChange={e => setForm({ ...form, is_transfer_student: e.target.checked })} />
                    Transfer Student
                  </label>
                </div>
                {form.is_transfer_student && (
                  <div className="form-group">
                    <label className="form-label">Previous Institution</label>
                    <input className="form-input" value={form.previous_institution || ''} onChange={e => setForm({ ...form, previous_institution: e.target.value })} />
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Guardian Name</label>
                    <input className="form-input" value={form.guardian_name || ''} onChange={e => setForm({ ...form, guardian_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Guardian Relationship</label>
                    <select className="form-select" value={form.guardian_relationship || ''} onChange={e => setForm({ ...form, guardian_relationship: e.target.value as GuardianRelationship || undefined })}>
                      <option value="">Select...</option>
                      {GUARDIAN_RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Guardian Phone</label>
                    <input className="form-input" value={form.guardian_phone || ''} onChange={e => setForm({ ...form, guardian_phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Guardian Email</label>
                    <input className="form-input" type="email" value={form.guardian_email || ''} onChange={e => setForm({ ...form, guardian_email: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-select" value={form.payment_method || ''} onChange={e => setForm({ ...form, payment_method: e.target.value as PaymentMethod || undefined })}>
                      <option value="">Select...</option>
                      {PAYMENT_METHOD_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                  {form.payment_method === 'SPONSOR' && (
                    <div className="form-group">
                      <label className="form-label">Sponsor Name</label>
                      <input className="form-input" value={form.sponsor_name || ''} onChange={e => setForm({ ...form, sponsor_name: e.target.value })} />
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Current Address</label>
                  <textarea className="form-textarea" value={form.current_address || ''} onChange={e => setForm({ ...form, current_address: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Permanent Address</label>
                  <textarea className="form-textarea" value={form.permanent_address || ''} onChange={e => setForm({ ...form, permanent_address: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}