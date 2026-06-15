import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_risk_assessments, create_risk_assessment } from '../api-client';
import type { RiskAssessmentResponse, RiskAssessmentListParams } from '../types';
import { RISK_GRADE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RiskAssessmentsPage() {
  const navigate = useNavigate();
  const [assessments, setAssessments] = useState<RiskAssessmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RiskAssessmentListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [appId, setAppId] = useState('');
  const load = async () => {
    setLoading(true);
    try {
      const res = await list_risk_assessments(filters);
      setAssessments(res.items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_risk_assessment({ application_id: appId });
      setShowModal(false);
      setAppId('');
      setToast('Risk assessment initiated');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const getGradeBadge = (g: string) => {
    const map: Record<string, string> = { A: 'badge-success', B: 'badge-success', C: 'badge-info', D: 'badge-warning', E: 'badge-danger', F: 'badge-danger' };
    return map[g] || 'badge-default';
  };
  const columns: Column<RiskAssessmentResponse>[] = [
    { key: 'application_id', header: 'Application', render: v => String(v).slice(0, 8) + '...' },
    { key: 'risk_score', header: 'Score' },
    { key: 'risk_grade', header: 'Grade', render: v => <span className={`badge ${getGradeBadge(String(v))}`}>{String(v)}</span> },
    { key: 'fraud_flag', header: 'Fraud', render: v => v ? <span className="badge badge-danger">⚠️ Yes</span> : <span className="badge badge-success">No</span> },
    { key: 'assessment_status', header: 'Status', render: v => <span className={`badge ${v === 'COMPLETED' ? 'badge-success' : v === 'FAILED' ? 'badge-danger' : 'badge-warning'}`}>{String(v)}</span> },
    { key: 'recommendation', header: 'Recommendation', render: v => <span className={`badge ${v === 'APPROVE' ? 'badge-success' : v === 'REJECT' ? 'badge-danger' : 'badge-warning'}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => <button className="action-btn" onClick={() => navigate(`/risk-assessments/${row.id}`)}>👁️</button> }
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Risk Assessments</h1><p className="page-subtitle">Credit and fraud risk analysis</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Assessment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label>Risk Grade</label><select className="filter-select" value={filters.risk_grade || ''} onChange={e => setFilters({ ...filters, risk_grade: e.target.value as RiskAssessmentListParams['risk_grade'] || undefined, page: 1 })}><option value="">All</option>{RISK_GRADE_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
        <div className="filter-group"><label>Fraud Flag</label><select className="filter-select" value={filters.fraud_flag === undefined ? '' : String(filters.fraud_flag)} onChange={e => setFilters({ ...filters, fraud_flag: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}><option value="">All</option><option value="true">Yes</option><option value="false">No</option></select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : <DataTable data={assessments} columns={columns} />}
        <div className="pagination">
          <div className="pagination-info">Page {filters.page} of {totalPages}</div>
          <div className="pagination-buttons">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">New Risk Assessment</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Application ID</label><input className="form-input" value={appId} onChange={e => setAppId(e.target.value)} placeholder="UUID" /></div>
              <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Initiate</button></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}