import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_risk_assessments, create_risk_assessment } from '../api-client';
import type { RiskAssessmentResponse, RiskAssessmentListParams, RiskGrade, AssessmentStatus } from '../types';
import { RISK_GRADE_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const getGradePill = (grade: RiskGrade) => {
  const colors: Record<RiskGrade, string> = { A: 'pill-green', B: 'pill-green', C: 'pill-yellow', D: 'pill-orange', E: 'pill-red', F: 'pill-red' };
  return <span className={`pill ${colors[grade]}`}>Grade {grade}</span>;
};
const getStatusPill = (status: AssessmentStatus) => {
  const colors: Record<AssessmentStatus, string> = { pending: 'pill-yellow', completed: 'pill-green', manual_review: 'pill-orange', failed: 'pill-red' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
export default function RiskAssessmentsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<RiskAssessmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<RiskAssessmentListParams>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [appId, setAppId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_risk_assessments({ ...filters, page, page_size: 20 });
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_risk_assessment({ application_id: appId });
      setToast({ type: 'success', message: 'Risk assessment triggered' });
      setShowModal(false);
      setAppId('');
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<RiskAssessmentResponse>[] = [
    { key: 'application_id', header: 'Application ID', render: v => String(v).slice(0, 8) + '...' },
    { key: 'credit_score', header: 'Credit Score', render: v => v ?? '-' },
    { key: 'risk_score', header: 'Risk Score' },
    { key: 'risk_grade', header: 'Grade', render: v => getGradePill(v as RiskGrade) },
    { key: 'fraud_score', header: 'Fraud Score' },
    { key: 'assessment_status', header: 'Status', render: v => getStatusPill(v as AssessmentStatus) },
    { key: 'manual_review_required', header: 'Manual Review', render: v => v ? <span className="badge badge-red">Required</span> : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Risk Assessments</h1><p className="page-subtitle">{total.toLocaleString()} assessments</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Trigger Assessment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Risk Grade</label>
          <select className="select" value={filters.risk_grade || ''} onChange={e => setFilters({ ...filters, risk_grade: e.target.value as RiskGrade || undefined })}>
            <option value="">All</option>
            {RISK_GRADE_OPTIONS.map(g => <option key={g} value={g}>Grade {g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
        </div>
        <div className="checkbox-group">
          <input type="checkbox" className="checkbox" checked={filters.fraud_flag === true} onChange={e => setFilters({ ...filters, fraud_flag: e.target.checked || undefined })} />
          <label className="filter-label">Fraud Flag</label>
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={() => { setFilters({}); setPage(1); }}>Reset</button>
        </div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={row => navigate(`/risk-assessments/${row.id}`)} emptyMessage="No risk assessments found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Trigger Risk Assessment</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Application ID <span className="required">*</span></label><input className="input" value={appId} placeholder="UUID" onChange={e => setAppId(e.target.value)} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !appId}>{submitting ? 'Processing...' : 'Trigger'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}