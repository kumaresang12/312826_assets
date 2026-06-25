import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_workflow_submissions } from '../api-client';
import type { WorkflowSubmissionResponse, WorkflowSubmissionListParams, WorkflowType, SubmissionStatus } from '../types';
import { WORKFLOW_TYPE_OPTIONS, SUBMISSION_STATUS_OPTIONS } from '../types';
const formatDateTime = (d: string | null) => {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<WorkflowSubmissionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<WorkflowSubmissionListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const loadSubmissions = async (params: WorkflowSubmissionListParams) => {
    setLoading(true);
    try {
      const res = await list_workflow_submissions(params);
      setSubmissions(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadSubmissions(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleWorkflowTypeFilter = (wt: string) => {
    setFilters(f => ({ ...f, workflow_type: wt === 'all' ? undefined : wt as WorkflowType, page: 1 }));
  };
  const handleStatusFilter = (status: string) => {
    setFilters(f => ({ ...f, status: status === 'all' ? undefined : status as SubmissionStatus, page: 1 }));
  };
  const handleDateFromChange = (date: string) => {
    setFilters(f => ({ ...f, date_from: date || undefined, page: 1 }));
  };
  const handleDateToChange = (date: string) => {
    setFilters(f => ({ ...f, date_to: date || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const columns: Column<WorkflowSubmissionResponse>[] = [
    { key: 'submission_number', header: 'Submission #' },
    { key: 'workflow_type', header: 'Workflow Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'submitted_at', header: 'Submitted', render: (v) => formatDateTime(String(v)) },
    { key: 'completed_at', header: 'Completed', render: (v) => formatDateTime(v as string | null) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Workflow Submissions</h1>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.workflow_type || 'all'} onChange={(e) => handleWorkflowTypeFilter(e.target.value)}>
          <option value="all">All Workflow Types</option>
          {WORKFLOW_TYPE_OPTIONS.map(wt => <option key={wt} value={wt}>{wt.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || 'all'} onChange={(e) => handleStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          {SUBMISSION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="filter-input" placeholder="From date" value={filters.date_from || ''} onChange={(e) => handleDateFromChange(e.target.value)} />
        <input type="date" className="filter-input" placeholder="To date" value={filters.date_to || ''} onChange={(e) => handleDateToChange(e.target.value)} />
      </div>
      <div className="card">
        <DataTable
          data={submissions}
          columns={columns}
          loading={loading}
          emptyMessage="No workflow submissions found"
        />
        {totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {submissions.length} of {total} submissions</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
              <span style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}