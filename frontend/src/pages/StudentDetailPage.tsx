import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_fees, create_fee, list_cohorts } from '../api-client';
import type { StudentResponse, StudentUpdate, FeeResponse, FeeCreate, CohortResponse } from '../types';
import { STUDENT_STATUS_OPTIONS, FEE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [fees, setFees] = useState<FeeResponse[]>([]);
  const [cohorts, setCohorts] = useState<CohortResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [feeForm, setFeeForm] = useState<FeeCreate>({ student_id: '', fee_type: 'ONE_TIME', amount: 0, due_date: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [studentData, feesData, cohortsData] = await Promise.all([
          get_student(id),
          list_fees({ student_id: id, page_size: 100 }),
          list_cohorts({ page_size: 100 }),
        ]);
        setStudent(studentData);
        setFees(feesData.items);
        setCohorts(cohortsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!student) return;
    setForm({
      full_name: student.full_name,
      email: student.email,
      phone: student.phone || '',
      cohort_id: student.cohort_id || '',
      status: student.status,
      orientation_completed: student.orientation_completed,
    });
    setShowEditModal(true);
  };
  const handleSaveStudent = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      setShowEditModal(false);
      showToast('Student updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openFeeModal = () => {
    setFeeForm({ student_id: id || '', fee_type: 'ONE_TIME', amount: 0, due_date: '' });
    setShowFeeModal(true);
  };
  const handleSaveFee = async () => {
    setSaving(true);
    try {
      await create_fee(feeForm);
      const feesData = await list_fees({ student_id: id, page_size: 100 });
      setFees(feesData.items);
      setShowFeeModal(false);
      showToast('Fee added');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (v: number) => `$${v.toFixed(2)}`;
  const feeColumns: Column<FeeResponse>[] = [
    { key: 'fee_number', header: 'Fee #' },
    { key: 'fee_type', header: 'Type' },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'balance_due', header: 'Balance', render: (v) => formatCurrency(Number(v)) },
    { key: 'due_date', header: 'Due', render: (v) => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  if (!student) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{student.full_name}</h1>
          <p style={{ color: 'var(--gray-500)' }}>{student.student_number}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openEditModal}>✏️ Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{student.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{student.phone || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Cohort</div>
              <div className="detail-value">{student.cohort_name || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill pill-${student.status.toLowerCase()}`}>{student.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Orientation</div>
              <div className="detail-value">{student.orientation_completed ? <span className="check-icon">✓ Completed</span> : <span className="x-icon">✗ Not completed</span>}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Fees Due</div>
              <div className="detail-value">{formatCurrency(student.total_fees_due)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Paid</div>
              <div className="detail-value">{formatCurrency(student.total_paid)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDate(student.created_at)}</div>
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="section-title" style={{ margin: 0 }}>Fees</h2>
        <button className="btn btn-primary" onClick={openFeeModal}>+ Add Fee</button>
      </div>
      <DataTable data={fees} columns={feeColumns} />
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Cohort</label>
                <select className="form-select" value={form.cohort_id || ''} onChange={(e) => setForm({ ...form, cohort_id: e.target.value })}>
                  <option value="">Select cohort</option>
                  {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as StudentUpdate['status'] })}>
                  {STUDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input type="checkbox" checked={form.orientation_completed || false} onChange={(e) => setForm({ ...form, orientation_completed: e.target.checked })} />
                  Orientation Completed
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveStudent} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showFeeModal && (
        <div className="modal-overlay" onClick={() => setShowFeeModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Fee</h2>
              <button className="btn-icon" onClick={() => setShowFeeModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Fee Type</label>
                <select className="form-select" value={feeForm.fee_type} onChange={(e) => setFeeForm({ ...feeForm, fee_type: e.target.value as FeeCreate['fee_type'] })}>
                  {FEE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={feeForm.description || ''} onChange={(e) => setFeeForm({ ...feeForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input className="form-input" type="number" step="0.01" value={feeForm.amount} onChange={(e) => setFeeForm({ ...feeForm, amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tax Amount</label>
                <input className="form-input" type="number" step="0.01" value={feeForm.tax_amount || 0} onChange={(e) => setFeeForm({ ...feeForm, tax_amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Due Date</label>
                <input className="form-input" type="date" value={feeForm.due_date} onChange={(e) => setFeeForm({ ...feeForm, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowFeeModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveFee} disabled={saving || !feeForm.amount || !feeForm.due_date}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}